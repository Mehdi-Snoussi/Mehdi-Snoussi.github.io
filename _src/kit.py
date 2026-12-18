"""What the studio's app pages share: reading articles, typography, fonts, the studio's channels, the facts search
engines read. The look is never shared: each app's page/ folder has its own design. sitemap.py lists the whole site."""
import html, io, json, os, re, subprocess
from urllib.parse import quote

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image

SITE, ROOT = 'https://mehdi-snoussi.github.io', os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
MAIL = 'apps.contact.supports@gmail.com'
CHANNELS = [('YouTube', 'youtube', 'https://www.youtube.com/@carthage_studio_apps'), ('TikTok', 'tiktok', 'https://www.tiktok.com/@carthage_studio_apps'),
            ('Instagram', 'instagram', 'https://www.instagram.com/carthage_studio_apps/')]
STUDIO = {'@type': 'Organization', 'name': 'Carthage Studio', 'url': SITE + '/', 'sameAs': [c[2] for c in CHANNELS]}
NAMES = {'ja': '日本語', 'en': 'English', 'es': 'Español', 'pt': 'Português', 'fr': 'Français', 'de': 'Deutsch', 'id': 'Indonesia', 'ru': 'Русский', 'tr': 'Türkçe', 'it': 'Italiano', 'pl': 'Polski', 'ar': 'العربية'}
BLOG = {'ja': 'ブログ（英語）', 'en': 'Blog', 'es': 'Blog (en inglés)', 'pt': 'Blog (em inglês)', 'fr': 'Blog (en anglais)', 'de': 'Blog (auf Englisch)', 'id': 'Blog (bahasa Inggris)', 'ru': 'Блог (на английском)',
        'tr': 'Blog (İngilizce)', 'it': 'Blog (in inglese)', 'pl': 'Blog (po angielsku)', 'ar': 'المدونة (بالإنجليزية)'}
e = html.escape
attr = lambda s: e(s, quote=True)


def mark(name, size=22):
    svg = open(os.path.join(os.path.dirname(__file__), 'icons', name + '.svg'), encoding='utf-8').read()
    d = re.search(r' d="([^"]+)', svg).group(1)
    return f'<svg viewBox="0 0 24 24" width="{size}" height="{size}" aria-hidden="true"><path fill="currentColor" d="{d}"/></svg>'


def social(words=True):
    return '<nav class="social" dir="ltr" aria-label="Carthage Studio">' + ''.join(
        f'<a href="{u}" rel="me"' + ('' if words else f' aria-label="{n}"') + f'>{mark(i)}{n if words else ""}</a>' for n, i, u in CHANNELS) + '</nav>'


def typeset(t):
    """Curly apostrophes, and a number kept with its unit. Tags, scripts and code stay as they are."""
    def words(s): return re.sub(r'(?<=\d) (?=(?:mAh|mA|Ah|GB|MB|KB|%|°C|minutes|seconds|hours|days|weeks|months|years|inches|per cent)\b)', '\u00a0', s.replace("'", '’'))
    return ''.join(s if s.startswith('<') else words(s) for s in re.split(r'(<script.*?</script>|<code>.*?</code>|<[^>]+>)', t, flags=re.S) if s)


def posts(folder):
    """Articles: <slug>.html, its first line the facts as JSON; after a line SOURCES, one source a line."""
    out = []
    for f in os.listdir(folder):
        head, _, rest = open(os.path.join(folder, f), encoding='utf-8').read().partition('\n')
        body, _, src = rest.partition('\nSOURCES\n')
        out.append({**json.loads(head), 'slug': f[:-5], 'body': body.strip(), 'sources': [s for s in src.strip().split('\n') if s]})
    return sorted(out, key=lambda p: p['order'])


def play(package, campaign, spot, lang='en'):
    ref = quote(f'utm_source=site&utm_medium=web&utm_campaign={campaign}&utm_content={spot}', safe='')
    return attr(f'https://play.google.com/store/apps/details?id={package}&hl={lang}&referrer={ref}')


def ld(facts): return f'<script type="application/ld+json">{json.dumps(facts, ensure_ascii=False).replace("<", chr(92) + "u003c")}</script>'


def head(title, desc, url, image, name, theme, icon, css, facts, lang='en', langs=None, kind='website', og=None, more=''):
    """The head of a page. [langs]: {code: address} of the same page in other languages."""
    alt = ''.join(f'<link rel="alternate" hreflang="{l}" href="{u}">\n' for l, u in (langs or {}).items())
    if langs: alt += f'<link rel="alternate" hreflang="x-default" href="{langs["en"]}">\n'
    return f'''<!doctype html>
<html lang="{lang}" dir="{'rtl' if lang == 'ar' else 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{attr(desc)}">
<link rel="canonical" href="{url}">
{alt}<meta property="og:type" content="{kind}">
<meta property="og:site_name" content="{attr(name)}">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{attr(og or title)}">
<meta property="og:description" content="{attr(desc)}">
<meta property="og:image" content="{image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="{theme}">
<link rel="icon" href="{icon}">
<link rel="stylesheet" href="{css}">
{more}{ld(facts)}
</head>
'''


def app_facts(name, package, desc, url, image, android, category='UtilitiesApplication', lang='en', more=None):
    return {'@context': 'https://schema.org', '@type': 'MobileApplication', 'name': name, 'operatingSystem': android, 'applicationCategory': category, 'description': desc, 'inLanguage': lang,
            'url': url, 'image': image, 'installUrl': f'https://play.google.com/store/apps/details?id={package}', 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'}, 'author': STUDIO, **(more or {})}


def article_facts(p, url, image, app, home, icon):
    crumbs = [(app, home), ('Blog', home + 'blog/'), (p['h1'], None)]
    return [{'@context': 'https://schema.org', '@type': 'BlogPosting', 'headline': p['h1'], 'description': p['desc'], 'datePublished': p['date'], 'dateModified': p.get('updated', p['date']), 'inLanguage': 'en', 'image': image,
             'mainEntityOfPage': url, 'author': STUDIO, 'publisher': {**STUDIO, 'logo': icon}},
            {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': n, **({'item': u} if u else {})} for i, (n, u) in enumerate(crumbs)]}]


def day(iso):
    y, m, d = map(int, iso.split('-'))
    return f'{d} {"January February March April May June July August September October November December".split()[m - 1]} {y}'


LATIN = [*range(0x20, 0x7F), *range(0xA0, 0x180), 0x218, 0x219, 0x21A, 0x21B, *range(0x2010, 0x2027), 0x202F, 0x20AC, 0x2192, 0x2212]
ARABIC = [0x20, *range(0x21, 0x40), *range(0x600, 0x700), *range(0x750, 0x780), *range(0xFB50, 0xFE00), *range(0xFE70, 0xFEFF), 0xAB, 0xBB, 0x200C, 0x200F]


def font(src, dst, axes=None, chars=LATIN):
    """Cuts a font to the letters and the widths a page uses, as woff2."""
    v = TTFont(src)
    o = subset.Options(); o.layout_features = ['*']; o.name_IDs = ['*']; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=chars); s.subset(v)
    buf = io.BytesIO(); v.save(buf); buf.seek(0); v = TTFont(buf)
    if axes and 'fvar' in v: v = instancer.instantiateVariableFont(v, {a.axisTag: axes[a.axisTag] for a in v['fvar'].axes if a.axisTag in axes})
    v.flavor = 'woff2'; os.makedirs(os.path.dirname(dst), exist_ok=True); v.save(dst)


def picture(src, dst, size=None, quality=82, box=None, **how):
    im = src if isinstance(src, Image.Image) else Image.open(src)
    im = im.convert('RGB')
    if box: im = im.crop(box)
    if size: im = im.resize(size, Image.LANCZOS)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im.save(dst, quality=quality, **({'method': 6} if dst.endswith('webp') else {'optimize': True, 'progressive': True}), **how)


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8', newline='\n') as f: f.write(text)
