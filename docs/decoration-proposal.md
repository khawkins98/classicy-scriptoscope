# A small window decoration hook for Classicy

Discussion draft for [#702](https://github.com/khawkins98/scriptoscope/issues/702).
This is a proposed Classicy API. The local example exercises the behavior
with a registered package on 4.7.5. No change has been submitted upstream.

## Why an integration point helps

A Classicy window already knows which buttons exist, when it is shaded and
how large it was before shading. The public decoration hook now provides active
and shaded state. The adapter still infers command availability and window
kind from markup and tracks expanded dimensions with resize observations. It also overrides Platinum
styles to align those buttons. A public place to insert a canvas alone would
leave this coupling in place.

One optional callback on a window would let an app try a different frame
without changing other windows. An appearance package could supply the same
callback later. Keep the existing default when the callback is absent.

## Sketch for top-titled document and utility windows

All coordinates are CSS pixels from the frame's top left. The host supplies
the expanded outer size even for a shaded paint. The returned height includes
any shaded lower border. A zero-height body alone cannot determine it.

```ts
type Command = 'close' | 'zoom' | 'collapse';
type Rect = { x: number; y: number; w: number; h: number };

type PaintDecoration = (request: {
  kind: 'document' | 'utility';
  title: string;
  width: number;
  expandedHeight: number;
  active: boolean;
  shaded: boolean;
  commands: readonly Command[];
  pressed?: Command;
  resizable: boolean;
}, signal: AbortSignal) => Promise<{
  artwork: HTMLElement;
  height: number;
  body: Rect;
  buttons: Partial<Record<Command, Rect>>;
  resize?: Rect;
} | null>;
```

- **Classicy** owns the request, live editor, actual buttons, drag behavior,
  keyboard focus, outer size, positioning and stacking. It triggers a new
  request when these paint inputs change. The title drag area runs from the
  top edge to the body's top, excluding controls. Side titles are outside
  this first experiment.
- **The adapter** owns its theme and paints a detached decorative element.
  It can decline with `null` when the scheme cannot represent the commands.
  It must never move a mounted canvas or application content into a candidate.
  Use the renderer's snapshot for the body and buttons. A renderer needing
  layout to measure its grip could use a private off-screen mount. Classicy
  supplies its default grip if the optional resize rectangle is absent.
- **Commit** the current artwork and geometry together. Classicy keeps the
  layer inert, below the editor, and keeps clicks on its own controls. It
  hides the editor while shaded and preserves a keyboard route to restore.
  Reject incomplete, extra, overlapping or out-of-frame controls. Use the
  native frame on a current failure, refusal or invalid layout. Keep the
  actual commands available.
- **Supersession** aborts the old request. Ignore its result or failure even
  if the painter cannot stop. On unmount invalidate outstanding requests
  and remove the decorative layer. The app releases shared themes after
  borrowers settle. The first version assumes disposable DOM artwork with
  no per-frame subscriptions.

## Acceptance examples

1. A three-command document switches between Reference, 1984 and Platinum 8.
   The same editor retains text, selection and focus. Late results lose.
2. A titled Platinum 8 utility paints Close and Collapse. If Zoom is enabled,
   preserve the native frame with its working Zoom command. With Zoom disabled,
   align the two buttons and keep keyboard restore working.
3. A utility with Zoom disabled requests a three-button frame. Refuse the
   frame so painted Zoom artwork never becomes a dead target.
4. A window without the callback retains the current Classicy appearance,
   commands and layout. Closing during a pending paint must leave no layer.

The first three are prototype scenarios. The fourth and the proposed callback
itself need verification in Classicy if its maintainers want to pursue this.
A global registry, Scriptoscope imports in Classicy, theme-specific flags,
new Scriptoscope APIs and desktop-wide theming are unnecessary for this trial.
