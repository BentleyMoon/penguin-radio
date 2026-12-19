"""Rebuild the lightweight HTML and optionally a portable copy. Python 3, stdlib."""
import base64, json, sys
from pathlib import Path
root = Path(__file__).resolve().parent
def source(file):return (root/'src'/file).read_text(encoding='utf-8')
crew = json.loads(source('crew.json'))
assert len({p['species'] for p in crew}) == len({p['id'] for p in crew}) == 6
doc = source('interface.html').replace('</style>',source('crew.css')+'\n</style>')
doc += 'const crew = '+json.dumps(crew,ensure_ascii=False)+';\n'
doc += '\n'.join(source(name) for name in ('station.js','desk.js','checks.js','radio.js'))
doc += '\nrender();\n</script></body></html>\n'
for portable in [False,True] if '--portable' in sys.argv else [False]:
    text=doc
    for key,filename,ext in [('MARK','fi.svg','svg+xml'),('SCENE','studio.webp','webp'),('REVIEW','review.webp','webp')]:
        uri='assets/'+filename
        if portable:uri='data:image/'+ext+';base64,'+base64.b64encode((root/uri).read_bytes()).decode()
        placeholder='@'+key+'@'
        assert placeholder in text
        text=text.replace(placeholder,uri)
    out=(root/'Penguin-Radio-Sandbox.html') if not portable else root.parent/'Penguin-Radio-Portable.html'
    out.write_text(text,encoding='utf-8',newline='\n')
    print(out.name,out.stat().st_size)
    if not portable:
        (root/'index.html').write_text(text,encoding='utf-8',newline='\n')

# Keep the hosted templates independently pasteable.
templates=root/'agents'
for role in ('pip','dot','miso'):
    complete=(templates/'chat.tpl').read_text(encoding='utf-8').replace('@CORE@',(templates/'handlers.py').read_text(encoding='utf-8')).replace('@ROLE@',role)
    (templates/(role+'_hosted.py')).write_text(complete,encoding='utf-8',newline='\n')
