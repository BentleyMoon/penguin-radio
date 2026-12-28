"""Serve the rehearsal on loopback. Only --live enables external agent requests."""
import argparse
import asyncio
import importlib
import json
import re
import secrets
import sys
from pathlib import Path
from unittest.mock import patch
from urllib.parse import urlsplit

import uvicorn
from bech32 import bech32_decode
from uagents.communication import send_sync_message
from uagents.resolver import AlmanacApiResolver, RulesBasedResolver
from uagents_core.identity import is_valid_address

from agents import frequency, handlers

ROOT = Path(__file__).resolve().parent
ROLES = ('pip', 'dot', 'miso')
FILES = {'/': ('Penguin-Radio-Sandbox.html', 'text/html; charset=utf-8'),
         '/assets/fi.svg': ('assets/fi.svg', 'image/svg+xml'),
         '/assets/studio.webp': ('assets/studio.webp', 'image/webp'),
         '/assets/review.webp': ('assets/review.webp', 'image/webp')}


def addresses(path):
    data = json.loads(path.read_text(encoding='utf-8-sig'))
    if (not isinstance(data, dict) or set(data) != set(ROLES) or
            not all(isinstance(a, str) and is_valid_address(a) and
                    bech32_decode(a)[0] == 'agent' for a in data.values()) or
            len(set(data.values())) != 3):
        raise ValueError('Supply a different public agent address for pip, dot and miso.')
    return data


def validate(data):
    if not isinstance(data, dict) or set(data) != {'run_id', 'role', 'command'}:
        raise ValueError('Expected one check')
    role, cmd, run = data['role'], data['command'], data['run_id']
    if (role not in ROLES or not isinstance(run, str) or not re.fullmatch('[a-f0-9]{32}', run)
            or not isinstance(cmd, str) or len(cmd) > 64
            or not re.fullmatch('[A-Za-z0-9 ]+', cmd)):
        raise ValueError('Invalid check')
    # Parse before routing. The browser cannot supply arbitrary text, URLs or recipients.
    getattr(handlers, role)(cmd)
    return role, cmd, run


def validate_show(data):
    if not isinstance(data, dict) or set(data) != {'run_id', 'command'}:
        raise ValueError('Expected one show request')
    cmd, run = data['command'], data['run_id']
    if (not isinstance(run, str) or not re.fullmatch('[a-f0-9]{32}', run)
            or not isinstance(cmd, str) or len(cmd) > 64
            or not re.fullmatch('[A-Za-z0-9 ]+', cmd)):
        raise ValueError('Invalid show request')
    # Parse before routing. Same rule as a single check: PLAN arguments only.
    handlers.pip(cmd)
    return cmd, run


class HostedResolver(AlmanacApiResolver):
    async def resolve(self, destination):
        # The game targets hosted agents only. No ledger fallback or arbitrary endpoints.
        addr, endpoints = await self._api_resolve(destination)
        allowed = []
        for endpoint in endpoints:
            url = urlsplit(endpoint)
            try:
                port = url.port
            except ValueError:
                continue
            if (url.scheme == 'https' and port in (None, 443)
                    and url.username is None and url.password is None
                    and not url.query and not url.fragment
                    and (url.hostname == 'agentverse.ai' or (url.hostname or '').endswith('.agentverse.ai'))):
                allowed.append(endpoint)
        return (addr, allowed) if addr == destination else (None, [])


class Station:
    def __init__(self, port, live=None):
        self.host = f'127.0.0.1:{port}'
        self.origin = 'http://' + self.host
        self.mode = 'hosted' if live else 'loopback'
        # Agent() normally probes a ledger on construction. These unregistered imports
        # need only their message handlers. Never call setup(), run() or publish here.
        with patch('uagents.agent.get_almanac_contract', return_value=None):
            self.modules = {r: importlib.import_module(f'agents.{r}_hosted') for r in ROLES}
        self.local = {}
        self.paths = {}
        if live:
            self.destinations = live
            self.resolver = HostedResolver()
        else:
            self.destinations = {}
            routes = {}
            for role, module in self.modules.items():
                agent = module.agent
                path = '/internal/' + secrets.token_hex(24)
                self.paths[path] = agent
                self.local[role] = agent
                self.destinations[role] = agent.address
                routes[agent.address] = self.origin + path
                agent.start_message_receivers()
            self.resolver = RulesBasedResolver(routes)
        self.slots = asyncio.Semaphore(3)

    async def close(self):
        tasks = [a._message_queue_task for a in self.local.values() if a._message_queue_task is not None]
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)

    async def ask(self, role, cmd, run):
        module = self.modules[role]
        async with self.slots:
            result = await send_sync_message(
                destination=self.destinations[role],
                message=module.RadioRequest(run_id=run, command=cmd),
                response_type=module.RadioResponse, resolver=self.resolver, timeout=8)
        if (not isinstance(result, module.RadioResponse)
                or (result.role, result.run_id, result.command) != (role, run, cmd)
                or len(result.answer) > 2048):
            raise ValueError('No matching reply')
        def _reject_constant(token):
            raise ValueError(f'Invalid JSON constant: {token}')
        return dict(run_id=run, role=role, command=cmd, source=self.mode,
                    answer=json.loads(result.answer, parse_constant=_reject_constant))

    async def show(self, cmd, run):
        """Turn one real wire exchange into a Morning Frequency transcript."""
        wires = []
        expected_pip = handlers.pip(cmd)
        first = await self.ask('pip', cmd, run)
        pip_answer = first['answer']
        if not isinstance(pip_answer, dict) or pip_answer != expected_pip:
            raise ValueError('No matching reply')
        wires.append(dict(role='pip', command=cmd, answer=pip_answer, note=frequency.NOTE_PIP))
        dot_cmd = pip_answer.get('dot_prompt')
        if (not isinstance(dot_cmd, str) or len(dot_cmd) > 64
                or not re.fullmatch('[A-Za-z0-9 ]+', dot_cmd)):
            raise ValueError('No matching reply')
        expected_dot = handlers.dot(dot_cmd)
        dot_answer = (await self.ask('dot', dot_cmd, run))['answer']
        if not isinstance(dot_answer, dict) or dot_answer != expected_dot:
            raise ValueError('No matching reply')
        wires.append(dict(role='dot', command=dot_cmd, answer=dot_answer, note=frequency.NOTE_DOT))
        once_answer = (await self.ask('miso', 'CHECK once once', run))['answer']
        if not isinstance(once_answer, dict) or once_answer != handlers.miso('CHECK once once'):
            raise ValueError('No matching reply')
        wires.append(dict(role='miso', command='CHECK once once', answer=once_answer,
                          note=frequency.NOTE_ONCE))
        daily_answer = (await self.ask('miso', 'CHECK once daily', run))['answer']
        if not isinstance(daily_answer, dict) or daily_answer != handlers.miso('CHECK once daily'):
            raise ValueError('No matching reply')
        wires.append(dict(role='miso', command='CHECK once daily', answer=daily_answer,
                          note=frequency.NOTE_DAILY))
        mode = 'hosted · uAgents' if self.mode == 'hosted' else 'loopback · uAgents'
        return dict(run_id=run, command=cmd, mode=mode,
                    text=frequency.show_text(cmd, wires, mode))

    async def __call__(self, scope, receive, send):
        async def respond(code, body=b'', mime='application/json'):
            await send(dict(type='http.response.start', status=code, headers=[
                (b'content-type', mime.encode()), (b'cache-control', b'no-store'),
                (b'x-content-type-options', b'nosniff'), (b'x-frame-options', b'DENY'),
                (b'referrer-policy', b'no-referrer')]))
            await send(dict(type='http.response.body', body=body))

        path = scope['path']
        headers = dict(scope['headers'])
        if headers.get(b'host') != self.host.encode():
            return await respond(403)
        if scope['method'] == 'GET' and path == '/health':
            health = json.dumps(dict(ok=True, mode=self.mode, protocol='PenguinRadio/1.0.0',
                                     agents=list(ROLES))).encode()
            return await respond(200, health)
        if scope['method'] == 'GET' and path in FILES:
            name, mime = FILES[path]
            body = (ROOT / name).read_bytes()
            if path == '/':
                body = body.replace(b'<body>', f'<body data-transport="{self.mode}">'.encode(), 1)
            return await respond(200, body, mime)
        if scope['method'] != 'POST':
            return await respond(404)
        if path in self.paths and b'origin' not in headers and headers.get(b'x-uagents-connection') == b'sync':
            # Reuse the pinned SDK's ASGI envelope receiver, bound only to this process.
            return await self.paths[path]._server(dict(scope, path='/submit'), receive, send)
        if (path not in ('/check', '/show') or headers.get(b'origin') != self.origin.encode()
                or headers.get(b'content-type') != b'application/json'):
            return await respond(403)
        raw = b''
        while True:
            part = await receive()
            if part['type'] == 'http.disconnect':
                return
            raw += part['body']
            if len(raw) > 512:
                return await respond(413)
            if not part.get('more_body'):
                break
        try:
            data = json.loads(raw)
            request = validate_show(data) if path == '/show' else validate(data)
        except (TypeError, ValueError):
            return await respond(400)
        try:
            if path == '/show':
                reply = await asyncio.wait_for(self.show(*request), 60)
            else:
                reply = await asyncio.wait_for(self.ask(*request), 10)
            payload = json.dumps(reply, allow_nan=False).encode()
        except Exception as exc:
            print(f'{request[0]} unavailable ({type(exc).__name__})', flush=True)
            return await respond(502)
        return await respond(200, payload)


async def open_local(server, origin):
    import os
    import subprocess
    while not server.started:
        await asyncio.sleep(.1)
    firefox = Path(os.environ.get('ProgramFiles', '')) / 'Mozilla Firefox' / 'firefox.exe'
    if firefox.is_file():
        subprocess.Popen([str(firefox), origin + '/'])
    else:
        print(f'Open {origin}/ in your browser.', flush=True)


async def run_show(server, station, parts, result):
    while not server.started:
        await asyncio.sleep(.1)
    command = ' '.join(['PLAN'] + parts) if parts else handlers.EXAMPLES['pip']
    try:
        handlers.pip(command)
        reply = await asyncio.wait_for(station.show(command, secrets.token_hex(16)), 60)
        print(reply['text'], flush=True)
    except ValueError:
        result['error'] = 'Give market hill departures goal [split], e.g. --show 80 20 10 access.'
    except Exception as exc:
        result['error'] = f'Show unavailable ({type(exc).__name__}). Retry or check the three agents.'
    finally:
        server.should_exit = True


async def run_check(server, station, result):
    import time
    while not server.started:
        await asyncio.sleep(.1)
    try:
        run = secrets.token_hex(16)
        pip_cmd = handlers.EXAMPLES['pip']
        t0 = time.perf_counter()
        pip_ans = (await asyncio.wait_for(station.ask('pip', pip_cmd, run), 15))['answer']
        t1 = time.perf_counter()
        if pip_ans != handlers.pip(pip_cmd):
            raise ValueError('Pip parity mismatch')
        dot_cmd = pip_ans['dot_prompt']
        dot_ans = (await asyncio.wait_for(station.ask('dot', dot_cmd, run), 15))['answer']
        t2 = time.perf_counter()
        if dot_ans != handlers.dot(dot_cmd):
            raise ValueError('Dot parity mismatch')
        miso_cmd = handlers.EXAMPLES['miso']
        miso_ans = (await asyncio.wait_for(station.ask('miso', miso_cmd, run), 15))['answer']
        t3 = time.perf_counter()
        if miso_ans != handlers.miso(miso_cmd):
            raise ValueError('Miso parity mismatch')
        print(f'Penguin Radio bridge check ({station.mode}) — ALL 3 AGENTS VERIFIED:', flush=True)
        print(f'  PIP  [{int((t1-t0)*1000):4d} ms] {pip_cmd} -> {pip_ans["market"]}/{pip_ans["hill"]}, {pip_ans["excluded"]} excluded', flush=True)
        print(f'  DOT  [{int((t2-t1)*1000):4d} ms] {dot_cmd} -> {dot_ans["served"]}/{dot_ans["initial"]} served, {dot_ans["excluded"]} excluded', flush=True)
        print(f'  MISO [{int((t3-t2)*1000):4d} ms] {miso_cmd} -> executed={miso_ans["executed"]}, {miso_ans["verdict"]}', flush=True)
    except Exception as exc:
        result['error'] = f'Bridge check failed ({type(exc).__name__}: {exc}).'
    finally:
        server.should_exit = True


async def serve(port, live, open_page=False, show_args=None, check_only=False):
    station = Station(port, live)
    print(f'Open {station.origin}/ ({station.mode}). Ctrl+C stops the server.', flush=True)
    config = uvicorn.Config(station, host='127.0.0.1', port=port, lifespan='off',
                            access_log=False, proxy_headers=False, ws='none', log_level='warning')
    server = uvicorn.Server(config)
    result = {}
    if check_only:
        runner = asyncio.create_task(run_check(server, station, result))
    elif show_args is not None:
        runner = asyncio.create_task(run_show(server, station, show_args, result))
    else:
        runner = None
    opener = asyncio.create_task(open_local(server, station.origin)) if open_page else None
    try:
        await server.serve()
    finally:
        if opener:
            opener.cancel()
            await asyncio.gather(opener, return_exceptions=True)
        if runner:
            runner.cancel()
            await asyncio.gather(runner, return_exceptions=True)
        await station.close()
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=1065)
    parser.add_argument('--open', action='store_true', help='Open the game in Firefox on Windows')
    parser.add_argument('--live', type=Path, help='JSON file with three public hosted addresses')
    parser.add_argument('--show', nargs='*', default=None, metavar='N',
                        help='print one Morning Frequency transcript over real transport, then exit')
    parser.add_argument('--check', action='store_true',
                        help='verify Pip, Dot, and Miso parity over real transport, then exit')
    args = parser.parse_args()
    if not 1024 <= args.port <= 65535:
        parser.error('Choose a port from 1024 to 65535.')
    try:
        outcome = asyncio.run(serve(args.port, addresses(args.live) if args.live else None,
                                    args.open and args.show is None and not args.check,
                                    args.show, args.check))
        if outcome.get('error'):
            print(outcome['error'], file=sys.stderr)
            raise SystemExit(1)
    except (ValueError, OSError) as error:
        parser.error(str(error))
    except KeyboardInterrupt:
        pass
