import { loadOwnedKaleidoscopeScheme } from '@khawkins98/scriptoscope';
import reference from '../.runtime/scheme.rsrc?url';

export const schemes = { reference: () => loadOwnedKaleidoscopeScheme(reference) };

// Files are shared by the desktop until teardown. Never use a filename as a URL.
let serial = 0;
export function addScheme(file) {
  if (serial >= 12) return null;
  const key = 'local-' + ++serial;
  schemes[key] = async () => loadOwnedKaleidoscopeScheme(await file.arrayBuffer());
  return key;
}
