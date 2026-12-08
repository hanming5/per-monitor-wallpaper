import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as WorkspaceAnimation from 'resource:///org/gnome/shell/ui/workspaceAnimation.js';
import * as UnlockDialog from 'resource:///org/gnome/shell/ui/unlockDialog.js';
import { wrapAfter, type Restore } from '../lib/patch.js';

// Shell-private members not in @girs public types.
/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

interface Tracked {
  changedId: number;
  actor: Any;
  destroyId: number;
}

/**
 * Background managers GNOME builds besides the desktop's and the overview's, all reading
 * gsettings `picture-uri(-dark)` (one image on every monitor):
 * - the workspace-switch animation (ui/workspaceAnimation.js `WorkspaceBackground`), one per
 *   monitor and workspace, built at each switch and destroyed when it ends;
 * - the lock screen (ui/unlockDialog.js `UnlockDialog`), one blurred manager per monitor.
 * Each is given the desktop manager's current background for its monitor when it is built,
 * when it swaps its actor (`changed`, e.g. a color-scheme change), and after every desktop
 * repaint (`refresh`). No config read or decode happens here.
 */
export class TransientBackgrounds {
  private restores: Restore[] = [];
  private tracked = new Map<Any, Tracked>();

  enable(): void {
    this.hook((WorkspaceAnimation as Any).WorkspaceBackground?.prototype, 'WorkspaceBackground',
      (self) => self._bgManager);
    this.hook(UnlockDialog.UnlockDialog?.prototype, 'UnlockDialog',
      (self) => self._bgManagers?.at(-1));
    // The shell builds the lock screen before entering the unlock-dialog session mode, so an
    // enable() during that mode change finds it already built.
    for (const mgr of (Main as Any).screenShield?._dialog?._bgManagers ?? []) this.track(mgr);
    // An enable() during a workspace switch finds that switch's backgrounds already built.
    for (const monitor of (Main.wm as Any)._workspaceAnimation?._switchData?.monitors ?? []) {
      for (const group of monitor._workspaceGroups ?? []) {
        const mgr = group._background?._bgManager;
        if (mgr) this.track(mgr);
      }
    }
  }

  disable(): void {
    for (const restore of this.restores) restore();
    this.restores = [];
    for (const mgr of [...this.tracked.keys()]) this.untrack(mgr);
  }

  /** Re-mirror every tracked manager; called after the desktop backgrounds are repainted. */
  refresh(): void {
    for (const mgr of this.tracked.keys()) this.mirror(mgr);
  }

  private hook(proto: Any, what: string, managerOf: (self: Any) => Any): void {
    const restore = proto
      ? wrapAfter(proto, '_createBackground', (self) => {
          const mgr = managerOf(self);
          if (mgr) this.track(mgr);
        }, (e) => log(`per-monitor-wallpaper: ${what} background: ${e}`))
      : null;
    if (restore) this.restores.push(restore);
    else log(`per-monitor-wallpaper: ${what}._createBackground not found, its backgrounds stay GNOME's`);
  }

  private track(mgr: Any): void {
    if (this.tracked.has(mgr) || !mgr.backgroundActor) return;
    const t: Tracked = { changedId: 0, actor: null, destroyId: 0 };
    t.changedId = mgr.connect('changed', () => {
      this.watchActor(mgr, t);
      this.mirror(mgr);
    });
    this.tracked.set(mgr, t);
    this.watchActor(mgr, t);
    this.mirror(mgr);
  }

  /** Untrack when the manager's current actor is destroyed: the manager or its container is
   *  gone (GNOME's lock screen destroys its container without destroying the managers). */
  private watchActor(mgr: Any, t: Tracked): void {
    if (t.actor) t.actor.disconnect(t.destroyId);
    t.actor = mgr.backgroundActor;
    t.destroyId = t.actor.connect('destroy', () => {
      t.actor = null;
      this.untrack(mgr);
    });
  }

  private untrack(mgr: Any): void {
    const t = this.tracked.get(mgr);
    if (!t) return;
    this.tracked.delete(mgr);
    try {
      mgr.disconnect(t.changedId);
    } catch {
      /* manager already destroyed */
    }
    if (t.actor) t.actor.disconnect(t.destroyId);
  }

  private mirror(mgr: Any): void {
    const desktop = (Main.layoutManager as Any)._bgManagers.find((m: Any) => m._monitorIndex === mgr._monitorIndex);
    const background = desktop?.backgroundActor?.content?.background;
    const content = mgr.backgroundActor?.content;
    if (background && content && content.background !== background) content.background = background;
  }
}
