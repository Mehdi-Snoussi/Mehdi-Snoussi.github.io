"""Brings an app's built pages into the site, then writes the sitemap again.

  py -X utf8 _src/bring.py frontroom front-room        (the app's folder beside the site, its address)

Only what is new or changed is copied. Nothing is deleted: what the site has and the build has not is named.
Nothing goes online until the site is committed and pushed.
"""
import filecmp, os, shutil, sys

import sitemap

ROOT = sitemap.ROOT
app, to = sys.argv[1:3]
src, dst = os.path.join(os.path.dirname(ROOT), app, 'build', 'page'), os.path.join(ROOT, to)
new = changed = 0
for here, _, files in os.walk(src):
    for f in files:
        a = os.path.join(here, f); b = os.path.join(dst, os.path.relpath(a, src))
        if os.path.exists(b):
            if filecmp.cmp(a, b, False): continue
            changed += 1
        else: new += 1
        os.makedirs(os.path.dirname(b), exist_ok=True); shutil.copyfile(a, b)
for here, _, files in os.walk(dst):
    for f in files:
        r = os.path.relpath(os.path.join(here, f), dst)
        if not os.path.exists(os.path.join(src, r)): print('on the site only:', to + '/' + r.replace(os.sep, '/'))
print(f'/{to}/: {new} new, {changed} changed')
sitemap.main()
