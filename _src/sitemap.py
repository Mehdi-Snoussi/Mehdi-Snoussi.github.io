"""Writes the site's sitemap.xml and robots.txt from the pages themselves: py -X utf8 _src/sitemap.py

Every index.html that names itself as its own canonical address is listed, with its languages;
then the few older pages that name none.
"""
import os, re

SITE, ROOT = 'https://mehdi-snoussi.github.io', os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OLDER = ['', 'apps/', 'legal/'] + [f'legal/{a}/{p}.html' for a in ('bluehour', 'frontroom', 'dhikr', 'minime', 'aimystic', 'sortflow', 'cascade', 'zellia', 'relicrevival') for p in ('privacy', 'terms')]


def pages():
    for here, folders, files in os.walk(ROOT):
        folders[:] = sorted(f for f in folders if not f.startswith(('_', '.')) and f not in ('legal', 'apps', 'assets', 'fonts', 'tt', 'ig'))
        if 'index.html' not in files or here == ROOT: continue
        t = open(os.path.join(here, 'index.html'), encoding='utf-8').read(20000)
        own = SITE + '/' + os.path.relpath(here, ROOT).replace(os.sep, '/') + '/'
        if f'rel="canonical" href="{own}"' in t and 'noindex' not in t:
            yield own, re.findall(r'<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">', t)


def main():
    rows = [f'<url><loc>{u}</loc>' + ''.join(f'<xhtml:link rel="alternate" hreflang="{l}" href="{h}"/>' for l, h in alt) + '</url>\n' for u, alt in pages()]
    rows += [f'<url><loc>{SITE}/{p}</loc></url>\n' for p in OLDER if os.path.exists(os.path.join(ROOT, p, 'index.html') if p == '' or p.endswith('/') else os.path.join(ROOT, p))]
    with open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + ''.join(rows) + '</urlset>\n')
    with open(os.path.join(ROOT, 'robots.txt'), 'w', newline='\n') as f: f.write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n')
    print(len(rows), 'addresses')


if __name__ == '__main__': main()
