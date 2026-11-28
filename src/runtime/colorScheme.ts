import Gio from 'gi://Gio';
import { modeFromColorScheme, type ColorMode } from '../lib/config.js';

/** The active light/dark mode, from `org.gnome.desktop.interface color-scheme`. */
export class ColorScheme {
  private readonly settings = new Gio.Settings({ schema_id: 'org.gnome.desktop.interface' });
  private sig = 0;

  mode(): ColorMode {
    return modeFromColorScheme(this.settings.get_string('color-scheme'));
  }

  watch(onChange: () => void): void {
    this.sig = this.settings.connect('changed::color-scheme', () => onChange());
    // GSettings emits `changed` for a key only after it has been read once.
    this.mode();
  }

  stop(): void {
    if (this.sig) {
      this.settings.disconnect(this.sig);
      this.sig = 0;
    }
  }
}
