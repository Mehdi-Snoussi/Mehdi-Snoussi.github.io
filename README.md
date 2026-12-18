# mehdi-snoussi.github.io

Mehdi Snoussi's site, served by GitHub Pages from `master`: the portfolio, the
apps page for social bios, and the privacy policies and terms of Carthage
Studio's nine apps on Google Play. Plain static HTML, no build step: every
page carries its own CSS and script.

| Path | What it is |
|---|---|
| `/` (`index.html`) | Portfolio: services, the shelf of nine apps (each with its screens, version, Play, privacy and terms links), client work, FAQ, about, contact |
| `/apps/` | One column of the nine apps with their Play links, for the TikTok and Instagram bios; `?src=tiktok\|instagram\|youtube` tags the Play links so installs show their source in Play Console |
| `/tt/`, `/ig/` | Short links for bios: redirect to `/apps/` with the platform tag |
| `/blue-hour/` | Blue Hour for owners of Android head units, in seven languages (`es/`, `pt/`, `fr/`, `id/`, `ru/`, `ar/`). Built in `bluehour/page/`; never edit it here |
| `/front-room/` | Front Room for Android tablets, in seven languages, with a clock any tablet can open (`clock/`) and a blog of eight articles (`blog/`). Built in `frontroom/page/`; never edit it here |
| `_src/` | Not published: what the apps' page builders share (`kit.py`), how a build comes into the site (`bring.py`), the sitemap (`sitemap.py`) |
| `/blue-hour/blog/` | Its blog: eight articles in English, wallpapers and boot logos to download. Built in `bluehour/page/blog/`; never edit it here |
| `/blue-hour-now/` | Blue hour around the world, city by city: Blue Hour's own page, in its own design. Built in `bluehour/now/`; never edit it here |
| `/legal/` | The legal centre: each app's privacy policy and terms, in that app's own design (see `legal/README.md`) |
| `/sitemap.xml`, `/robots.txt` | For search engines. Built in `bluehour/page/` too: a new page of the site goes into its `OTHERS` list |
| `/googlefcf996ae44529fcd.html` | Proves to Google Search Console that the site is ours; never delete it |
| `/app-ads.txt` | AdMob's seller file; it must stay at the domain root |

## The apps

| App | Package | Shelf panel | Legal |
|---|---|---|---|
| Dhikr | `com.carthage.dhikr` | `#panel-dhikr` | `legal/dhikr/` |
| SortFlow | `com.sortflow.sortflow` | `#panel-sortflow` | `legal/sortflow/` |
| AI Mystic | `com.carthage.aimystic` | `#panel-aimystic` | `legal/aimystic/` |
| Cascade | `com.carthage.cascade` | `#panel-cascade` | `legal/cascade/` |
| Zellia | `com.carthage.zellia` | `#panel-zellia` | `legal/zellia/` |
| Relic Revival | `com.carthage.relicrevival` | `#panel-relicrevival` | `legal/relicrevival/` |
| Blue Hour | `com.carthage.bluehour` | `#panel-bluehour` | `legal/bluehour/` |
| Mini Me | `com.carthage.minime` | `#panel-minime` | `legal/minime/` |
| Front Room | `com.carthage.frontroom` | `#panel-frontroom` | `legal/frontroom/` |

## Assets
`assets/apps/<app>.webp` is each app's store icon (192x192, from the app's
`store/icon_512.png`: when an icon changes on Play, change it here too);
`assets/apps/<app>/1-5.webp` are its five screens (540x1200, 960x540 for Blue
Hour's car screen, 960x600 for Front Room's tablet) and `t1-t5.webp` their
thumbnails (132x293, 128x72, 128x80). Front Room's are cut from its store
pictures (`frontroom/store/screenshots/`, drawn by the app itself). They are the apps' own screens,
captured from the app, never mock-ups. Mini Me's come from its store renderer:
`flutter test test/store/store_shots_test.dart --dart-define=SITE=true` in the
`minime` repo writes `build/site/`.

## Adding an app
A shelf button and a panel in `index.html` (version from the app's
`pubspec.yaml`), a row in `apps/index.html`, a card in `legal/index.html`, and
its `legal/<app>/` pages; then update the counts ("nine apps") in all four.
