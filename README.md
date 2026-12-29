# Scriptoscope × Classicy

An experimental [Classicy](https://github.com/robbiebyrd/classicy) appearance
package and static desktop demo. [Scriptoscope](https://github.com/khawkins98/scriptoscope)
draws Kaleidoscope frames around live HTML. Classicy owns the controls,
window commands, keyboard behavior and stacking.

[Try the live desktop](https://khawkins98.github.io/classicy-scriptoscope/)

**Status.** This is a proof of concept. Classicy is building
[a converter](https://github.com/robbiebyrd/classicy/pull/422) that turns a
Kaleidoscope scheme into a native appearance package. That is the intended
long-term route. This demo stays small and gets fixes for existing behavior.

## Run a clean checkout

Use Node 24 with npm, Git and tar. The first command fetches a pinned
Scriptoscope commit from GitHub and installs both projects' locked dependencies.
It needs network access. No sibling repository or private archive is needed.

```sh
npm run bootstrap
npm run dev
```

Open the printed URL including `/classicy-scriptoscope/`. For a static preview
use `npm run build` then `npm run preview`. The desktop is laid out for a
large screen and scrolls on smaller displays.

### Try it

1. Notebook opens on launch. Set **Frame** to **Crayon OS** in Draft and
   **Apple Lisa for K2.1** in Ideas. Try resizing, zooming and shading each
   window. Choose **Reference** or **Classicy Platinum** to switch back.
   The browser fetches each historical archive on first selection.
2. **Open scheme…** selects a local Kaleidoscope `.sit` or `.rsrc` for one
   window. Files are read in this tab. The demo has no upload endpoint.
   Use trusted files. The cache lasts until shutdown. Reload after 12
   selections to clear it. A missing command or failed paint restores
   Platinum and explains why.
3. In **Tools**, turn off **Allow Zoom**. Reference would draw an inoperable
   Zoom button, so the native frame returns. Try a two-command utility such
   as Platinum 8 with and without Zoom if you have the archive.
4. **Open Counter** and increment the count. Switch the desktop to Platinum
   and back. The counter keeps its value. This app imports only Classicy and
   React. **Open Notebook** also reopens individual closed windows. Closing
   a note discards its unsaved text. Switching frames leaves it in place.

## How it fits together

- [The package](packages/appearance-scriptoscope/README.md) registers
  `scriptoscope` with Classicy and uses its public decoration hook for
  activation and shade state. It reuses installed Platinum CSS and control
  behavior. Menu bars, buttons and scrollbars use a derived tint. They do
  not reproduce original scheme artwork. See [the menu investigation](https://github.com/khawkins98/scriptoscope/issues/705).
- [Notebook](demo/apps/Notebook.jsx) optionally selects individual frames.
  [Counter](demo/apps/Counter.jsx) exercises whole-desktop changes.
  [The adapter](packages/appearance-scriptoscope/decoration.js) uses
  `getWindowGeometry` for button and content rectangles. It still queries
  Classicy markup, re-scopes CSS and uses rectangular targets. Native
  fallback can change border widths. Only top-titled documents and utilities
  at renderer scale 1 have been exercised.
- [The pin](scripts/version.mjs) selects the merged renderer including
  Scriptoscope #696 and #699. The npm 0.11.0 build lacks the required export.
  The bootstrap builds in a temporary directory, packs with lifecycle hooks
  disabled and unpacks the result into the ignored `.runtime/package` link
  target. The two apps and the adapter share one renderer. To upgrade, review
  the new SHA, change the pin, regenerate the local runtime and lockfile if
  needed and rerun the browser checks. Switch to a registry release once it
  satisfies the same checks.
- `npm run pack:appearance` creates a private local tarball. For a separate
  React project install that archive and the matching `.runtime/*.tgz` with
  both Classicy peers at 4.7.7. Follow the [mount example](packages/appearance-scriptoscope/README.md).
  No package is published by this repository.

## Tests

```sh
npm run build
npx playwright install chromium firefox
npm test
```

The test starts and closes its own preview server. Chromium and Firefox
check package switching, local file success, stale reads and failure, control availability,
Tab focus behind a zoomed window, backward selection, editor visibility,
actual resize drags, shading frames whose width changes, switching packages while shaded, keyboard restore,
partial reopen, narrow fallback and requests under the project path.
The build compares all three archives with their pinned originals and verifies
the credits and dependency notices. The bootstrap also keeps the 1138 and
Animals archives in `.runtime/tests` for the shading checks. They never
enter the site.

For optional comparisons set `LOCAL_THEMES` to an absolute directory containing
the six [comparison inputs](tests/schemes.js) under their named subfolders.
Run `LOCAL_THEMES=/path/to/themes npm test`. Playwright opens each file through
the same browser picker. These assets never enter the Vite build.

## GitHub Pages

The [workflow](.github/workflows/pages.yml) runs checks on pull requests
and pushes to main. Deployment requires a separate manual run on main with
**deploy** selected, after the repository owner
enables GitHub Actions as the Pages source. The build targets a repository named `classicy-scriptoscope`.
If the repository name changes, update the base and credits route in
[vite.config.js](vite.config.js). Only `dist/` is uploaded.

**Bundled assets.** Vite bundles dependency assets,
including fonts, wallpaper, sound and a sample video, even for this muted
demo. Check emitted files and embedded data in `dist/` before confirming
redistribution rights. Platinum excludes fonts from its Unlicense. Its
font notes in `credits.txt` list no license for VCR OSD Mono. Omit or replace
any assets without permission before deployment. The archive
checks and generated notices do not establish redistribution rights.

## Credits and status

Thanks to Robbie Byrd and the Classicy contributors for the desktop,
Platinum and the separation between window behavior and appearance.
Scriptoscope Reference is an original design by the Scriptoscope contributors.
The two community schemes ship as complete, unmodified StuffIt archives
from the pinned Scriptoscope checkout. [Crayon OS](https://macthemes.garden/themes/a83c1d81e770-Crayon-OS)
by Karl von Laudermann includes its Read Me and Desktop file.
[Apple Lisa for K2.1](https://macthemes.garden/themes/f27478bdca3f-Apple-Lisa)
by R. Bensam and E. Deans remains together with its icons and Readme.
The original terms apply to each archive.

The site emits scheme metadata, source SHA, licenses, decoding notices and font
notes in `credits.txt`, with Vite's library notices in `dependencies.md`.
First-party integration code is [MIT licensed](LICENSE). Dependencies and
font files retain their own terms. User-supplied themes remain separate.

See [the investigation](https://github.com/khawkins98/scriptoscope/issues/702),
the [demo tracker](https://github.com/khawkins98/scriptoscope/issues/704) and
the [hook sketch](docs/decoration-proposal.md).
