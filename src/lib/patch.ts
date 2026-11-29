/** Undoes a `wrapAfter`. */
export type Restore = () => void;

/**
 * Replace `target[name]` with a wrapper that calls the original, then `after(self, args)`.
 * The original's return value and exceptions pass through unchanged; an exception from
 * `after` goes to `onError`. Returns null (nothing patched) when `target[name]` is not a
 * function.
 *
 * The returned `Restore` puts the original back, as an own or inherited property as it was.
 * When something else replaced the wrapper in the meantime, that replacement is kept and the
 * wrapper (still in its chain) becomes a pass-through.
 */
export function wrapAfter(
  target: object,
  name: string,
  after: (self: unknown, args: unknown[]) => void,
  onError: (e: unknown) => void,
): Restore | null {
  const rec = target as Record<string, unknown>;
  const original = rec[name];
  if (typeof original !== 'function') return null;
  const own = Object.prototype.hasOwnProperty.call(target, name);
  let active = true;
  const wrapper = function (this: unknown, ...args: unknown[]): unknown {
    const result = original.apply(this, args);
    if (active) {
      try {
        after(this, args);
      } catch (e) {
        onError(e);
      }
    }
    return result;
  };
  rec[name] = wrapper;
  return () => {
    active = false;
    if (rec[name] !== wrapper) return;
    if (own) rec[name] = original;
    else delete rec[name];
  };
}
