"""Exercise actual uAgents over HTTP on an ephemeral loopback port. No hosted traffic."""
import asyncio
import json
from pathlib import Path
import socket
import sys
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch
from uuid import uuid4
import aiohttp
import uvicorn

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from bridge import Station, ROLES
from agents.handlers import reply


async def check(station):
    origin = station.origin
    assert len(set(station.destinations.values())) == 3
    assert not any(a._registration_task for a in station.local.values())
    async with aiohttp.ClientSession(headers={'Origin': origin}) as client:
        async def ask(role, cmd):
            data = dict(role=role, command=cmd, run_id=token)
            async with client.post(origin+'/check', json=data) as response:
                assert response.status == 200, (role, cmd, response.status)
                result = await response.json()
                assert result == dict(data, source='loopback', answer=json.loads(reply(role, cmd)))
                return result['answer']

        commands = [f['command'] for f in json.loads((ROOT/'fixtures.json').read_text(encoding='utf-8'))]
        commands.extend(['PLAN 40 110 15 custom 0', 'PLAN 50 100 24 custom 7'])
        for cmd in commands:
            token = uuid4().hex
            plan = await ask('pip', cmd)
            audit = await ask('dot', plan['dot_prompt'])
            decision = await ask('miso', 'CHECK once daily')
            assert audit['excluded'] == plan['excluded'] and not decision['executed']
        print(f'{len(commands)*3} loopback uAgents responses matched across three distinct addresses.')
        for cmd in ('CHECK once used', 'CHECK once once'):
            assert not (await ask('miso', cmd))['executed']
        async with client.get(origin+'/health') as r:
            assert r.status == 200
            h_body = await r.json()
            assert h_body == dict(ok=True, mode='loopback', protocol='PenguinRadio/1.0.0', agents=list(ROLES))
        for role in ROLES:
            mod = station.modules[role]
            ctx = SimpleNamespace(send=AsyncMock())
            msg = mod.ChatMessage(timestamp=mod.datetime.now(mod.timezone.utc),
                                  msg_id=uuid4(), content=[mod.TextContent(text='DEMO')])
            await mod.on_chat(ctx, 'reader', msg)
            ack, answer = [item.args[1] for item in ctx.send.await_args_list]
            assert ack.acknowledged_msg_id == msg.msg_id
            assert json.loads(answer.text()) == json.loads(reply(role, 'demo'))
            assert isinstance(answer.content[-1], mod.EndSessionContent)
            # Invalid prompt returns usage hint and keeps chat session open (no EndSessionContent).
            ctx_hint = SimpleNamespace(send=AsyncMock())
            hint_msg = mod.ChatMessage(timestamp=mod.datetime.now(mod.timezone.utc),
                                       msg_id=uuid4(), content=[mod.TextContent(text='hello')])
            await mod.on_chat(ctx_hint, 'reader', hint_msg)
            ack2, hint_ans = [item.args[1] for item in ctx_hint.send.await_args_list]
            assert ack2.acknowledged_msg_id == hint_msg.msg_id
            assert 'Try ' in hint_ans.text()
            assert not any(isinstance(c, mod.EndSessionContent) for c in hint_ans.content)
        print('All three chat handlers acknowledged, answered, and kept sessions open on hints.')
        bad = dict(role='pip', run_id=token, command='approve once')
        async with client.post(origin+'/check', json=bad) as r:
            assert r.status == 400
        async with client.post(origin+'/check', json=bad, headers={'Origin': 'https://example.org'}) as r:
            assert r.status == 403
        async with client.get(origin+'/agents/handlers.py') as r:
            assert r.status == 404
        stale = mod.RadioResponse(run_id=uuid4().hex, role='miso', command='CHECK once daily', answer='{}')
        with patch('bridge.send_sync_message', AsyncMock(return_value=stale)):
            async with client.post(origin+'/check', json=dict(role='miso', run_id=token, command=stale.command)) as r:
                assert r.status == 502
        print('Invalid command, foreign origin, private source path and stale response rejected. The simulated outage above was expected.',flush=True)
        from agents import frequency
        token = uuid4().hex
        show = dict(command='PLAN 80 20 10 access', run_id=token)
        async with client.post(origin+'/show', json=show) as r:
            assert r.status == 200
            packet = await r.json()
        assert packet['run_id'] == token and packet['command'] == show['command']
        assert packet['mode'] == 'loopback · uAgents'
        assert packet['text'] == frequency.show_text(show['command'], mode=packet['mode'])
        print('One Morning Frequency roundtable ran over real loopback uAgents and matched the scripted transcript.',flush=True)
        for wrong in (dict(command='PLAN 80 20 10 access'), dict(run_id=token, command='AUDIT 3 8 2 9')):
            async with client.post(origin+'/show', json=wrong) as r:
                assert r.status == 400
        async with client.post(origin+'/show', json=show, headers={'Origin': 'https://example.org'}) as r:
            assert r.status == 403
        print('Malformed or foreign show requests rejected.',flush=True)


async def main():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
        station = Station(port)
        server = uvicorn.Server(uvicorn.Config(station, lifespan='off', access_log=False,
                                               ws='none', log_level='warning'))
        task = asyncio.create_task(server.serve(sockets=[sock]))
        try:
            while not server.started:
                if task.done():
                    await task
                    raise RuntimeError('Test server did not start')
                await asyncio.sleep(.02)
            await check(station)
            if '--browser' in sys.argv:
                child = await asyncio.create_subprocess_exec('node', 'tests/browser.cjs', station.origin, cwd=ROOT)
                assert await child.wait() == 0
        finally:
            server.should_exit = True
            await task
            await station.close()


if __name__ == '__main__':
    asyncio.run(asyncio.wait_for(main(), timeout=180))
