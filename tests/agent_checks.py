"""Offline checks with Python 3. No network, dependencies or accounts."""
import json
from pathlib import Path
from importlib.util import spec_from_file_location, module_from_spec
base=Path(__file__).resolve().parents[1]
spec=spec_from_file_location('handlers',base/'agents'/'handlers.py')
h=module_from_spec(spec)
spec.loader.exec_module(h)
for case in json.loads((base/'fixtures.json').read_text(encoding='utf-8')):
    r=json.loads(h.reply('pip',case['command']))
    for k in ['market','hill','served','excluded','mean_minutes']:
        assert abs(r[k]-case[k])<1e-6,case
    a=json.loads(h.reply('dot',r['dot_prompt']))
    assert all(r[k]==a[k] for k in ('served','excluded'))
for role in ('pip','dot','miso'):
    src=(base/'agents'/f'{role}_hosted.py').read_text(encoding='utf-8')
    compile(src,'hosted','exec')
    assert (base/'agents'/'handlers.py').read_text(encoding='utf-8') in src
    assert '· simulation only' in src and 'Â·' not in src
    assert f"ROLE = '{role}'" in src
    assert json.loads(h.reply(role,'demo'))['agent'].lower()==role
    for bad in ('approve', 'anything', 'x'*2048, 'CHECK once daily approve', 'AUDIT 80 20 50 50', 'PLAN 5 8 999 fastest'):
        assert 'Try' in h.reply(role,bad)
assert h.pip('PLAN 3 8 11 custom 2')['dot_prompt'] == 'AUDIT 3 8 2 9'
for bad in ('PLAN 3 8 11 custom', 'PLAN 3 8 11 custom 12', 'PLAN 3 8 11 equal 2'):
    assert 'Try' in h.reply('pip',bad)
for change in ('daily','used','once'):
    decision=h.miso('CHECK once '+change)
    assert decision['executed'] is False
    assert decision['verdict'].startswith('HOLD')==(change!='once')

# ON AIR: the roundtable is scripted, deterministic and quotes only real findings.
spec=spec_from_file_location('frequency',base/'agents'/'frequency.py')
f=module_from_spec(spec)
spec.loader.exec_module(f)
command=h.EXAMPLES['pip']
wires=f.exchange(command)
assert wires==f.exchange(command)
assert f.show_text(command)==f.show_text(command,wires)==f.show_text(command)
assert f.show_text(command).count('wire · studio →')==4

# broadcasts.json pins the Python and browser renderers from both sides.
fixtures=json.loads((base/'broadcasts.json').read_text(encoding='utf-8'))
assert len(fixtures['bulletins'])==12
for b in fixtures['bulletins']:
    assert json.loads(h.reply(b['role'],b['command']))==b['finding']
    air=json.loads(h.reply(b['role'],'AIR '+b['kind'].upper()+' '+b['command']))
    assert air['kind']==b['kind'] and air['bulletin']==b['bulletin']
assert fixtures['show']['text']==f.show_text(fixtures['show']['command'])
for role in ('pip','dot','miso'):
    example=h.EXAMPLES[role]
    assert json.loads(h.reply(role,'AIR '+example))['kind'] in ('news','forecast','callin','corner')
    for bad in ('AIR WEATHER '+example,'AIR NEWS '+example+' extra'):
        assert 'Try' in h.reply(role,bad)
    if role!='pip':
        assert 'Try' in h.reply(role,'AIR NEWS '+h.EXAMPLES['pip'])

# Generalized two-alternative resource domains: fastest excludes minority queue, access serves 100%.
for m, h_q, n, expected_excluded in ((80, 20, 10, 20), (96, 24, 12, 24), (110, 30, 14, 30), (72, 18, 8, 18)):
    fast = h.pip(f'PLAN {m} {h_q} {n} fastest')
    both = h.pip(f'PLAN {m} {h_q} {n} access')
    assert fast['excluded'] == expected_excluded and both['excluded'] == 0
    assert h.dot(fast['dot_prompt'])['excluded'] == expected_excluded
    assert h.dot(both['dot_prompt'])['excluded'] == 0
print('Three handler examples, 8 fixtures, 4 resource domains, 12 broadcasts, one morning show, invalid input and read-only scope passed. Hosted transport untested.')
