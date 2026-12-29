# @scriptoscope/classicy

Experimental local appearance package for Classicy 4.7.7. Thanks to Robbie
Byrd and the [Classicy contributors](https://github.com/robbiebyrd/classicy).
The app supplies its own licensed schemes. No scheme or Platinum assets are
copied into this tarball. The browser build needs CSS import support.

Use the local Scriptoscope build containing `getWindowGeometry` and the
side-utility fixes (Scriptoscope PRs #696 and #699). The checkout still says
0.11.0, so a semver match alone cannot establish compatibility. See the repository
README for packing instructions. Install Classicy and its matching Platinum
package together, with React and React DOM. This package is private.

## Mount one desktop

```jsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import { Classicy } from '@classicy/classicy';
import { loadOwnedTheme } from '@khawkins98/scriptoscope';
import { registerScriptoscopeAppearance } from '@scriptoscope/classicy';

const container = document.getElementById('root');
const appearance = await registerScriptoscopeAppearance({
  root: container,
  defaultScheme: 'local',
  schemes: {
    local: () => loadOwnedTheme('/themes/local', { source: 'scheme.sit' }),
  },
});
const root = createRoot(container);
const defaultState = { System: { Manager: { Appearance: { packageId: appearance.id } } } };
root.render(<Classicy defaultState={defaultState}>{/* Your apps */}</Classicy>);

async function shutdown() {
  root.unmount();
  await appearance.dispose();
}
```

Registration loads the default scheme and rejects on failure. Each loader
must return a fresh owned theme. The registration shares that theme across
windows, retries failed loads on request and releases it after pending paints
settle at shutdown. Call `shutdown()` when removing the desktop. Register once
per Classicy registry. A saved preference may supersede the first-run seed.
To switch live use Classicy's `ClassicyDesktopChangeAppearancePackage` action
with `packageId: 'scriptoscope'` or `'platinum'`.

### Optional app choices

- Set `data-scriptoscope-scheme` on one child inside a window to choose a
  loader key. The empty string leaves the window in Platinum. Omit the
  attribute for the desktop default. Only configured keys can load archives.
- Provide `onFallback(host, message)` to explain a declined frame to users.
  The original controls remain usable. A scheme must match every command
  on the window, including Zoom and Collapse.
- Supply `uiFont` as a CSS font stack to override Platinum's UI font. The
  caller must supply the font and rights. No historical font is inferred.

### Experimental limits

The default archive's active header fill contributes 25% of a derived tint
to Platinum's system palette and desktop background. The original colors
remain when the fill is absent. Menu bars, buttons and scrollbars retain
Classicy rendering and behavior. Per-window scheme choices change frames
only. This is a hybrid appearance, with no claim of historical fidelity
outside the artwork rendered by Scriptoscope.

The prototype re-scopes installed Platinum CSS and depends on Classicy
window markup, including control selectors and the editor container.
Use top-titled document and utility windows at renderer scale 1. Resizing
and hits are rectangular. Untested arrangements include dialogs, side
titles, custom headers and desktops inside shadow roots. Package switches
and fallback can change border widths. Native controls remain available
while a different scheme loads. Top-titled windows use zero content
height while shaded, including when first attached in that state. Each
paint is measured and refitted if its borders differ from the last one, as
some shaded frames do. Recheck all assumptions before upgrading Classicy. See [the experiment tracker](https://github.com/khawkins98/scriptoscope/issues/702).
