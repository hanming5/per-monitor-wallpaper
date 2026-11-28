import Gio from 'gi://Gio';
import { resolveEntry, type ColorMode } from '../lib/config.js';
import type { ConfigSource } from './configSource.js';

// GNOME paints its own backgrounds from picture-uri, or picture-uri-dark under
// color-scheme 'prefer-dark' (ui/background.js), each on every monitor.
const KEYS: Array<[string, ColorMode]> = [['picture-uri', 'light'], ['picture-uri-dark', 'dark']];

/** Point each gsettings key at its mode's default wallpaper (same fallback as a monitor
 *  absent from the config) so the pre-enable login flash and GNOME's own backgrounds
 *  match. The get!==set guard keeps it a no-op when already in sync. The gsettings
 *  picture-uri is a path only, so the default's mode is irrelevant to the seed. */
export function seedLoginBackground(config: ConfigSource): void {
  const cfg = config.read();
  if (!cfg) return;
  let settings: Gio.Settings | null = null;
  for (const [key, mode] of KEYS) {
    const def = resolveEntry(cfg, mode, null);
    if (!def) continue;
    const gfile = Gio.File.new_for_path(def.file);
    if (!gfile.query_exists(null)) continue;
    const uri = gfile.get_uri();
    settings ??= new Gio.Settings({ schema_id: 'org.gnome.desktop.background' });
    if (settings.get_string(key) !== uri) settings.set_string(key, uri);
  }
}
