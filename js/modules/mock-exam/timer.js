// Exam countdown. UI only: reads performance.now(), core never sees a clock. Pause keeps elapsed; elapsed never exceeds total.
/** createTimer(totalMs, { onTick(elapsedMs), onEnd() }) -> { start, pause, set(ms), elapsed(), running(), destroy }. */
export function createTimer(totalMs, { onTick, onEnd }) {
  let base = 0;
  let from = 0;
  let id = 0;
  const read = () => Math.min(totalMs, base + (id ? performance.now() - from : 0));
  function tick() {
    const e = read();
    onTick(e);
    if (e >= totalMs) {
      pause();
      base = totalMs;
      onEnd();
    }
  }
  function start() {
    if (id || read() >= totalMs) return;
    from = performance.now();
    id = setInterval(tick, 250);
    onTick(read());
  }
  function pause() {
    if (!id) return;
    base = read();
    clearInterval(id);
    id = 0;
  }
  return {
    start,
    pause,
    set(ms) {
      pause();
      base = Math.max(0, Math.min(totalMs, ms));
      onTick(base);
    },
    elapsed: read,
    running: () => id !== 0,
    destroy: pause,
  };
}
