import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { installIO } from "./intersection.js";

afterEach(cleanup);

// Figure gate (useNear): observed elements report intersecting at once, so gates open. Pending tests: see test/intersection.js.
installIO({ open: true });

// Reports a fixed non-zero size on observe(), so xyflow and useOverflow see a real box.
// Tests fire every live observer with `ResizeObserver.instances` to simulate a resize.
const RO_SIZE = { width: 160, height: 64 };
class SizedResizeObserver {
  static instances = new Set();
  constructor(callback) {
    this.callback = callback;
    this.targets = new Set();
  }
  entriesFor(el) {
    return [
      {
        target: el,
        contentRect: { ...RO_SIZE, x: 0, y: 0, top: 0, left: 0, right: RO_SIZE.width, bottom: RO_SIZE.height },
        borderBoxSize: [{ inlineSize: RO_SIZE.width, blockSize: RO_SIZE.height }],
        contentBoxSize: [{ inlineSize: RO_SIZE.width, blockSize: RO_SIZE.height }],
      },
    ];
  }
  observe(el) {
    this.targets.add(el);
    SizedResizeObserver.instances.add(this);
    this.callback(this.entriesFor(el), this);
  }
  unobserve(el) {
    this.targets.delete(el);
  }
  disconnect() {
    this.targets.clear();
    SizedResizeObserver.instances.delete(this);
  }
  trigger() {
    for (const el of this.targets) this.callback(this.entriesFor(el), this);
  }
}
globalThis.ResizeObserver = SizedResizeObserver;

// jsdom has no dialog methods; mirror the open attribute like a browser does.
if (typeof HTMLDialogElement !== "undefined") {
  HTMLDialogElement.prototype.showModal = vi.fn(function showModal() {
    // Real browsers throw when already open: mirror it so a double open fails.
    if (this.open) throw new DOMException("already open", "InvalidStateError");
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function close() {
    this.removeAttribute("open");
  });
}

// xyflow reads the viewport transform through DOMMatrixReadOnly (translate + uniform scale only).
if (typeof globalThis.DOMMatrixReadOnly === "undefined") {
  globalThis.DOMMatrixReadOnly = class DOMMatrixReadOnly {
    constructor(transform = "") {
      const t = /translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(transform);
      const s = /scale\(\s*(-?[\d.]+)\s*\)/.exec(transform);
      const zoom = s ? Number(s[1]) : 1;
      this.m11 = zoom;
      this.m22 = zoom;
      this.m41 = t ? Number(t[1]) : 0;
      this.m42 = t ? Number(t[2]) : 0;
      this.a = this.m11;
      this.d = this.m22;
      this.e = this.m41;
      this.f = this.m42;
    }
  };
}

// Controllable matchMedia: one shared entry per query, so a test can flip it and fire "change"
// the way a browser does (motion caches the reduced-motion preference and listens for that event).
const mediaEntries = new Map();
function mediaEntry(query) {
  if (!mediaEntries.has(query)) mediaEntries.set(query, { matches: false, listeners: new Set() });
  return mediaEntries.get(query);
}
window.matchMedia = (query) => {
  const entry = mediaEntry(query);
  return {
    get matches() {
      return entry.matches;
    },
    media: query,
    onchange: null,
    addEventListener(type, fn) {
      if (type === "change") entry.listeners.add(fn);
    },
    removeEventListener(type, fn) {
      if (type === "change") entry.listeners.delete(fn);
    },
    addListener(fn) {
      entry.listeners.add(fn);
    },
    removeListener(fn) {
      entry.listeners.delete(fn);
    },
    dispatchEvent: () => false,
  };
};
// setMedia("(prefers-reduced-motion)", true) flips the query and fires its change listeners.
globalThis.setMedia = (query, matches) => {
  const entry = mediaEntry(query);
  entry.matches = matches;
  for (const fn of [...entry.listeners]) fn({ matches, media: query });
};

Element.prototype.scrollIntoView ??= function scrollIntoView() {};
