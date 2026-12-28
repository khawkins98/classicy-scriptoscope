import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Classicy, dispatch } from '@classicy/classicy';
import { registerScriptoscopeAppearance } from '@scriptoscope/classicy';
import { Notebook, icon as notebook } from './apps/Notebook.jsx';
import { Counter, icon as counter } from './apps/Counter.jsx';
import { schemes } from './schemes.js';
import './style.css';

const container = document.getElementById('root');
const appearance = await registerScriptoscopeAppearance({
  root: container, schemes, defaultScheme: 'reference',
  onFallback(host, message) {
    host.querySelector('.note')?.dispatchEvent(new CustomEvent('fallback', { detail: message }));
  },
}).catch(error => {
  container.querySelector('p').textContent = 'Could not load Reference. Please reload the demo.';
  throw error;
});
const defaultState = { System: { Manager: { Appearance: { packageId: appearance.id } } } };
const root = createRoot(container);
function Desktop() {
  useEffect(() => { openApp('Notebook', notebook); }, []);
  return <Classicy startupScreen={false} defaultMuted defaultState={defaultState}>
    <Notebook />
    <Counter />
  </Classicy>;
}
root.render(<Desktop />);

// A keyboard user can tab into a window obscured by another app.
// Ask Classicy to raise it using the same IDs as our demo windows.
container.addEventListener('focusin', event => {
  const host = event.target.closest('.classicyWindow.inactive');
  if (!host || !event.target.matches(':focus-visible')) return;
  const [app, id] = host.id.split('_');
  if (app === 'Notebook.app' || app === 'Counter.app') {
    dispatch({ type: 'ClassicyWindowFocus', app: { id: app }, window: { id } });
  }
});

function openApp(name, icon) {
  dispatch({ type: 'ClassicyAppOpen', app: { id: name + '.app', name, icon } });
}

for (const [name, icon] of Object.entries({ Notebook: notebook, Counter: counter })) {
  const button = document.getElementById(name);
  button.onclick = () => {
    openApp(name, icon);
    // AppOpen alone leaves individually closed windows closed.
    if (name === 'Notebook' && container.querySelector('[id^="Notebook.app_"]')) {
      for (const id of ['draft', 'ideas', 'tools']) {
        if (!document.getElementById('Notebook.app_' + id)) {
          dispatch({ type: 'ClassicyWindowOpen', app: { id: 'Notebook.app' }, window: { id } });
        }
      }
    }
  };
  button.disabled = false;
}
window.addEventListener('pagehide', async event => {
  if (event.persisted) return;
  root.unmount();
  await appearance.dispose();
});
