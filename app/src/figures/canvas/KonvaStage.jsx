import { Component, useEffect, useState } from "react";
import Konva from "konva/lib/Core.js";
import { Circle, Layer, Line, Rect, Stage, Text } from "react-konva/lib/ReactKonvaCore";
import "konva/lib/shapes/Circle.js";
import "konva/lib/shapes/Line.js";
import "konva/lib/shapes/Rect.js";
import "konva/lib/shapes/Text.js";

// Only importer of konva. Core build plus 4 shapes: the full package pulls every shape and filter. Text size is screen px (divided by scale).
// ponytail: four shape kinds, no hit graph, no drag, no Tween. The twin carries the semantics.

// Contract: Konva2D's parent validate() checks colour tokens, shape types and numbers before this renders, so Shape trusts them.
// A throw here would not reach the DOM tree's boundaries (react-konva is its own root): Guard below bridges real runtime failures.
function Shape({ s, colours, k }) {
  const c = colours[s.colour];
  switch (s.type) {
    case "line":
      return <Line points={s.points} stroke={c} strokeWidth={s.width ?? 2} dash={s.dash} lineJoin="round" lineCap="round" />;
    case "circle":
      return <Circle x={s.x} y={s.y} radius={s.r} {...(s.fill ? { fill: c } : { stroke: c, strokeWidth: s.width ?? 2 })} />;
    case "rect":
      return <Rect x={s.x} y={s.y} width={s.w} height={s.h} {...(s.fill ? { fill: c } : { stroke: c, strokeWidth: s.width ?? 1 })} />;
    default:
      return <Text x={s.x} y={s.y} text={s.text} fill={c} fontSize={(s.size ?? 12) / k} fontFamily={colours["--font-mono"] || "monospace"} align={s.align} width={s.width} />;
  }
}

// Error boundary inside the Konva root (a throw in Layer or Shape, e.g. no 2D context): hands it to the DOM-root parent, which rethrows.
class Guard extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    this.props.onError(error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// Device pixel ratio changes on window drag between screens and on browser zoom; the matchMedia query is re-armed at each new value.
function useDpr() {
  const [dpr, setDpr] = useState(() => window.devicePixelRatio || 1);
  useEffect(() => {
    const mq = window.matchMedia?.(`(resolution: ${dpr}dppx)`);
    if (!mq) return undefined;
    const on = () => setDpr(window.devicePixelRatio || 1);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [dpr]);
  return dpr;
}

// Konva reads its global pixelRatio when a layer is made; set it, then key the Stage so the layers are made again.
function Drawn({ shapes, colours, width, viewW, viewH, dpr, onError }) {
  Konva.pixelRatio = dpr;
  const k = width / viewW;
  return (
    <Stage width={width} height={viewH * k} scaleX={k} scaleY={k} listening={false}>
      <Guard onError={onError}>
        <Layer listening={false}>
          {shapes.map((s, i) => (
            <Shape key={i} s={s} colours={colours} k={k} />
          ))}
        </Layer>
      </Guard>
    </Stage>
  );
}

export default function KonvaStage(props) {
  const dpr = useDpr();
  const [failure, setFailure] = useState(null);
  if (failure) throw failure; // DOM root: SwapBoundary sees it (2D fallback; data errors and load failures go on to the figure boundary)
  return <Drawn key={dpr} dpr={dpr} onError={setFailure} {...props} />;
}
