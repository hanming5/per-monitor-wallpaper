import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import { ColorScheme } from './runtime/colorScheme.js';
import { ConfigSource } from './runtime/configSource.js';
import { DesktopBackgrounds } from './runtime/desktopBackgrounds.js';
import { OverviewBackgrounds } from './runtime/overviewBackgrounds.js';
import { Debouncer } from './runtime/debouncer.js';
import { seedLoginBackground } from './runtime/loginSeed.js';
import { clearTextureCache } from './runtime/texture.js';
import { TransientBackgrounds } from './runtime/transientBackgrounds.js';

/* eslint-disable @typescript-eslint/no-explicit-any */
export default class PerMonitorWallpaperExtension extends Extension {
  private config: ConfigSource | null = null;
  private scheme: ColorScheme | null = null;
  private desktop: DesktopBackgrounds | null = null;
  private overview: OverviewBackgrounds | null = null;
  private transient: TransientBackgrounds | null = null;
  private applyDebouncer: Debouncer | null = null;
  private layoutSig = 0;

  enable(): void {
    this.config = new ConfigSource();
    this.scheme = new ColorScheme();
    this.transient = new TransientBackgrounds();
    this.desktop = new DesktopBackgrounds(this.config, this.scheme, () => this.transient?.refresh());
    this.overview = new OverviewBackgrounds(this.config, this.scheme, (f, style) => this.desktop!.makeBackground(f, style));
    // Single shared debounce: the config-file watch, color-scheme changes and
    // monitors-changed coalesce into one deferred apply (150 ms).
    this.applyDebouncer = new Debouncer(() => this.desktop!.apply());

    this.config.watch(() => this.applyDebouncer!.schedule());
    this.scheme.watch(() => this.applyDebouncer!.schedule());
    seedLoginBackground(this.config);
    this.desktop.connectManagers();
    this.overview.connect();
    this.transient.enable();
    this.layoutSig = (Main.layoutManager as any).connect('monitors-changed', () => {
      this.desktop!.connectManagers();
      this.applyDebouncer!.schedule();
    });
    this.desktop.apply();
  }

  disable(): void {
    // Order matters: disconnect every signal + stop the watch/debounce BEFORE nulling the
    // modules below, so no debounced `this.desktop!.apply()` can fire after teardown.
    if (this.layoutSig) {
      (Main.layoutManager as any).disconnect(this.layoutSig);
      this.layoutSig = 0;
    }
    this.applyDebouncer?.cancel();
    this.config?.stop();
    this.scheme?.stop();
    this.desktop?.disconnect();
    this.overview?.disconnect();
    this.transient?.disable();
    // Re-seed with handlers off so the next enable()'s seed is a no-op (no login flicker).
    if (this.config) seedLoginBackground(this.config);
    this.config = null;
    this.scheme = null;
    this.desktop = null;
    this.overview = null;
    this.transient = null;
    this.applyDebouncer = null;
    clearTextureCache(); // release cached GPU textures
  }
}
