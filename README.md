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
  `default`. When none is set, that monitor's current background is left unchanged:
  GNOME's own wallpaper on first paint, the previously painted image after a live change.
- A config without `light`/`dark` keys (`{ "default": …, "monitors": … }`) is still read,
  and applies to both styles. Once a `light` or `dark` key exists, top-level `default` and
  `monitors` are ignored: when adding a `dark` block to such a file, move the existing keys
  under `light`.

Use the **Mural** app to pick a wallpaper and fit-mode per monitor on a to-scale
arrangement. Mural 1.0.2 writes the flat shape; on a file with `light`/`dark` blocks it
adds a top-level `monitors`, which is ignored. Mural's light/dark release (after 1.0.2,
unreleased) writes this config.

Any tool can write this file automatically; you can also edit it by hand.
