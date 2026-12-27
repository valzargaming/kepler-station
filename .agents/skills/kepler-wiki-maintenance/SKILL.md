---
name: kepler-wiki-maintenance
description: Keep the Kepler Station (KSCC13) mdBook player wiki (wiki/) synchronized with the live state of the game whenever player-visible gameplay, maps, factions, TGUI 5 interfaces, 2.5D free_view controls, or connection flows change.
---

# Kepler Station (KSCC13) Wiki Maintenance

Read [AGENTS.md](../../../AGENTS.md), `.github/workflows/wiki.yml`, and `wiki/book.toml` before editing wiki files. The live wiki is built with stock `mdbook` and published from `master` to `https://valzargaming.github.io/kepler-station/wiki/`.

## When to Update `wiki/`

Update the relevant `wiki/src/` pages (and `wiki/src/SUMMARY.md` when adding, removing, or renaming pages) **in the same PR** whenever a change affects player-visible behavior, including:

- **How to play & connection flows** (BYOND launcher/BSM, Discord Activity `discord-app.valzargaming.com`, `discord_watch` / `discord_play`) -> `wiki/src/getting-started/how-to-play.md`
- **Controls & 2.5D `free_view` camera/tilted view** -> `wiki/src/getting-started/controls-and-25d-view.md`
- **TGUI 5 interfaces & HUD/UI flows** (`tgui/packages/tgui/interfaces/`) -> `wiki/src/getting-started/tgui5-interface.md`
- **Setting & lore** -> `wiki/src/world/lore-and-overview.md`
- **Romulus Facility map, zones & environmental systems** -> `wiki/src/world/romulus-facility.md`
- **Factions, roles & departments** -> `wiki/src/world/factions-and-roles.md`
- **Character creation, origins & soft skills** -> `wiki/src/mechanics/character-and-skills.md`
- **Sociostatic Stability, Total War & Bleach Protocol** -> `wiki/src/mechanics/sociostatic-stability.md`
- **Outpost systems & strategic machinery** -> `wiki/src/mechanics/outpost-systems.md`
- **Dealernet, dead drops & economy** -> `wiki/src/mechanics/dealernet-and-economy.md`
- **Dynamic Director & outpost modifiers** -> `wiki/src/mechanics/dynamic-director.md`
- **Contributing & developer workflows** -> `wiki/src/dev/contributing.md`
- **Landing page / sidebar navigation** -> `wiki/src/index.md` and `wiki/src/SUMMARY.md` (if a top-level section title or its first page changes, also update `partPages` in `wiki/scripts/nav-additions.js`)

If a PR is purely internal (refactoring, CI-only, or test-only with no player-visible change), no wiki edit is required.

## Grounding & Formatting Rules

- **Verify against live code**: Ground every documented mechanic, keybind, map location, faction/role, and TGUI interface in actual DM code (`code/modules/kepler/`, `tgui/packages/tgui/interfaces/`, map files, or merged PRs).
- **Never document unimplemented features as live**: Planned, deferred, or legacy-reference concepts belong in `docs/design/`, not as live player behavior in `wiki/src/`.
- **Stock `mdbook` compatibility**:
  - `.github/workflows/wiki.yml` builds `wiki/` with stock `mdbook@0.4.52` (`wiki/book.toml` sets `create-missing = false` and `site-url = "/kepler-station/wiki/"`).
  - Do not introduce custom preprocessors, non-stock plugins, or a vendored `index.hbs` template; keep `wiki/scripts/nav-additions.js` and `wiki/theme/kepler.css` working on stock `mdbook`.
  - Use relative `.md` links between pages under `wiki/src/` and ensure every new page is registered in `wiki/src/SUMMARY.md`.
- **Deployment safety (`gh-pages/wiki/`)**:
  - `.github/workflows/wiki.yml` publishes `wiki/book/` into `gh-pages/wiki/` while preserving existing `dmdoc` API docs at the root of `gh-pages`.
  - Never reintroduce a stale upstream `CNAME` (e.g., `codedocs.tgstation13.org`) into `wiki/` or `gh-pages`.
- **Hygiene**: Use LF line endings and do not commit generated `wiki/book/` build artifacts.

## Local Verification

Run these checks from the repository root before pushing any `wiki/` change:

1. **Build the wiki with `mdbook`**:
   ```bash
   mdbook build wiki
   ```
   Confirm `wiki/book/index.html`, `wiki/book/theme/kepler.css`, and `wiki/book/scripts/nav-additions.js` are emitted.

2. **Check internal HTML links** (matches `.github/workflows/wiki.yml`; use `py -3` on Windows or `python3` on Linux):
   ```powershell
   py -3 -c "
   import html.parser, pathlib, sys
   root = pathlib.Path('wiki/book').resolve()
   broken = []
   class LinkCheck(html.parser.HTMLParser):
       def __init__(self, current):
           super().__init__()
           self.current = current
       def handle_starttag(self, tag, attrs):
           if tag != 'a': return
           href = dict(attrs).get('href')
           if not href or href.startswith(('http://', 'https://', 'mailto:', '#', 'javascript:')): return
           clean = href.split('#', 1)[0].split('?', 1)[0]
           if not clean: return
           if not (self.current.parent / clean).resolve().exists():
               broken.append(f'{self.current.relative_to(root)} -> {href}')
   pages = sorted(root.rglob('*.html'))
   for page in pages:
       LinkCheck(page).feed(page.read_text(encoding='utf-8'))
   if broken:
       print('Broken internal links:\n' + '\n'.join(f'  - {b}' for b in broken), file=sys.stderr)
       sys.exit(1)
   print(f'Verified internal links across {len(pages)} HTML pages.')
   "
   ```

3. **Syntax-check the navigation script**:
   ```bash
   node --check wiki/scripts/nav-additions.js
   ```

4. **Clean up local build output** before committing (`Remove-Item -Recurse -Force wiki/book` on Windows or `rm -rf wiki/book` on Linux).
