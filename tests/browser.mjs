import { preview } from 'vite';
import { join } from 'node:path';
import { archives } from './schemes.js';
import assert from 'node:assert/strict';
import { chromium, firefox } from 'playwright';
import { expect as baseExpect } from '@playwright/test';

const expect = baseExpect.configure({ timeout: 15000 });
const themes = process.env.LOCAL_THEMES;
const server = await preview({ appType: 'mpa', preview: { host: '127.0.0.1', port: 0 } });
const url = server.resolvedUrls.local[0];

try {
  for (const engine of [chromium, firefox]) await check(engine);
} finally {
  await server.close();
}

async function check(engine) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1250, height: 850 } });
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', r => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
    });
    page.on('request', request => {
      if (/^https?:/.test(request.url()) && (!request.url().startsWith(url) || request.method() !== 'GET')) {
        errors.push(request.method() + ' ' + request.url().slice(0, 160));
      }
    });
    await page.goto(url, { timeout: 60000, waitUntil: 'domcontentloaded' });
    const note = title => page.getByRole('application', { name: title, exact: true });
    const desktop = page.locator('.classicyDesktop');
    await expect(desktop).toHaveAttribute('data-classicy-appearance', 'scriptoscope');
    await expect(note('Draft')).toHaveAttribute('data-scriptoscope-frame', 'reference');
    const h = note('Ideas');
    const other = note('Draft');
    const control = role => h.locator(`[data-classicy-control="${role}"] [role=button]`);
    await expect(h).toHaveAttribute('data-scriptoscope-frame', 'reference');
    const initial = await h.boundingBox();
    await control('zoom').click();
    await expect.poll(async () => (await h.boundingBox()).width).not.toBe(initial.width);
    await page.locator('#Counter').focus();
    for (let i = 0; i < 40 && !await other.locator(':focus').count(); i++) await page.keyboard.press('Tab');
    await expect(other.locator(':focus')).toHaveCount(1);
    await expect.poll(() => other.evaluate(host => {
      const r = document.activeElement.getBoundingClientRect();
      return host.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    })).toBe(true);
    await h.locator('textarea').focus();
    await control('zoom').click();
    await expect.poll(() => h.boundingBox()).toEqual(initial);
    await control('collapse').click();
    await expect.poll(async () => (await h.boundingBox()).height).toBe(36);
    await page.locator('#Counter').click();
    const counter = note('Counter');
    await expect(counter).toHaveAttribute('data-scriptoscope-frame', 'reference');
    await counter.getByText('Count 0').click();
    const palette = () => page.evaluate(() =>
      ['.classicyDesktopMenuBar', '.counter button', '.classicyScrollBarVertical'].map(selector =>
        getComputedStyle(document.querySelector(selector)).getPropertyValue('--color-system-02')));
    const tinted = await palette();
    await counter.getByText('Use Platinum').click();
    await expect(desktop).toHaveAttribute('data-classicy-appearance', 'platinum');
    await expect(counter.locator('.scheme-frame')).toHaveCount(0);
    const platinum = await palette();
    assert(tinted.every((color, i) => color && platinum[i] && color !== platinum[i]));
    await counter.getByText('Use Scriptoscope').click();
    await expect(counter).toHaveAttribute('data-scriptoscope-frame', 'reference');
    await expect(counter.getByText('Count 1')).toBeVisible();
    assert.deepEqual(await palette(), tinted);
    console.log(engine.name(), 'package switch, desktop palette and Counter state');
    await page.locator('#Notebook').click();
    await expect(h).toHaveAttribute('data-scriptoscope-frame', 'reference');
    await expect.poll(async () => (await h.boundingBox()).height).toBe(36);
    await expect(h.locator('textarea')).toBeHidden();
    await control('collapse').press('Enter');
    await expect.poll(() => h.boundingBox()).toEqual(initial);
    console.log(engine.name(), 'keyboard stacking and shaded package switch');
    const tools = note('Tools');
    const picker = tools.locator('select');
    const allow = tools.getByRole('checkbox', { name: 'Allow Zoom' });
    const status = tools.locator('[role=status]');
    const utility = tools.locator('.scheme-frame > *');
    const zoom = tools.getByRole('button', { name: 'Zoom' });
    const collapse = tools.locator('[data-classicy-control=collapse] [role=button]');
    await expect(tools).toHaveAttribute('data-scriptoscope-frame', 'reference');
    const bundled = ['crayon-os', 'apple-lisa'];
    for (const id of [...bundled, 'reference']) {
      await picker.selectOption(id);
      await expect(tools).toHaveAttribute('data-scriptoscope-frame', id);
      await expect(utility).toBeVisible();
    }
    const open = (host, file) => host.locator('input[type=file]').setInputFiles(file);
    const archive = key => join(themes, key, archives[key][1]);
    if (themes) {
      await open(tools, archive('platinum-8'));
      await expect(status).toContainText('lacks a zoom button');
      await expect(utility).toHaveCount(0);
      await expect(picker).toHaveValue('');
    }
    const beforeZoom = await tools.boundingBox();
    await zoom.click();
    await expect.poll(async () => (await tools.boundingBox()).width).not.toBe(beforeZoom.width);
    await zoom.click();
    await expect.poll(() => tools.boundingBox()).toEqual(beforeZoom);
    if (themes) {
      await allow.uncheck();
      await picker.selectOption({label: 'scheme.sit'});
      await expect(utility.locator('canvas')).toHaveCount(2);
    }
    const decoratedSize = await tools.boundingBox();
    await collapse.click();
    await expect(allow).toBeHidden();
    await expect.poll(async () => (await utility.boundingBox())?.height).toBe(themes ? 17 : 36);
    await collapse.press('Enter');
    await expect(allow).toBeVisible();
    await expect.poll(() => utility.boundingBox()).toEqual(decoratedSize);
    if (themes) await picker.selectOption('reference');
    else await allow.uncheck();
    await expect(status).toContainText('no zoom command');
    await expect(utility).toHaveCount(0);
    await allow.check();
    await picker.selectOption('reference');
    await expect(tools).toHaveAttribute('data-scriptoscope-frame', 'reference');
    const holdRead = () => page.evaluate(() => {
      delete window.releaseRead;
      delete window.readComplete;
      const read = File.prototype.arrayBuffer;
      File.prototype.arrayBuffer = async function () {
        File.prototype.arrayBuffer = read;
        await new Promise(resolve => { window.releaseRead = resolve; });
        try {
          return await read.call(this);
        } finally {
          window.readComplete = true;
        }
      };
    });
    await holdRead();
    await open(tools, '.schemes/scheme.rsrc');
    await page.waitForFunction(() => !!window.releaseRead);
    await allow.uncheck();
    await expect(zoom).toHaveCount(0);
    await expect(utility).toHaveCount(0);
    await page.evaluate(() => window.releaseRead());
    await expect(status).toContainText('no zoom command');
    await allow.check();
    await picker.selectOption('reference');
    await expect(tools).toHaveAttribute('data-scriptoscope-frame', 'reference');
    // This utility frame is narrower when shaded.
    await open(tools, '.schemes/tests/animals/scheme.sit');
    await shadeAndRestore(tools, allow);
    await tools.getByRole('button', { name: 'Close' }).click();
    await expect(tools).toHaveCount(0);
    console.log(engine.name(), 'utility, zoom, command fallback, shade, keyboard restore and close');
    const text = h.locator('textarea');
    const select = h.locator('select');
    const frame = h.locator('.scheme-frame > *');
    // Read the current frame in one browser turn. Repaints replace its node.
    const size = () => h.evaluate(host => {
      const frame = host.querySelector('.scheme-frame > *');
      return { width: frame.offsetWidth, height: frame.offsetHeight };
    });
    await expect(h).toHaveAttribute('data-scriptoscope-frame', 'reference');
    await other.locator('textarea').click();
    await expect(frame).toHaveAttribute('data-scriptoscope-current-state', 'inactive');
    await text.click();
    await expect(frame).toHaveAttribute('data-scriptoscope-current-state', 'active');
    await open(h, { name: 'invalid.rsrc', mimeType: 'application/octet-stream', buffer: Buffer.from('invalid') });
    await expect(h.locator('[role=status]')).toContainText('Using Classicy Platinum');
    await expect(frame).toHaveCount(0);
    // Hold a real File read while a newer selection takes effect.
    await holdRead();
    await open(h, '.schemes/scheme.rsrc');
    await page.waitForFunction(() => !!window.releaseRead);
    const delayedKey = await select.inputValue();
    await select.selectOption('reference');
    await expect(h).toHaveAttribute('data-scriptoscope-frame', 'reference');
    await page.evaluate(() => window.releaseRead());
    await page.waitForFunction(() => window.readComplete);
    // A second window requests the same cached theme to wait for decoding.
    await other.locator('.note').evaluate((node, key) => { node.dataset.scriptoscopeScheme = key; }, delayedKey);
    await expect(other).toHaveAttribute('data-scriptoscope-frame', delayedKey);
    await expect(h).toHaveAttribute('data-scriptoscope-frame', 'reference');
    await other.locator('.note').evaluate(node => { node.dataset.scriptoscopeScheme = 'reference'; });
    await select.selectOption(delayedKey);
    await expect(h).toHaveAttribute('data-scriptoscope-frame', /local-/);
    const keys = ['', 'reference', await select.inputValue(), ...bundled];
    if (themes) {
      for (const id of ['1984', 'platinum-8']) {
        await open(h, archive(id));
        const key = await select.inputValue();
        await expect(h).toHaveAttribute('data-scriptoscope-frame', key);
        keys.push(key);
      }
    }
    await text.click();
    await text.fill('A live document');
    const editor = await text.elementHandle();
    await text.evaluate(e => e.setSelectionRange(2, 6, 'backward'));
    for (const scheme of keys) {
      // Switch without moving keyboard focus to the picker.
      await select.evaluate((el, value) => {
        el.value = value;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, scheme);
      if (!scheme) await expect(frame).toHaveCount(0);
      else await expect(h).toHaveAttribute('data-scriptoscope-frame', scheme);
      assert.deepEqual(await editor.evaluate(e => [e === document.activeElement, e.value,
        e.selectionStart, e.selectionEnd, e.selectionDirection]), [true, 'A live document', 2, 6, 'backward']);
      if (!scheme) continue;
      await expect(frame.locator('canvas')).toHaveCount(themes && scheme === keys.at(-1) ? 2 : 1);
      const content = h.locator('.classicyWindowContents');
      assert.deepEqual(await content.boundingBox(), await frame.locator('.scriptoscope-content').boundingBox());
      if (themes && scheme === keys.at(-1)) {
        assert.deepEqual(await h.locator('.classicyWindowResizer').boundingBox(),
          await frame.locator('[part~=growbox]').boundingBox());
      }
      const shot = await text.screenshot();
      await text.evaluate(e => e.style.opacity = '0');
      const hidden = await text.screenshot();
      await text.evaluate(e => e.style.opacity = '');
      assert(!shot.equals(hidden), 'editor covered by artwork');
      await text.focus();
      await text.evaluate(e => e.setSelectionRange(2, 6, 'backward'));
      console.log(engine.name(), scheme, 'live switch');
    }
    await expect(other).toHaveAttribute('data-scriptoscope-frame', 'reference');
    for (const scheme of keys.slice(1)) {
      await select.selectOption(scheme);
      await expect(h).toHaveAttribute('data-scriptoscope-frame', scheme);
      const before = await h.boundingBox();
      const grip = h.locator('.classicyWindowResizer');
      await grip.hover();
      await page.mouse.down();
      await page.mouse.move(before.x + before.width + 40, before.y + before.height + 30, { steps: 8 });
      await page.mouse.up();
      await expect.poll(async () => (await size()).width).toBeGreaterThan(before.width);
      const resized = await h.boundingBox();
      await control('zoom').click();
      await expect.poll(async () => (await size()).width).not.toBe(resized.width);
      await control('zoom').click();
      await expect.poll(() => frame.boundingBox()).toEqual(resized);
      await control('collapse').click();
      await expect(text).toBeHidden();
      await expect.poll(async () => (await size()).height).toBeLessThan(resized.height);
      await expect.poll(size).toEqual({ width: resized.width, height: (await h.boundingBox()).height });
      await control('collapse').press('Enter');
      await expect(text).toBeVisible();
      await expect.poll(() => frame.boundingBox()).toEqual(resized);
      await expect(text).toHaveValue('A live document');
      assert(await editor.evaluate(e => e.isConnected));
      console.log(engine.name(), scheme, 'resize, zoom, shade, keyboard restore');
    }
    // The 1138 document frame is one pixel narrower when shaded.
    const more = ['.schemes/tests/1138/scheme.rsrc'];
    if (themes) more.push(...['apple-platinum-2', 'slimes', 'windows-95'].map(archive));
    for (const file of more) {
      await open(h, file);
      await shadeAndRestore(h, text);
      await expect(text).toHaveValue('A live document');
      console.log(engine.name(), file, 'shade and restore');
    }
    if (themes) {
      await open(h, archive('beos-r503'));
      await expect(h.locator('[role=status]')).toContainText('lacks a collapse button');
      await expect(frame).toHaveCount(0);
      await expect(control('collapse')).toBeVisible();
      console.log(engine.name(), 'missing Collapse fallback');
    }
    await control('close').click();
    await expect(h).toHaveCount(0);
    await expect(other).toBeVisible();
    await page.locator('#Notebook').click();
    await expect(tools).toHaveAttribute('data-scriptoscope-frame', 'reference');
    await expect(h).toHaveAttribute('data-scriptoscope-frame', 'reference');
    await expect(other).toHaveCount(1);
    // Override the app minimum to reproduce overlapping Reference targets.
    await other.evaluate(el => {
      el.style.setProperty('min-width', '0', 'important');
      el.style.setProperty('width', '81px', 'important');
    });
    await expect(other.locator('[role=status]')).toContainText('Unsupported window layout');
    await expect(other.locator('.scheme-frame > *')).toHaveCount(0);
    // First attach to a window already shaded under saved Platinum.
    await page.locator('#Counter').click();
    await counter.getByText('Use Platinum').click();
    await expect(desktop).toHaveAttribute('data-classicy-appearance', 'platinum');
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
    await expect(desktop).toHaveAttribute('data-classicy-appearance', 'platinum');
    await control('collapse').press('Enter');
    await expect(text).toBeHidden();
    await page.locator('#Counter').click();
    await counter.getByText('Use Scriptoscope').click();
    await expect(h).toHaveAttribute('data-scriptoscope-frame', 'reference');
    await expect.poll(async () => (await h.boundingBox()).height).toBe(36);
    await control('collapse').press('Enter');
    await expect(text).toBeVisible();
    assert.deepEqual(errors, []);
    console.log(engine.name(), 'file failure, close, narrow fallback');
  } finally {
    await browser.close();
  }
}

// The frame must stay in place and match the window through both changes.
async function shadeAndRestore(host, content) {
  const key = await host.locator('select').inputValue();
  assert(key);
  await expect(host).toHaveAttribute('data-scriptoscope-frame', key);
  const frame = host.locator('.scheme-frame > *');
  const collapse = host.locator('[data-classicy-control=collapse] [role=button]');
  const matches = state => expect.poll(() => host.evaluate(node => {
    const art = node.querySelector('.scheme-frame > *');
    return [node.dataset.scriptoscopeFrame, art?.offsetWidth - node.offsetWidth,
      art?.offsetHeight - node.offsetHeight, art?.dataset.scriptoscopeCurrentState];
  })).toEqual([key, 0, 0, state]);
  const before = await host.boundingBox();
  const state = await frame.getAttribute('data-scriptoscope-current-state');
  await collapse.click();
  await expect(content).toBeHidden();
  await expect.poll(async () => (await host.boundingBox()).height).toBeLessThan(before.height);
  await matches(state);
  await collapse.press('Enter');
  await expect(content).toBeVisible();
  await expect.poll(() => host.boundingBox()).toEqual(before);
  await matches(state);
}
