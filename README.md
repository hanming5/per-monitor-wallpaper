# per-monitor-wallpaper@ekthor

A minimal GNOME Shell extension that paints each monitor its own wallpaper, read from
`~/.config/per-monitor-wallpaper/config.json`. It works where GNOME's `spanned` wallpaper
cannot tile (mixed-resolution / rotated monitors), and it is writer-agnostic — any tool, or
you by hand, can write the config.

## Install

```bash
./install.sh            # build dist/ then symlink it into the extensions dir + enable
./install.sh --copy     # copy instead of symlink
./install.sh --uninstall
```

On Wayland a newly-installed extension requires one logout/login before it loads; after
that, changes are live.

## Config

`~/.config/per-monitor-wallpaper/config.json`:

```json
{
  "light": {
    "default": "/path/to/day.jpg",
    "monitors": {
      "DP-1":   { "file": "/path/to/left.jpg",  "mode": "zoom" },
      "HDMI-1": { "file": "/path/to/right.jpg", "mode": "fit"  }
    }
  },
  "dark": {
    "default": "/path/to/night.jpg",
    "monitors": {
      "DP-1":   { "file": "/path/to/left-dark.jpg" }
    }
  }
}
```

- `light` is painted under the light style, `dark` under the dark style
  (`org.gnome.desktop.interface color-scheme` = `prefer-dark`). Switching style repaints
  every monitor.
- Each block has the same keys: `default` (a path, or `{ "file", "mode" }`) and `monitors`.
- Keys under `monitors` are mutter connector names (e.g. `DP-1`, `HDMI-1`, `eDP-1`).
- `mode` controls scaling: `zoom` (cover/crop, default), `fill` (stretch), `fit` (letterbox), `center` (native resolution, centered).
- Each monitor takes the first that is set: the active block's `monitors` entry, the
  active block's `default`, the other block's `monitors` entry, the other block's
  `default`. When none is set, GNOME's own wallpaper stays on that monitor.
- A config without `light`/`dark` keys (`{ "default": …, "monitors": … }`) is still read,
  and applies to both styles.

Use the **Mural** app to pick a wallpaper and fit-mode per monitor on a to-scale arrangement; it writes this config.

Any tool can write this file automatically; you can also edit it by hand.
