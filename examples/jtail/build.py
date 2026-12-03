from pathlib import Path
from base64 import b64encode
import re
import json, sys
from src.editorial.economics import economics_svg
example=Path(__file__).resolve().parent
root=example.parents[1]
p=example/'src'
kit=root/'library'
skill=root/'.agents/skills/frontend-slides'
s=(p/'template.html').read_text(encoding='utf-8').replace('@@warehouseSlide@@',(p/'editorial/warehouse.html').read_text(encoding='utf-8').strip())
def uri(path,mime): return 'data:'+mime+';base64,'+b64encode(path.read_bytes()).decode()
assets={'font':uri(kit/'fonts/Geologica.woff2','font/woff2'),'base':(skill/'viewport-base.css').read_text(encoding='utf-8'),'contour':uri(kit/'patterns/contour-nested.svg','image/svg+xml'),'fan':uri(kit/'patterns/radius-fan.svg','image/svg+xml')}
arcade=p/'editorial/arcade'
assets['pixelFont']=uri(kit/'fonts/press-start-2p'/'pixel.woff2','font/woff2')
assets['arcadeGame']=re.sub(r'@@sprite-([a-z-]+)@@',lambda m:uri(arcade/(m[1]+'.png'),'image/png'),(arcade/'game.js').read_text(encoding='utf-8'))
assets['feeReceipt']=(p/'illustrations/fee-receipt.svg').read_text(encoding='utf-8')
hooks=json.loads((p/'hooks.json').read_text(encoding='utf-8'))
assets['runtime']=re.sub(r'@@(\w+)@@',lambda m:hooks[m[1]],(root/'engine/presentation.js').read_text(encoding='utf-8'))
assets['economics']=economics_svg()
assets['economicsMotion']=(p/'editorial/economics-motion.js').read_text(encoding='utf-8')
import_dir = p/'editorial/import'
def embed_import_asset(match):
 name = match[1]
 folder = kit/'fonts/manrope' if name.startswith('manrope-') else import_dir
 filename = next(folder.glob(name + '.*'))
 mime = 'font/woff2' if filename.suffix == '.woff2' else 'image/webp'
 return uri(filename, mime)
def embed_import(source):
 return re.sub(r'@@import-([\w-]+)@@', embed_import_asset, source)
assets['importScene'] = embed_import((import_dir/'scene.html').read_text(encoding='utf-8'))
assets['editorial'] = (p/'editorial/design.css').read_text(encoding='utf-8') + embed_import((import_dir/'scene.css').read_text(encoding='utf-8'))
assets['hero']=uri(p/'editorial/vitrines-campaign.webp','image/webp')
assets['launchScene']=re.sub(r'@@launch-([\w-]+)@@',lambda m:uri(p/f'illustrations/launch-{m[1]}.webp','image/webp'),(p/'illustrations/launch.svg').read_text(encoding='utf-8'))
for photo in (p/'editorial/partners').glob('*.webp'):
 assets['partner-'+photo.stem]=uri(photo,'image/webp')
assets['buyer-portraits']=uri(p/'editorial/buyer-portraits.jpg','image/jpeg')
for carrier in ('market','cdek'):
 assets['warehouse-'+carrier]=uri(p/f'editorial/partners/{carrier}.png','image/png')
assets['warehouse-ozon']=uri(p/'editorial/partners/ozon-flat.svg','image/svg+xml')
assets['network']=(p/'illustrations/order-network.svg').read_text(encoding='utf-8')
assets['packing']=uri(p/'packing.jpg','image/jpeg')
assets['loop']=(p/'illustrations/loop.js').read_text(encoding='utf-8')
for nm in ['oil','calming','retinal']:assets[nm]=uri(kit/f'photos/{nm}.jpg','image/jpeg')
assets['machine']=re.sub(r'@@(oil|calming|retinal)@@',lambda m:assets[m[1]],(p/'illustrations/figure.svg').read_text(encoding='utf-8'))
white_logo=(kit/'brand/jtail-on-dark.svg').read_text(encoding='utf-8').replace('#ECFF19','#FFFFFF')
assets['whiteLogo']='<img class="brand" alt="Jtail" src="data:image/svg+xml;base64,'+b64encode(white_logo.encode()).decode()+'">'
assets['brandMark']='<img class="brand-mark" src="'+uri(kit/'brand/mark.svg','image/svg+xml')+'" alt="Jtail">'
for nm in ['store','warehouse','users','package','receipt','arrow-right','arrow-left','pencil','credit-card']:
 assets['i-'+nm]='<span aria-hidden="true" class="pix" style="--pix:url('+uri(p/f'editorial/figma-icons/{nm}.svg','image/svg+xml')+')"></span>'
s=re.sub(r'@@([\w-]+)@@',lambda m:assets[m[1]],s)
lic='\n'.join((kit/f).read_text(encoding='utf-8') for f in ['fonts/OFL.txt','icons/LICENSE.txt'])
lic+='\n'+(kit/'fonts/press-start-2p/OFL.txt').read_text(encoding='utf-8')
s=s.replace('</head>','<!-- Font and icon licenses\n'+lic.replace('--','—')+'\n-->\n</head>')
output = root/'dist/jtail.html'
output.parent.mkdir(exist_ok=True)
output.write_bytes(s.encode('utf-8'))
print(output)
