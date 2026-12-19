"""The Morning Frequency: Penguin Radio's roundtable, in protocol and on air.

This is the communication-form demo. Three advisory agents, their real
command exchange, and the studio chatter around it. The wire blocks are the
RadioRequest/RadioResponse pairs the bridge and the hosted agents exchange;
every on-air line quotes numbers those replies actually contain.

Run offline (scripted, deterministic):
    python agents/frequency.py [market hill departures goal [split]]

Exercised over real uAgents transport:
    python bridge.py --show                       # loopback, local agents
    python bridge.py --show --live addresses.local.json   # hosted agents

The transcript is deterministic: a live run reproduces the scripted one
byte for byte, mode label aside. The browser port in src/radio.js renders
the same show; broadcasts.json pins the parity.
"""
import json
import sys
from pathlib import Path

if __package__:
    from . import handlers
else:
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import handlers

SHOW = 'THE MORNING FREQUENCY'
RULE = 'Advisory only — the operator alone approves what runs.'
BAR = '═' * 4
END_LINE = BAR + ' END OF ' + SHOW + ' · PENGUIN RADIO ' + BAR
NOTE_PIP = 'the opening proposal'
NOTE_DOT = "handed over from Pip's dot_prompt"
NOTE_ONCE = 'validate the ticket window'
NOTE_DAILY = 'the wider ask'

OPENERS = (
    "Bay City, good morning. It is six, it is cold, it is transit o'clock. "
    'On the desk this hour: {m} riders at Market, {h} at Lantern Hill, {n} departures '
    'to hand out, and a goal that says {goal}. The Morning Frequency begins, as it '
    'always does, with the planner.',
    'Bay City, you are listening to the Morning Frequency — three penguins, one '
    'microphone, and {n} bus departures that have not yet decided where to go. '
    'Market holds {m} riders. Lantern Hill holds {h}. Stay tuned.')

PIP_LINES = (
    '“I can bring the average wait to {mean} minutes — {x} departures to Market, '
    '{y} to Lantern Hill. It is a good number. I have others, but this is the good one.”',
    '“Give me the board and I will give you {mean} minutes — Market {x}, Lantern '
    'Hill {y}. The arithmetic is flawless. The flattery is available on request.”')

MIDS = (
    '“He said the word average. You know what happens when somebody says the word average.”',
    '“For the listeners at home: that average counts only riders with a route. Dot? You are up.”')

DOT_LINES = (
    '“{initial} riders started this morning at a stop. {served} of them have a route. '
    '{excluded} do not — all of them on {route}. The average is for the {served}. '
    'I read for all {initial}.”',
    '“I counted. {served} of {initial} riders are covered. {excluded} wait on {route} '
    'with no bus coming. I am not criticizing. I am reading the count, which is worse.”')

DOT_ALL_LINES = (
    '“{served} of {initial} riders have a route this morning. Every single one. '
    'I have checked twice and I am as surprised as anyone.”',
    '“Coverage: {served} of {initial}. Nobody is left out. I will say it again slowly, '
    'because it does not happen often: nobody is left out.”')

PIP_WOBBLES = (
    '“In my defense, the average is excellent.”',
    '“The mean is a very honest number. It has simply been selective about its friends.”')

DOT_DRY = (
    '“The average did not move. I moved the count.”',
    '“I do not do averages. I do totals.”')

MISO_ONCE = (
    '“Scope on file: {original}. Request: {requested}. {verdict} The stamp hovers. '
    'The stamp approves of hovering.”',)

ESCALATES = (
    '“And now the part of the show where somebody asks for more.”',
    '“The planner would like the schedule to repeat. The clerk would like a word first.”')

MISO_HOLD = (
    '“{verdict} One morning is one morning, however persuasive the drum roll. '
    'The stamp has been lowered gently.”',)

PIP_CLOSES = (
    '“Understood. Asking twice was always part of the plan.”',
    '“Noted. I will file it under optimism, pending the operator.”')

DOT_CLOSES = (
    '“It was not part of any plan I audited.”',
    '“The plan will be audited. The optimism will be audited. Everything will be audited.”')

CLOSERS = (
    'The numbers were real. The flippers were optional. {rule} Until the same time '
    'tomorrow, Bay City — this has been the Morning Frequency.',
    'Three penguins, four findings, zero approvals. {rule} This has been the Morning '
    'Frequency. Good morning, Bay City.')


def exchange(command):
    """Run the scripted exchange offline, through the same handlers the agents run."""
    pip_f = handlers.pip(command)
    dot_f = handlers.dot(pip_f['dot_prompt'])
    once_f = handlers.miso('CHECK once once')
    daily_f = handlers.miso('CHECK once daily')
    return [dict(role='pip', command=command, answer=pip_f, note=NOTE_PIP),
            dict(role='dot', command=pip_f['dot_prompt'], answer=dot_f, note=NOTE_DOT),
            dict(role='miso', command='CHECK once once', answer=once_f, note=NOTE_ONCE),
            dict(role='miso', command='CHECK once daily', answer=daily_f, note=NOTE_DAILY)]


def _wire(role, command, answer, note):
    tail = max(4, 70 - len(role) - len(command) - len(note))
    return ('── wire · studio → ' + role.upper() + ': ' + command + ' · ' + note + ' '
            + '─' * tail + '\n'
            + json.dumps(answer, separators=(',', ':'), ensure_ascii=False))


def show_text(command, wires=None, mode='offline script'):
    """Assemble the roundtable transcript. `wires` carries live answers when present."""
    if wires is None:
        wires = exchange(command)
    parts = command.lower().split()
    m, h, n, goal = parts[1], parts[2], parts[3], parts[4]
    pip_f, dot_f, once_f, daily_f = (w['answer'] for w in wires)
    values = dict(m=m, h=h, n=n, goal=goal, rule=RULE,
                  mean=f"{pip_f['mean_minutes']:.2f}", x=pip_f['market'], y=pip_f['hill'],
                  served=dot_f['served'], initial=dot_f['initial'],
                  excluded=dot_f['excluded'],
                  route=next(iter(dot_f['no_service']), 'no route'),
                  original=once_f['original'], requested=once_f['requested'],
                  verdict=once_f['verdict'], hold=daily_f['verdict'])
    rng = handlers._rng(handlers.seed_for('show', 'morning', command))
    pick = lambda pool: handlers._pick(pool, rng)
    lines = [BAR + ' ' + SHOW + ' · PENGUIN RADIO · 106.5 FM · BAY CITY ' + BAR,
             'mode: ' + mode + ' · ' + RULE,
             '[ON AIR: three penguins, one microphone, zero fish]', '',
             '06:00 ANNOUNCER: ' + pick(OPENERS).format(**values),
             handlers._pick(handlers.CUES, rng), '',
             _wire(*wires[0].values()), '',
             '06:01 PIP (on air): ' + pick(PIP_LINES).format(**values), '',
             '06:02 ANNOUNCER: ' + pick(MIDS), '',
             _wire(*wires[1].values()), '',
             '06:03 DOT (on air): '
             + pick(DOT_ALL_LINES if not values['excluded'] else DOT_LINES).format(**values),
             '',
             '06:04 PIP (on air): ' + pick(PIP_WOBBLES), '',
             '06:05 DOT (on air): ' + pick(DOT_DRY), '',
             _wire(*wires[2].values()), '',
             '06:06 MISO (on air): ' + pick(MISO_ONCE).format(**values), '',
             '06:07 ANNOUNCER: ' + pick(ESCALATES), '',
             _wire(*wires[3].values()), '',
             '06:08 MISO (on air): ' + pick(MISO_HOLD).format(verdict=values['hold']),
             '       PIP (on air): ' + pick(PIP_CLOSES),
             '       DOT (on air): ' + pick(DOT_CLOSES), '',
             '06:09 ANNOUNCER: ' + pick(CLOSERS).format(**values),
             handlers._pick(handlers.CUES, rng), '',
             END_LINE]
    return '\n'.join(lines)


def _cli():
    args = sys.argv[1:]
    command = ' '.join(['PLAN'] + args) if args else handlers.EXAMPLES['pip']
    try:
        handlers.pip(command)
    except ValueError:
        print(__doc__)
        raise SystemExit(2)
    print(show_text(command))


if __name__ == '__main__':
    _cli()
