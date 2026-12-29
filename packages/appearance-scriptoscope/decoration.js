import { getWindowGeometry, renderWindow } from '@khawkins98/scriptoscope/renderer';

function usable(rect, index, rects) {
  if (!rect || rect.w <= 0 || rect.h <= 0) return false;
  return !rects.slice(0, index).some(other =>
    rect.x < other.x + other.w && other.x < rect.x + rect.w &&
    rect.y < other.y + other.h && other.y < rect.y + rect.h);
}

function place(element, { x, y, w, h }) {
  for (const [name, value] of Object.entries({ x, y, w, h })) {
    element.style.setProperty('--frame-' + name, value + 'px');
  }
}

// Classicy owns the editor and commands. Only handle the two tested layouts.
export function decorate(host, load, pending, fallback) {
  const utility = host.classList.contains('classicyWindowUtilityTitled');
  const normal = utility ? 'titled-utility-window' : 'document-window';
  const shaded = utility ? 'collapsed-titled-utility' : 'collapsed-document-window';
  if (!utility && !host.classList.contains('classicyWindowDocument')) return;
  const bar = host.querySelector(':scope > .classicyWindowTitleBar');
  const content = host.querySelector(':scope > .classicyWindowContents');
  if (!bar || !content) return;
  const layer = document.createElement('div');
  layer.className = 'scheme-frame';
  layer.inert = true;
  host.append(layer);
  let scheme, pressedWidget, previous;
  let extents = {}; // Last measured borders, keyed by shaded.
  let generation = 0;

  function reset() {
    delete host.dataset.scriptoscopeFrame;
    host.querySelector(':scope > .classicyWindowResizer')?.removeAttribute('data-art');
    layer.replaceChildren();
    for (const node of [host, content, ...bar.querySelectorAll('[data-classicy-control]'), ...host.querySelectorAll(':scope > .classicyWindowResizer')]) {
      for (const prop of ['x', 'y', 'w', 'h', 'shade', 'right', 'bottom']) node.style.removeProperty('--frame-' + prop);
    }
  }

  function paint() {
    const job = prepare();
    pending.add(job);
    job.finally(() => pending.delete(job));
  }

  async function prepare() {
    const id = ++generation;
    if (!scheme || !host.dataset.scriptoscopeState) return reset();
    const title = host.getAttribute('aria-label') || '';
    const [state, shade] = host.dataset.scriptoscopeState.split(' ');
    const collapsed = shade === 'shaded';
    const width = host.offsetWidth;
    const height = host.offsetHeight;
    if (!width || !height) return;
    const options = { title, state, pressedWidget, collapsed,
      windowType: collapsed ? shaded : normal };
    try {
      const theme = await load(scheme);
      if (id !== generation) return;
      // Classicy specifies outer sizes. Fit the content to the frame each
      // paint actually composes. Shading or an empty title can change its
      // borders, so check every paint and refit if the last measurement is off.
      // Both supported window types shade to zero content height.
      let extent = extents[collapsed] ?? { x: 0, y: 0 };
      let frame, g;
      for (let pass = 0; pass < 3; pass++) {
        frame = await renderWindow(theme, {
          ...options, width: width - extent.x, height: collapsed ? 0 : height - extent.y,
        });
        if (id !== generation) return;
        g = getWindowGeometry(frame);
        if (g.width === width && (collapsed || g.height === height)) break;
        extent = { x: g.width - g.body.w, y: g.height - g.body.h };
      }
      extents[collapsed] = extent;
      const controls = [...bar.querySelectorAll('[data-classicy-control]')];
      const roles = controls.map(c => c.dataset.classicyControl);
      const rects = roles.map(role => g.widgets.find(w => w.role === role)?.rect);
      // A real command without artwork is invisible. Extra artwork looks clickable.
      const missing = roles.find((role, i) => !rects[i]);
      const extra = g.widgets.find(w => !roles.includes(w.role));
      if (missing) throw new Error(`The frame lacks a ${missing} button.`);
      if (extra) throw new Error(`The window has no ${extra.role} command.`);
      if (g.width !== width || (!collapsed && g.height !== height) ||
          !controls.length || !rects.every(usable) ||
          rects.some(r => r.x < 0 || r.y < 0 || r.x + r.w > width || r.y + r.h > g.height)) {
        throw new Error('Unsupported window layout');
      }
      // Commit the complete frame and Classicy targets in one turn.
      host.dataset.scriptoscopeFrame = scheme;
      layer.replaceChildren(frame);
      place(content, g.body);
      controls.forEach((c, i) => place(c, rects[i]));
      host.style.setProperty('--frame-y', g.body.y + 'px');
      // Start shading at the title height so ResizeObserver sees the transition.
      // Some shaded frames (1984) also retain a lower border.
      host.style.setProperty('--frame-shade', (collapsed ? g.height : g.body.y) + 'px');
      const grip = host.querySelector(':scope > .classicyWindowResizer');
      const art = frame.querySelector('[part~="growbox"]');
      if (grip) {
        host.style.setProperty('--frame-right', (width - g.body.x - g.body.w) + 'px');
        host.style.setProperty('--frame-bottom', (g.height - g.body.y - g.body.h) + 'px');
        grip.toggleAttribute('data-art', !!art);
        if (art) place(grip, { x: art.offsetLeft, y: art.offsetTop, w: art.offsetWidth, h: art.offsetHeight });
      }
    } catch (error) {
      if (id !== generation) return;
      scheme = '';
      reset();
      fallback('Using Classicy Platinum. ' + error.message);
    }
  }

  function press(event) {
    pressedWidget = event.target.closest('[data-classicy-control]')?.dataset.classicyControl;
    if (pressedWidget) paint();
  }
  function release() {
    if (!pressedWidget) return;
    pressedWidget = undefined;
    paint();
  }
  const resize = new ResizeObserver(paint);
  resize.observe(host, { box: 'border-box' });
  bar.addEventListener('pointerdown', press, true);
  window.addEventListener('pointerup', release, true);
  window.addEventListener('pointercancel', release, true);
  return {
    update(next) {
      const signature = JSON.stringify([next, host.dataset.scriptoscopeState, host.getAttribute('aria-label'),
        ...Array.from(bar.querySelectorAll('[data-classicy-control]'), c => c.dataset.classicyControl)]);
      if (previous === signature) return;
      previous = signature;
      if (scheme !== next) {
        // The new archive may take time to load. Keep native commands
        // visible and usable until their matching artwork is ready.
        if (host.hasAttribute('data-scriptoscope-frame')) reset();
        extents = {};
      }
      scheme = next;
      paint();
    },
    dispose() {
      generation++;
      resize.disconnect();
      bar.removeEventListener('pointerdown', press, true);
      window.removeEventListener('pointerup', release, true);
      window.removeEventListener('pointercancel', release, true);
      reset();
      layer.remove();
    },
  };
}
