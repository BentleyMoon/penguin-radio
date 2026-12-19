"""Check local packaging, file references, and source parity."""
from pathlib import Path
from html.parser import HTMLParser
import re,json,base64,xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]
page=(root/'Penguin-Radio-Sandbox.html').read_text(encoding='utf-8')
class Markup(HTMLParser):
    def __init__(self):
        super().__init__();self.ids=[];self.images=[]
    def handle_starttag(self,tag,items):
        attrs=dict(items)
        if 'id' in attrs:self.ids.append(attrs['id'])
        if tag=='img':self.images.append(attrs['src'])
parsed=Markup();parsed.feed(page)
assert len(parsed.ids)==len(set(parsed.ids))
assert set(parsed.images)=={'assets/fi.svg','assets/studio.webp','assets/review.webp'}
assert all((root/x).exists() for x in parsed.images)
assert not (set(re.findall(r"\$\('([^']+)'\)",page))-set(parsed.ids))
assert not re.search(r'@(MARK|SCENE|REVIEW)@',page)
for name in ['station.js','desk.js','crew.css','checks.js','radio.js']:
    assert (root/'src'/name).read_text(encoding='utf-8') in page
for name in ['studio.webp','review.webp']:
    raw=(root/'assets'/name).read_bytes()
    assert raw.startswith(b'RIFF') and raw[8:12]==b'WEBP' and len(raw)>100000
ET.parse(root/'assets'/'fi.svg')
assert len(set(d['species'] for d in json.loads((root/'src'/'crew.json').read_text(encoding='utf-8'))))==6
portable=root.parent/'Penguin-Radio-Portable.html'
if portable.is_file():
    check=Markup();check.feed(portable.read_text(encoding='utf-8'))
    assert len(check.images)==3
    for a,b in zip(parsed.images,check.images):
        assert base64.b64decode(b.split(',',1)[1])==(root/a).read_bytes()
    print('Portable art parity passed')
print('HTML controls, embedded sources, roster and asset validation passed')
