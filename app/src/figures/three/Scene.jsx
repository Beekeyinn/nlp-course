import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Fallback } from "../canvas/Frame.jsx";
import { SwapBoundary } from "../canvas/Swap.jsx";
import { useForcedColors } from "../canvas/tokens.js";
import "../canvas/canvas.css";

// three and @react-three/fiber load only when a Scene renders (lazy inner module), so importers keep them out of their own chunk.
const SceneCanvas = lazy(() => import("./SceneCanvas.jsx"));

export const STEP = 15; // degrees per key press or button
const DEG_PER_PX = 0.5;

/** View = { yaw, pitch } in whole degrees. yaw wraps to -180..180, pitch clamps to -90..90. */
export const clampView = ({ yaw, pitch }) => {
  const y = ((((Math.round(yaw) + 180) % 360) + 360) % 360) - 180;
  return { yaw: y === -180 ? 180 : y, pitch: Math.max(-90, Math.min(90, Math.round(pitch))) };
};

let probed;
/** WebGL2 available at all (three needs 2, no WebGL1 path). Probed once; the probe context is released at once. */
export function webglOk() {
  if (probed === undefined) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      probed = Boolean(gl);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      probed = false;
    }
  }
  return probed;
}

/**
 * Flat 3D on demand: no idle loop, no inertia. Fallback if WebGL missing, forced colours, or failure.
 * onFail("lost"|"unsupported") per later failure; first probe is the caller's (webglOk).
 */
export default function Scene({ label, scene, colours, view, onView, camera = "persp", fallback, onFail }) {
  const [bad, setBad] = useState(() => (webglOk() ? null : "unsupported"));
  const forced = useForcedColors();
  const drag = useRef(null);
  const failRef = useRef(onFail);
  useEffect(() => {
    failRef.current = onFail;
  });
  // Stable: the canvas listener and the boundary never re-attach.
  const fail = useCallback((why) => {
    setBad(why);
    failRef.current?.(why);
  }, []);
  const lost = useCallback(() => fail("lost"), [fail]);
  const broke = useCallback(() => fail("unsupported"), [fail]);

  // Swapped to plain: no canvas, so no pointer can still be dragging it.
  useEffect(() => {
    if (bad || forced) drag.current = null;
  }, [bad, forced]);

  if (bad || forced) return <Fallback label={label}>{fallback}</Fallback>;

  // Only the primary pointer drags, and only the one that started it: a second finger (pinch) never turns the view.
  const handlers = {
    onPointerDown(e) {
      if (e.button !== 0 || e.isPrimary === false || drag.current) return;
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // pointer already gone: the drag still runs while the pointer moves over the view
      }
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, ...view };
    },
    onPointerMove(e) {
      const d = drag.current;
      if (!d || e.pointerId !== d.id) return;
      onView(clampView({ yaw: d.yaw + (e.clientX - d.x) * DEG_PER_PX, pitch: d.pitch + (e.clientY - d.y) * DEG_PER_PX }));
    },
    onPointerUp(e) {
      if (drag.current?.id === e.pointerId) drag.current = null;
    },
    onPointerCancel(e) {
      if (drag.current?.id === e.pointerId) drag.current = null;
    },
    // Capture taken away (element removed, another capture): the drag is over, no pointerup will come.
    onLostPointerCapture(e) {
      if (drag.current?.id === e.pointerId) drag.current = null;
    },
  };

  return (
    <Suspense fallback={<p role="status" className="gfx-loading">Loading figure…</p>}>
      {/* The canvas is a picture only: the DOM twin carries the meaning. */}
      <div className="gfx-view" aria-hidden="true" {...handlers}>
        <SwapBoundary onError={broke}>
          <SceneCanvas scene={scene} colours={colours} view={view} camera={camera} onLost={lost} />
        </SwapBoundary>
      </div>
    </Suspense>
  );
}
