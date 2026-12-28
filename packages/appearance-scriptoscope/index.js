import '@classicy/appearance-platinum';
import {
  getClassicyAppearancePackage, registerClassicyAppearancePackage,
  unregisterClassicyAppearancePackage,
} from '@classicy/classicy';
import { decorate } from './decoration.js';
import './frames.css';

const id = 'scriptoscope';
const marker = 'data-scriptoscope-state';

// Keep Platinum's contrast steps. These tints are contemporary UI choices.
function desktopTheme(base, theme, uiFont) {
  const fill = theme.source.manifest.headerColors?.active?.fill;
  const tint = value => {
    if (!/^#[a-f0-9]{6}$/i.test(fill)) return value;
    const rgb = parseInt(fill.slice(1), 16);
    return [16, 8, 0].reduce((result, shift) => {
      const channel = Math.round(((value >> shift & 255) * 3 + (rgb >> shift & 255)) / 4);
      return result | channel << shift;
    }, 0);
  };
  return {
    ...base, package: id, name: 'Scriptoscope',
    color: { ...base.color, system: base.color.system.map(tint) },
    typography: { ...base.typography, ui: uiFont || base.typography.ui },
    desktop: { ...base.desktop, backgroundImage: '', backgroundColor: tint(base.desktop.backgroundColor) },
  };
}

function appearance(theme, uiFont) {
  const base = getClassicyAppearancePackage('platinum');
  const scope = '[data-classicy-appearance=platinum]';
  if (!base?.css.includes(scope)) throw new Error('Unsupported Platinum stylesheet scope');
  const defaults = desktopTheme(base.defaults, theme, uiFont);
  return {
    ...base, id, name: 'Scriptoscope', defaults, presets: [defaults],
    // Reuse the installed package's compiled assets and styles without editing it.
    css: base.css.replaceAll(scope, '[data-classicy-appearance=scriptoscope]'),
    hooks: {
      ...base.hooks,
      decorate(component, state) {
        const original = base.hooks?.decorate?.(component, state);
        if (component !== 'Window') return original;
        const value = (state.active ? 'active' : 'inactive') + (state.collapsed ? ' shaded' : '');
        return { ...original, attrs: { ...original?.attrs, [marker]: value } };
      },
    },
  };
}

// The hook is pure. Observe only its desktop subtree to handle package switches,
// new windows, command changes and optional per-window scheme selections.
export async function registerScriptoscopeAppearance({ root, schemes, defaultScheme, uiFont, onFallback }) {
  if (!(root instanceof HTMLElement)) throw new TypeError('Expected a desktop container');
  const pending = new Set();
  const cache = new Map();
  function load(key) {
    if (!Object.hasOwn(schemes, key)) throw new Error('Unknown scheme');
    if (!cache.has(key)) {
      const loading = Promise.resolve().then(() => schemes[key]());
      cache.set(key, loading);
      loading.catch(() => cache.delete(key));
    }
    return cache.get(key);
  }

  const windows = new Map();
  function sync() {
    for (const [host, adapter] of windows) {
      if (root.contains(host) && host.hasAttribute(marker)) continue;
      adapter.dispose();
      windows.delete(host);
    }
    for (const host of root.querySelectorAll('[' + marker + ']')) {
      const picker = host.querySelector('[data-scriptoscope-scheme]');
      if (!windows.has(host)) {
        const adapter = decorate(host, load, pending, message => onFallback?.(host, message));
        if (!adapter) continue;
        windows.set(host, adapter);
      }
      windows.get(host).update(picker?.dataset.scriptoscopeScheme ?? defaultScheme);
    }
  }

  async function release() {
    await Promise.allSettled(pending);
    for (const result of await Promise.allSettled(cache.values())) {
      if (result.status === 'fulfilled') result.value.dispose();
    }
    cache.clear();
  }

  let pkg;
  try {
    const candidate = appearance(await load(defaultScheme), uiFont);
    if (getClassicyAppearancePackage(id)) throw new Error('Scriptoscope is already registered');
    registerClassicyAppearancePackage(candidate);
    pkg = getClassicyAppearancePackage(id);
    if (!pkg) throw new Error('Classicy rejected the appearance');
  } catch (error) {
    await release();
    throw error;
  }
  // Editor keystrokes, clock updates and our own canvas replacements should
  // not trigger a scan of every window.
  const relevant = `[${marker}], [data-scriptoscope-scheme], [data-classicy-control]`;
  function affectsWindows(record) {
    if (record.type === 'attributes') {
      return record.attributeName !== 'aria-label' || record.target.hasAttribute(marker);
    }
    return [...record.addedNodes, ...record.removedNodes].some(node =>
      node.nodeType === 1 && (node.matches(relevant) || node.querySelector(relevant)));
  }
  const observer = new MutationObserver(records => {
    if (records.some(affectsWindows)) sync();
  });
  observer.observe(root, {
    subtree: true, childList: true,
    attributeFilter: [marker, 'data-scriptoscope-scheme', 'aria-label', 'data-classicy-control'],
  });
  sync();
  return {
    id,
    async dispose() {
      observer.disconnect();
      for (const adapter of windows.values()) adapter.dispose();
      windows.clear();
      if (getClassicyAppearancePackage(id) === pkg) unregisterClassicyAppearancePackage(id);
      await release();
    },
  };
}
