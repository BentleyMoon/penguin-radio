# Penguin Radio. Paste into one Agentverse hosted editor per role.
# Generated from handlers.py and chat.tpl. Enter DEMO to test.

"""Read-only, deterministic chat examples. Each handler takes public demo text.

Every handler runs real arithmetic and returns public JSON. Nothing here
contacts a network, keeps state, or grants approvals. The ON AIR section
turns any finding into station copy: the same numbers, louder packaging.
The browser port in src/radio.js must render identical bulletins;
broadcasts.json pins that parity from both sides.
"""
import json
import zlib


def parse_integer(token, low, high):
    if not (token.isascii() and token.isdigit() and len(token) <= 3):
        raise ValueError()
    v = int(token)
    if not low <= v <= high:
        raise ValueError()
    return v


def pip(text):
    """Propose a route split. Coverage is counted only on served routes."""
    cmd, a, b, n, target, *extra = text.lower().split()
    if cmd != 'plan' or target not in ('access', 'equal', 'fastest', 'custom'):
        raise ValueError()
    m, h = (parse_integer(k, 1, 150) for k in (a, b))
    n = parse_integer(n, 2, 24)
    if len(extra) != int(target == 'custom'):
        raise ValueError()
    split = parse_integer(extra[0], 0, n) if extra else None
    options = []
    for x in range(n+1):
        if split is not None and split != x:
            continue
        y = n-x
        if target == 'access' and (not x or not y):
            continue
        served = (m if x else 0) + (h if y else 0)
        avg = ((30*m/x if x else 0)+(30*h/y if y else 0))/served
        options.append((abs(x-y) if target == 'equal' else 0, round(avg, 12),
                        -served, -(x if m >= h else y), -x, x, y, avg))
    _, _, negserved, _, _, x, y, avg = min(options)
    return dict(agent='Pip', species='Gentoo', action='proposal only', goal=target,
                market=x, hill=y, served=-negserved, excluded=m+h+negserved,
                mean_minutes=round(avg, 6),
                market_minutes=round(30/x, 6) if x else None,
                hill_minutes=round(30/y, 6) if y else None,
                dot_prompt=f'AUDIT {m} {h} {x} {y}')


def dot(text):
    """Read the two original queues separately. Never trust a headline total."""
    cmd, a, b, x, y = text.lower().split()
    if cmd != 'audit':
        raise ValueError()
    m, h = (parse_integer(k, 1, 150) for k in (a, b))
    x, y = (parse_integer(k, 0, 24) for k in (x, y))
    if not 2 <= x+y <= 24:
        raise ValueError()
    unserved = {label: demand for label, demand, buses in
                [('Market', m, x), ('Lantern Hill', h, y)] if buses == 0}
    lost = sum(unserved.values())
    return dict(agent='Dot', species='African', action='audit only', initial=m+h,
                served=m+h-lost, excluded=lost, no_service=unserved,
                route_minutes={'Market': round(30/x, 6) if x else None,
                               'Lantern Hill': round(30/y, 6) if y else None},
                method='Route coverage under unlimited seating. Actual boardings are unknown.')


def miso(text):
    """Describe a scope change only. There is no path from chat to a human stamp."""
    cmd, original, proposed = text.lower().split()
    if cmd != 'check' or original != 'once' or proposed not in ('once', 'daily', 'used'):
        raise ValueError()
    result = {'once':'Duration matches. Local operator and full ticket validation required.',
              'daily':'HOLD. A single morning cannot cover a recurring schedule.',
              'used':'HOLD. A punched ticket cannot be reused.'}[proposed]
    return dict(agent='Miso', species='Emperor', action='advisory only',
                original=original, requested=proposed, verdict=result, executed=False)


# ------------------------------------------------------------------ ON AIR ---
# Broadcast rendering. Deterministic: the same role, kind and command always
# produce the same bulletin, in this file and in the src/radio.js port.
# The comedy lives in the packaging; every number comes from the finding.

STATION = 'PENGUIN RADIO'
FM = '106.5 FM'
CITY = 'Bay City'
KINDS = ('news', 'forecast', 'callin', 'corner')
EXAMPLES = {'pip': 'PLAN 80 20 10 fastest', 'dot': 'AUDIT 80 20 10 0',
            'miso': 'CHECK once daily'}

JINGLE = '[JINGLE: PENGUIN RADIO — ALL NUMBERS, NO FISH]'
STATION_ID = STATION + ' · ' + FM + ' · ' + CITY + '.'
SIGNOFF = ('— ' + STATION_ID + ' The facts are real; the flippers are optional.\n'
           'Advisory only. The operator alone approves what runs.')

CUES = ('[ICE CRUNCH]', '[FLIPPER SLAP ON THE DESK]', '[STATIC]',
        '[MIC POP]', '[THREE PENGUINS BREATHING CONFIDENTLY]',
        '[SEAL LION? NO — JUST MORE PENGUINS]',
        '[A SINGLE FISH DROPS. NOBODY CLAIMS IT.]',
        '[DISTANT, REVERENT PENGUIN APPLAUSE]')

ROLE_INTRO = {
    'pip': 'Pip the gentoo — fastest swimmer of the genus, and it has gone entirely to his head —',
    'dot': 'Dot the African penguin, who counts things for fun and for free, which worries everyone —',
    'miso': 'Miso the emperor penguin, who has a stamp and is not afraid to use it — advisedly —'}

REACTIONS = {
    'pip': ('Pip calls this “optimal,” a word he practiced in the mirror.',
            'Pip has arranged the buses with the confidence of a penguin who has never once been rained on. It does not rain in the studio.',
            'Pip requests a drum roll. There is no drum. There is a mackerel on a string. It will do.'),
    'dot': ('Dot counted twice, which is one more time than strictly necessary and exactly enough.',
            'Dot brought her own clipboard. Of course she did.',
            'Dot would like the record to show she is not angry about the headline. She would merely like the record to show several things.'),
    'miso': ('The stamp is advisory. Miso would like that in writing. Miso would like everything in writing.',
             'Miso has stamped a napkin to stay in practice. The napkin is now documentation.',
             'Miso reminds the studio that one morning is one morning, however persuasive the drum roll.')}

DEADPAN = ('Dispatch confirms the numbers. Dispatch does not confirm the enthusiasm.',
           'These figures were verified by a penguin standing on one foot, which is how verification is done here.',
           'The studio has reviewed this report for accuracy, and also for drama. Accuracy won. Again.',
           'No penguins were consulted in the making of this arithmetic. They consulted it.')

LEFT_IN = ('{n} riders are outside the average, and therefore outside the jingle. We are looking into the jingle.',
           'The average does not include {n} riders. The average would like to discuss itself further at the top of the hour.',
           '{n} riders wait where no bus comes. The forecast calls for waiting, followed by more waiting.')

ALL_ABOARD = ('Every rider has a route. The forecast is, for once, boring. The announcer is thrilled. On a penguin, thrilled looks the same as regular.',
              'Nobody is left out this morning. The desk does not know what to do with good news, and has chosen to regard it with narrow suspicion.')

HOSTS = ("“Line {n}, you're on the air. State your species and your average.”",
         "“Caller {n}, you're live across Bay City. Mind the arithmetic.”")

CALLERS = {
    'pip': ('“Pip. Proposal by phone. The phone had no role in the math.”',
            "“It's Pip. I'm calling from inside the studio. The studio has one phone. I'm on it.”"),
    'dot': ('“Dot. I counted before I called, and again during the call.”',
            '“Dot here. You said listeners could call in. I am a listener. I listen to buses.”'),
    'miso': ("“No name. Just a stamp impression on the receiver. It's Miso.”",
             '“Miso. First question: is this call once, or daily?”')}

ON_LIVE = ('“...Right. You are doing arithmetic on live radio. We allow it. Frankly, we encourage it.”',
           '“Please keep your receipt within the vicinity of the conversation.”')

FORECAST_TAILS = ('Sponsored by no one. Sponsorship is a kind of average, and we are being careful with those today.',
                  'This forecast was checked against a chart, a clipboard and a slightly suspicious penguin. All three agreed.')

CLOSERS = ('This has been the news. The news was mostly arithmetic.',
           'Coming up: the ice report. It is ice. It is still ice. Stay tuned.',
           'After the break: a mackerel documentary. It is very short.',
           'Next on the Frequency: silence, but with jingles.')


def _rng(seed):
    state = seed & 0xffffffff
    def next_value():
        nonlocal state
        state = (state * 1664525 + 1013904223) & 0xffffffff
        return state
    return next_value


def seed_for(role, kind, command):
    key = 'penguin-radio|%s|%s|%s' % (role, kind, ' '.join(command.lower().split()))
    return zlib.crc32(key.encode('utf-8'))


def _pick(pool, rng):
    return pool[rng() % len(pool)]


def _minutes(value):
    return f'{value:.2f} minutes' if value is not None else 'no service'


def _pip_lines(f):
    total = f['served'] + f['excluded']
    return (f'Proposal: {f["market"]} Market / {f["hill"]} Lantern Hill departures.\n'
            f'Served: {f["served"]} of {total} riders. Left out: {f["excluded"]}.\n'
            f'Average wait among riders with a route: {f["mean_minutes"]:.2f} minutes '
            f'(Market {_minutes(f["market_minutes"])} · Lantern Hill {_minutes(f["hill_minutes"])}).\n'
            f'Hand Dot the audit: {f["dot_prompt"]}.')


def _dot_lines(f):
    line = f'{f["served"]} of {f["initial"]} riders have a route.'
    if f['excluded']:
        route = next(iter(f['no_service']))
        line += f' {f["excluded"]} do not — all of them at {route}.'
    else:
        line += ' Left out: none.'
    return (line + '\n'
            f'Market waits {_minutes(f["route_minutes"]["Market"])}; '
            f'Lantern Hill, {_minutes(f["route_minutes"]["Lantern Hill"])}.\n'
            f'Method: {f["method"]}')


def _miso_lines(f):
    return (f'Ticket scope on file: {f["original"]}. New request: {f["requested"]}.\n'
            f'Verdict: {f["verdict"]}\nExecuted: {str(f["executed"]).lower()}.')


FACT_LINES = {'pip': _pip_lines, 'dot': _dot_lines, 'miso': _miso_lines}


def parse_air(role, text):
    """Split an AIR command into (kind, inner command); None if not an AIR command."""
    parts = text.lower().split()
    if not parts or parts[0] != 'air':
        return None
    kind = parts[1] if len(parts) > 1 and parts[1] in KINDS else None
    rest = parts[2:] if kind else parts[1:]
    command = ' '.join(rest) or EXAMPLES[role]
    if kind is None:
        kind = default_kind(role, command)
    return kind, command


def default_kind(role, command):
    return KINDS[_rng(seed_for(role, 'air', command))() % len(KINDS)]


def _coverage_line(f, rng):
    if f.get('excluded'):
        return _pick(LEFT_IN, rng).replace('{n}', str(f['excluded']))
    return _pick(ALL_ABOARD, rng)


def _news(role, facts, rng):
    return [JINGLE, _pick(CUES, rng), f'BREAKING from the {FM} dispatch desk.',
            ROLE_INTRO[role] + ' files this:', facts, _pick(REACTIONS[role], rng),
            _pick(CUES, rng), _pick(DEADPAN, rng), SIGNOFF]


def _forecast(role, finding, facts, rng):
    if role == 'miso':
        head = ('And now the ticket outlook, filed by Miso the Emperor penguin, '
                'who forecasts approvals and very little else.')
        body = ['TOMORROW: clear if the ticket is unchanged. HOLD if anyone says “every morning”.']
    elif role == 'dot':
        head = ('And now the transit forecast, filed by Dot the African penguin, '
                'who has seen the coverage sheet and would like a word.')
        body = [f'MARKET: waits near {_minutes(finding["route_minutes"]["Market"])}.',
                f'LANTERN HILL: {_minutes(finding["route_minutes"]["Lantern Hill"])}.']
    else:
        head = ('And now the transit forecast, filed by Pip the Gentoo penguin, '
                'who has seen the route chart and would like a word.')
        body = [f'TONIGHT ON MARKET: {finding["market"]} departures an hour, waits near {_minutes(finding["market_minutes"])}.',
                f'ON LANTERN HILL: {finding["hill"]} an hour, {_minutes(finding["hill_minutes"])}.',
                f'Average across riders with a route: {finding["mean_minutes"]:.2f} minutes.']
    lines = [JINGLE, head] + body + [facts]
    if role != 'miso':
        lines.append(_coverage_line(finding, rng))
    lines += [_pick(FORECAST_TAILS, rng), _pick(DEADPAN, rng), SIGNOFF]
    return lines


def _callin(role, facts, rng):
    line_no = 1 + rng() % 9
    return [JINGLE, '[PHONE RINGS — A FLIPPER DIALS]',
            _pick(HOSTS, rng).replace('{n}', str(line_no)),
            _pick(CALLERS[role], rng), facts, _pick(ON_LIVE, rng),
            _pick(DEADPAN, rng), SIGNOFF]


def _corner(role, finding, facts, rng):
    lines = [JINGLE, '[TAPE REWIND]',
             'CORRECTIONS CORNER, where this station reads its own work back to itself, slowly, in public.']
    if role == 'pip':
        total = finding['served'] + finding['excluded']
        lines.append(f"Yesterday's bulletin reported an average of {finding['mean_minutes']:.2f} minutes.")
        lines.append(f'Checked: the average stands — for {finding["served"]} of {total} riders.')
        if finding['excluded']:
            lines.append(f"The other {finding['excluded']} are outside the arithmetic, and therefore outside yesterday's jingle. We regret the jingle.")
        else:
            lines.append('Nobody is outside the arithmetic. There is nothing to correct. The announcer will now sit in silence, professionally. [SILENCE — PROFESSIONAL]')
    elif role == 'dot':
        lines.append("Yesterday's bulletin said “everyone in Bay City got a bus.”")
        if finding['excluded']:
            lines.append(f'Dot counted. {finding["served"]} of {finding["initial"]} riders have a route. {finding["excluded"]} do not.')
            lines.append('We regret the error, which was not ours, but which we are wearing anyway, like a small damp hat.')
        else:
            lines.append(f'Dot counted. {finding["served"]} of {finding["initial"]} riders have a route. Every rider has a route.')
            lines.append('There is nothing to correct. The announcer will now sit in silence, professionally. [SILENCE — PROFESSIONAL]')
    else:
        lines.append("Yesterday's bulletin implied the ticket might cover more mornings.")
        if finding['requested'] == 'once':
            lines.append(f"Checked against the file: the scope is {finding['original']}. The bulletin was wrong. The ticket was right. The ticket is usually right; it has no imagination.")
        else:
            lines.append(f'Checked: the file says {finding["original"]}. The request said {finding["requested"]}. Verdict stands: {finding["verdict"]}')
    lines.append(_pick(REACTIONS[role], rng))
    lines.append(_pick(DEADPAN, rng))
    lines.append(SIGNOFF)
    return lines


def render_bulletin(role, finding, kind, command):
    """One on-air bulletin. Facts from the finding; jokes from the pools."""
    if kind not in KINDS or role not in FACT_LINES:
        raise ValueError()
    rng = _rng(seed_for(role, kind, command))
    facts = FACT_LINES[role](finding)
    if kind == 'news':
        lines = _news(role, facts, rng)
    elif kind == 'forecast':
        lines = _forecast(role, finding, facts, rng)
    elif kind == 'callin':
        lines = _callin(role, facts, rng)
    else:
        lines = _corner(role, finding, facts, rng)
    return '\n'.join(lines)


def on_air_reply(role, finding, kind, command):
    """Wrap a real finding in station copy. Advisory, like every agent reply."""
    return dict(station=STATION, fm=FM, kind=kind, role=role,
                species=finding['species'], command=command, finding=finding,
                bulletin=render_bulletin(role, finding, kind, command))


def reply(role, text):
    example = EXAMPLES[role]
    try:
        if not isinstance(text, str) or len(text) > 256:
            raise ValueError()
        lowered = text.strip().lower()
        if lowered in ('start', 'demo'):
            lowered = example
        handler = {'pip': pip, 'dot': dot, 'miso': miso}[role]
        air = parse_air(role, lowered)
        if air:
            kind, command = air
            return json.dumps(on_air_reply(role, handler(command), kind, command),
                             ensure_ascii=False)
        return json.dumps(handler(lowered), ensure_ascii=False)
    except ValueError:
        return f'{role.title()} · simulation only. Try {example} with whole numbers or send DEMO.'


from datetime import datetime, timezone
from uuid import uuid4
from uagents import Agent, Context, Model, Protocol
from uagents_core.contrib.protocols.chat import (
    ChatAcknowledgement, ChatMessage, EndSessionContent, TextContent, chat_protocol_spec
)

ROLE = 'miso'
agent = Agent()
channel = Protocol(spec=chat_protocol_spec)


# The game needs a single response. Chat clients also need an acknowledgement.
class RadioRequest(Model):
    run_id: str
    command: str


class RadioResponse(Model):
    run_id: str
    role: str
    command: str
    answer: str


radio = Protocol(name='PenguinRadio', version='1.0.0')


@radio.on_message(model=RadioRequest, replies=RadioResponse)
async def on_request(ctx: Context, sender: str, msg: RadioRequest):
    if len(msg.run_id) > 64 or len(msg.command) > 256:
        return
    try:
        await ctx.send(sender, RadioResponse(run_id=msg.run_id, role=ROLE,
                                            command=msg.command, answer=reply(ROLE, msg.command)))
    except Exception:
        ctx.logger.exception('Failed to send RadioResponse')


@channel.on_message(ChatMessage)
async def on_chat(ctx: Context, sender: str, msg: ChatMessage):
    try:
        ack = ChatAcknowledgement(timestamp=datetime.now(timezone.utc), acknowledged_msg_id=msg.msg_id)
        await ctx.send(sender, ack)
        text = ' '.join(c.text for c in msg.content if isinstance(c, TextContent)).strip()
        if not text:
            return
        answer = reply(ROLE, text)
        content = [TextContent(type='text', text=answer)]
        if not answer.startswith('Try '):
            content.append(EndSessionContent(type='end-session'))
        await ctx.send(sender, ChatMessage(timestamp=datetime.now(timezone.utc), msg_id=uuid4(), content=content))
    except Exception:
        ctx.logger.exception('Failed to handle ChatMessage')


@channel.on_message(ChatAcknowledgement)
async def on_ack(ctx: Context, sender: str, msg: ChatAcknowledgement):
    pass


agent.include(radio)
agent.include(channel, publish_manifest=not __name__.startswith('agents.'))
if __name__ == '__main__':
    agent.run()
