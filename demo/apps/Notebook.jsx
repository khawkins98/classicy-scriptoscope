import React, { useLayoutEffect, useRef, useState } from 'react';
import { ClassicyApp, ClassicyWindow, registerApp, useActiveClassicyAppearancePackage } from '@classicy/classicy';
import { addScheme } from '../schemes.js';

const appId = 'Notebook.app';
export const icon = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><path fill="#fff5df" stroke="black" d="M4 1h24v30H4z"/><path stroke="#b48536" stroke-width="4" d="M8 2v28"/><path stroke="black" d="M13 8h12M13 13h12M13 18h8"/></svg>'
);
registerApp({ id: appId, description: 'Two notes with Kaleidoscope window frames.' });

function FramePicker({ children }) {
  const body = useRef(null);
  const [files, setFiles] = useState([]);
  const [scheme, setScheme] = useState('reference');
  const [error, setError] = useState('');
  const active = useActiveClassicyAppearancePackage();
  useLayoutEffect(() => {
    const node = body.current;
    function fallback(event) {
      setError(event.detail);
      setScheme('');
    }
    node.addEventListener('fallback', fallback);
    return () => node.removeEventListener('fallback', fallback);
  }, []);

  return <section ref={body} className="note" data-scriptoscope-scheme={scheme}>
    {children}
    <div className="frames"><label>Frame <select disabled={active.id !== 'scriptoscope'} value={scheme} onChange={event => {
      setError('');
      setScheme(event.target.value);
    }}>
      <option value="">Classicy Platinum</option>
      <option value="reference">Reference</option>
      <option value="crayon-os">Crayon OS</option>
      <option value="apple-lisa">Apple Lisa for K2.1</option>
      {files.map(({key, name}) => <option key={key} value={key}>{name}</option>)}
    </select></label>
    <label className="open-file">Open scheme…
      <input type="file" aria-label="Open scheme" accept=".rsrc,.sit" disabled={active.id !== 'scriptoscope'}
        onChange={event => {
          const [file] = event.target.files;
          if (!file) return;
          event.target.value = '';
          const key = addScheme(file);
          if (!key) return setError('Reload the demo to open more files.');
          setFiles(list => [...list, { key, name: file.name }]);
          setError('');
          setScheme(key);
        }} />
    </label></div>
    <div role="status">{error}</div>
  </section>;
}

export function Notebook() {
  const [zoomable, setZoomable] = useState(true);
  return <ClassicyApp id={appId} name="Notebook" icon={icon} defaultWindow="draft">
      {['Draft', 'Ideas'].map((title, index) =>
        <ClassicyWindow key={title} title={title} id={title.toLowerCase()} appId={appId}
          icon={icon} initialPosition={[44 + index * 270, 70 + index * 150]}
          initialSize={[400, 230]} idealSize={[540, 340]} minimumSize={[340, 210]} scrollable={false}>
          <FramePicker>
            <textarea aria-label={title} defaultValue="Type here, then switch windows. Your text stays in place." />
          </FramePicker>
        </ClassicyWindow>
      )}
      <ClassicyWindow title="Tools" id="tools" appId={appId} windowType="utility" utilityTitle
        zoomable={zoomable} initialPosition={[750, 95]} initialSize={[340, 196]}
        minimumSize={[340, 190]} idealSize={[380, 240]} scrollable={false}>
        <FramePicker>
          <label className="command"><input type="checkbox" checked={zoomable}
            onChange={event => setZoomable(event.target.checked)} /> Allow Zoom</label>
          <p>Try a local .rsrc or .sit file. It stays in your browser.</p>
        </FramePicker>
      </ClassicyWindow>
    </ClassicyApp>;
}
