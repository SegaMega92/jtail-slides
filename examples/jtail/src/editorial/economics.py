"""Static SVG with a complete end frame. Amounts are illustrative for the marketplace."""
from html import escape
from pathlib import Path
from xml.etree import ElementTree

REVENUE = 10_000_000
HEIGHT = 452
WIDTH = 410
BASE = 576
MARKET = [
    ("Комиссия за продажу", 2_500_000, "percent"),
    ("Продвижение", 1_200_000, "megaphone"),
    ("Логистика", 1_000_000, "truck"),
    ("Хранение", 350_000, "box"),
    ("Эквайринг", 250_000, "credit-card"),
    ("Штрафы", 200_000, "warning-diamond"),
]
JTAIL = [("Комиссия 9% и подписка", 915_900, "receipt")]
ICON_DIR = Path(__file__).with_name('figma-icons')

def icon_symbol(name):
    # Reuse the exported 24px Figma geometry and inherit the slide foreground.
    icon = ElementTree.fromstring((ICON_DIR / (name + '.svg')).read_text())
    icon.tag = 'symbol'
    icon.set('id', 'cost-' + name)
    icon.attrib.pop('width')
    icon.attrib.pop('height')
    for shape in icon.iter():
        shape.tag = shape.tag.split('}')[-1]
        if shape.get('fill') == 'black':
            shape.set('fill', 'currentColor')
    return ElementTree.tostring(icon, encoding='unicode')

def rub(amount):
    return f"{amount:,}".replace(",", " ") + " ₽"

def channel(x, name, steps, key):
    kept = REVENUE - sum(amount for _, amount, _ in steps)
    y = BASE - HEIGHT * kept / REVENUE
    parts = [f'<g class="econ-lane {key}" data-lane="{key}" transform="translate({x} 0)">',
             f'<rect x="0" y="{BASE-HEIGHT}" width="{WIDTH}" height="{HEIGHT}" class="econ-outline"/>',
             f'<rect x="0" y="{y}" width="{WIDTH}" height="{BASE-y}" class="econ-body"/>']
    # Each overlay has its true height and detaches from the top of the remaining balance.
    top = BASE - HEIGHT
    for label, amount, icon in steps:
        height = HEIGHT * amount / REVENUE
        parts.append(f'''<g class="econ-event" data-amount="{amount}" opacity="0" aria-hidden="true">
          <rect class="econ-slice" x="0" y="{top}" width="{WIDTH}" height="{height}"/>
          <g class="econ-blade" transform="translate(0 {top+height})">
            <path d="M-7 0H{WIDTH+7}" stroke="#111411" stroke-width="4"/>
            <circle cx="{WIDTH}" r="19" fill="#eee9ff" stroke="#171a17" stroke-width="2"/>
            <use href="#cost-{icon}" x="{WIDTH-12}" y="-12" width="24" height="24" color="#151715"/>
          </g></g>''')
        top += height
    millions = f"{kept / 1_000_000:.2f}".replace(".", ",")
    parts += [f'<text x="0" y="80" class="econ-balance"><tspan class="econ-number">{millions}</tspan><tspan class="econ-unit"> млн ₽</tspan></text>',
              f'<text x="0" y="{BASE+45}" class="econ-name">{escape(name)}</text>', '</g>']
    return ''.join(parts)

def ledger(y, title, steps, key):
    parts = [f'<g class="econ-ledger" data-ledger="{key}" transform="translate(1005 {y})">',
             f'<text class="econ-label" y="0">{title}</text>']
    if key == "market":
        parts.append(f'<text class="econ-total" x="785" y="0" text-anchor="end">{rub(sum(item[1] for item in steps))}</text>')
    for i, (name, amount, icon) in enumerate(steps):
        parts.append(f'''<g class="econ-entry" transform="translate(0 {65+i*48})">
          <use href="#cost-{icon}" x="0" y="-22" width="24" height="24"/>
          <text x="48">{name}</text><text class="econ-deduction" x="785" text-anchor="end">−{rub(amount)}</text>
        </g>''')
    if key == 'shop':
        parts.append('<text class="econ-detail" x="48" y="110">900 000 ₽ комиссии + 15 900 ₽ за месяц</text>')
    parts.append('</g>')
    return ''.join(parts)

def economics_svg():
    symbols = "".join(icon_symbol(name) for _, _, name in MARKET + JTAIL)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1792 670" class="economics-chart" role="img" aria-labelledby="economics-title economics-desc" data-revenue="{REVENUE}" data-height="{HEIGHT}" data-base="{BASE}">
    <title id="economics-title">Остаток после списаний при одинаковой выручке</title>
    <desc id="economics-desc">Из 10 млн рублей на маркетплейсе после шести условных списаний остаётся 4 500 000 рублей. После комиссии и абонентской платы Jtail остаётся 9 084 100 рублей до других расходов магазина.</desc>
    <defs>{symbols}</defs>
    
    <path d="M{8+WIDTH+8} {BASE-HEIGHT}H{485-8}" stroke="#70796d" stroke-dasharray="4 8" aria-hidden="true"/>
    {channel(8, 'Маркетплейс', MARKET, 'market')}
    {channel(485, 'Магазин на Jtail', JTAIL, 'shop')}
    {ledger(28, 'Пример удержаний маркетплейса', MARKET, 'market')}
    {ledger(392, 'Плата за Jtail', JTAIL, 'shop')}
    </svg>'''
