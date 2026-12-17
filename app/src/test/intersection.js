// Controllable IntersectionObserver for the figure gate (useNear.js). setup.js: open, so gates open on observe.
// Pending state: installIO({ open: false }), then enter(el) / leave(el). Callbacks run synchronously.

const observers = new Set();
let openOnObserve = true;

function report(io, el, isIntersecting) {
  io.callback([{ target: el, isIntersecting, intersectionRatio: isIntersecting ? 1 : 0 }], io);
}

export class ControlledIntersectionObserver {
  constructor(callback, options = {}) {
    this.callback = callback;
    this.options = options;
    this.targets = new Set();
    observers.add(this);
  }
  observe(el) {
    this.targets.add(el);
    report(this, el, openOnObserve);
  }
  unobserve(el) {
    this.targets.delete(el);
  }
  disconnect() {
    this.targets.clear();
    observers.delete(this);
  }
  takeRecords() {
    return [];
  }
}

/** Installs the controllable observer. open: whether an element reports intersecting as soon as it is observed. */
export function installIO({ open = true } = {}) {
  openOnObserve = open;
  globalThis.IntersectionObserver = ControlledIntersectionObserver;
  return ControlledIntersectionObserver;
}

/** Fires every live observer that watches el with the given intersection. */
export function setIntersecting(el, isIntersecting) {
  for (const io of [...observers]) {
    if (io.targets.has(el)) report(io, el, isIntersecting);
  }
}

/** el scrolls into the observer's margin: its gate opens. */
export const enter = (el) => setIntersecting(el, true);

/** el is far from the viewport: a gate that has not opened stays shut. */
export const leave = (el) => setIntersecting(el, false);

/** Number of live observers that watch el (0 once the gate has opened and the hook disconnected). */
export function watching(el) {
  return [...observers].filter((io) => io.targets.has(el)).length;
}
