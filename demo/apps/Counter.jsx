import React, { useState } from 'react';
import { ClassicyApp, ClassicyButton, ClassicyWindow, dispatch, registerApp, useActiveClassicyAppearancePackage } from '@classicy/classicy';

export const icon = 'data:image/svg+xml,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect x="2" y="3" width="28" height="26" rx="3" fill="#ddd" stroke="black"/><path stroke="#333" stroke-width="3" d="M8 16h16M16 8v16"/></svg>'
    );
// This app uses only Classicy window, button and appearance APIs.
registerApp({ id: 'Counter.app', description: 'A counter and an appearance switch.' });
function Controls() {
  const [count, setCount] = useState(0);
  const current = useActiveClassicyAppearancePackage();
  const next = current.id === 'platinum' ? 'scriptoscope' : 'platinum';
  return <section className="counter">
    <p>Desktop appearance: {current.name}</p>
    <ClassicyButton onClickFunc={() => setCount(n => n + 1)}>Count {count}</ClassicyButton>
    <ClassicyButton onClickFunc={() => dispatch({
      type: 'ClassicyDesktopChangeAppearancePackage', packageId: next,
    })}>Use {next === 'platinum' ? 'Platinum' : 'Scriptoscope'}</ClassicyButton>
    <p>Scroll to compare the desktop controls.</p>
    <p>Switch appearances and check the count stays the same.</p>
  </section>;
}

export function Counter() {
  return <ClassicyApp id="Counter.app" name="Counter" icon={icon} defaultWindow="counter">
      <ClassicyWindow title="Counter" id="counter" appId="Counter.app" icon={icon}
        initialPosition={[60, 392]} initialSize={[370, 186]} minimumSize={[320, 170]} scrollable>
        <Controls />
      </ClassicyWindow>
    </ClassicyApp>;
}
