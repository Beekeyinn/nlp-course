import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { CanvasTexture, Euler, LinearFilter, Quaternion, SRGBColorSpace, Vector3 } from "three";
import { dataError } from "../canvas/tokens.js";

// Only importer of three and fiber. Flat, unlit. scene = { extent, axes, vectors: [{to,colour,label}], points: [{at,colour,label}] }.
// ponytail: labels = 2D-canvas sprites, no text lib; axes and vectors = thin cylinders (WebGL lines stay 1 device px).

const UP = new Vector3(0, 1, 0);
const rad = (d) => (d * Math.PI) / 180;
const FOV = 40;
const LABEL_PX = 14; // CSS px glyph. --fs-s at 16px root; canvas cannot read rem.
const LABEL_MIN_PX = 12; // shrink-to-fit floor (WCAG text legibility)
const LABEL_MAX_W = 160; // CSS px
const LABEL_PAD = 3; // CSS px
const AXIS_PX = 1; // CSS px thick, same at any DPR. Thinner than any vector (>= 3 px) so no arrow reads as an axis.
const AXIS_INK = 0.7; // share of ink-muted left in the axis colour; the rest is the stage. Keeps 3:1 on both themes.
const MARK_PX = 1.5; // CSS px floor for the vector shaft and point radius
const GAP_PX = 4; // CSS px of air between a point and its label box

const HEX = /^#[0-9a-f]{6}$/i;
// "#rrggbb" a toward b by share t of a. Tokens are plain hex (canvas/tokens.js).
function mix(a, b, t) {
  const px = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [px(a), px(b)];
  return `#${x.map((v, i) => Math.round(v * t + y[i] * (1 - t)).toString(16).padStart(2, "0")).join("")}`;
}

function pick(colours, token) {
  const c = colours[token];
  if (!c) throw dataError(`Scene: no colour for token ${token}`);
  return c;
}

// Label texture: 2D canvas text, shrunk to fit the max width. Returns { tex, cssW, cssH } (CSS px box).
function makeLabel(text, colour, font, dpr) {
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  const setFont = (px) => {
    g.font = `600 ${px * dpr}px ${font}`;
  };
  let px = LABEL_PX;
  setFont(px);
  let w = g.measureText(text).width / dpr;
  if (w > LABEL_MAX_W) {
    px = Math.max(LABEL_MIN_PX, Math.floor((px * LABEL_MAX_W) / w));
    setFont(px);
    w = g.measureText(text).width / dpr;
  }
  const cssW = Math.ceil(Math.min(w, LABEL_MAX_W)) + 2 * LABEL_PAD;
  const cssH = Math.ceil(px * 1.4) + 2 * LABEL_PAD;
  c.width = Math.ceil(cssW * dpr);
  c.height = Math.ceil(cssH * dpr);
  setFont(px); // resizing resets the context
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = colour;
  g.fillText(text, c.width / 2, c.height / 2, LABEL_MAX_W * dpr);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.generateMipmaps = false; // 1 texel : 1 device px, so no mip blur
  tex.minFilter = LinearFilter;
  return { tex, cssW, cssH };
}

// Sprite with sizeAttenuation off: scale is per unit distance (perspective) or world units (ortho). perPx = that scale per CSS px.
// anchor = where the point sits inside the sprite (0..1, y up); outside 0..1 shifts the glyph away from the point by whole pixels.
function Label({ made, at, anchor, perPx }) {
  return (
    <sprite position={at} center={anchor} scale={[made.cssW * perPx, made.cssH * perPx, 1]}>
      <spriteMaterial map={made.tex} depthTest={false} transparent toneMapped={false} sizeAttenuation={false} />
    </sprite>
  );
}

// Screen-space label layout (CSS px from stage centre, y up). Each glyph box sits GAP past its point, along the point's
// projected direction from the origin, so it never lands on an arrowhead. Then boxes that overlap are pushed apart, in order.
// Pure, deterministic, no loop per frame: runs when the view, size or labels change.
// exported as a test seam only
// box centred (cx,cy) keeps its own point m px outside
function clearOfPoint(b, cx, cy) {
  return Math.abs(b.sx - cx) >= b.w / 2 + b.m || Math.abs(b.sy - cy) >= b.h / 2 + b.m;
}

export function layoutLabels(items, project) {
  const boxes = items.map(({ at, gap, w, h }) => {
    const [sx, sy] = project(at);
    const len = Math.hypot(sx, sy);
    const [ux, uy] = len > 0.5 ? [sx / len, sy / len] : [0, 1]; // end-on to the camera: go up
    const edge = Math.min(w / 2 / Math.abs(ux || 1e-9), h / 2 / Math.abs(uy || 1e-9)); // centre to box edge along u
    return { sx, sy, cx: sx + ux * (edge + gap), cy: sy + uy * (edge + gap), w, h, m: gap / 2 };
  });
  for (let pass = 0; pass < 3; pass += 1) {
    for (let j = 1; j < boxes.length; j += 1) {
      for (let i = 0; i < j; i += 1) {
        const a = boxes[i];
        const b = boxes[j];
        const dx = b.cx - a.cx;
        const dy = b.cy - a.cy;
        const ox = (a.w + b.w) / 2 - Math.abs(dx) + 1; // +1 px of air
        const oy = (a.h + b.h) / 2 - Math.abs(dy) + 1;
        if (ox <= 1 || oy <= 1) continue;
        // ponytail: push along the smaller overlap, else the other axis; skip if the box would reach its own point.
        const mx = [(dx < 0 ? -1 : 1) * ox, 0];
        const my = [0, (dy < 0 ? -1 : 1) * oy];
        for (const [px, py] of ox < oy ? [mx, my] : [my, mx]) {
          if (clearOfPoint(b, b.cx + px, b.cy + py)) {
            b.cx += px;
            b.cy += py;
            break;
          }
        }
      }
    }
  }
  return boxes.map((b) => [0.5 - (b.cx - b.sx) / b.w, 0.5 - (b.cy - b.sy) / b.h]);
}

function Arrow({ to, colour, r }) {
  const g = useMemo(() => {
    const v = new Vector3(...to);
    const len = v.length();
    if (len === 0) return null;
    const dir = v.clone().normalize();
    const head = Math.min(len * 0.4, r * 8);
    return {
      len,
      head,
      quat: new Quaternion().setFromUnitVectors(UP, dir),
      shaft: dir.clone().multiplyScalar((len - head) / 2),
      tip: dir.clone().multiplyScalar(len - head / 2),
    };
  }, [to, r]);
  if (!g) return null;
  // Unit geometry, sized by mesh scale: a resize changes r, and the geometry is not rebuilt.
  return (
    <>
      <mesh position={g.shaft} quaternion={g.quat} scale={[r, g.len - g.head, r]}>
        <cylinderGeometry args={[1, 1, 1, 8]} />
        <meshBasicMaterial color={colour} toneMapped={false} />
      </mesh>
      <mesh position={g.tip} quaternion={g.quat} scale={[r * 2.5, g.head, r * 2.5]}>
        <coneGeometry args={[1, 1, 12]} />
        <meshBasicMaterial color={colour} toneMapped={false} />
      </mesh>
    </>
  );
}

// Three cylinders sized in CSS px (r world units), so the axes read at DPR 1 to 3 where a 1px line would thin out.
function Axes({ extent, colour, r }) {
  const rot = [[0, 0, Math.PI / 2], [0, 0, 0], [Math.PI / 2, 0, 0]];
  return rot.map((rotation, i) => (
    <mesh key={i} rotation={rotation} scale={[r, extent * 2, r]}>
      <cylinderGeometry args={[1, 1, 1, 8]} />
      <meshBasicMaterial color={colour} toneMapped={false} />
    </mesh>
  ));
}

// Orthographic: zoom = px per world unit, so the +-extent cube fits the smaller side.
const orthoZoom = (size, extent) => Math.min(size.width, size.height) / (extent * 3.6);

function OrthoFit({ extent }) {
  const { camera, size, invalidate } = useThree();
  useEffect(() => {
    camera.zoom = orthoZoom(size, extent);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size, extent, invalidate]);
  return null;
}

// Context loss: tell the parent, which swaps for good (no restore path, so no preventDefault).
function LostWatch({ onLost }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const el = gl.domElement;
    let live = true;
    const lost = () => {
      if (live) onLost();
    };
    el.addEventListener("webglcontextlost", lost);
    return () => {
      live = false;
      el.removeEventListener("webglcontextlost", lost);
    };
  }, [gl, onLost]);
  return null;
}

// Inside <Canvas>: reads the viewport to size labels and axes in CSS px.
function World({ scene, colours, rot, ortho, dist }) {
  const { extent = 1, axes, vectors = [], points = [] } = scene;
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const h = Math.max(size.height, 1);
  const worldPerPx = ortho ? 1 / orthoZoom({ width: Math.max(size.width, 1), height: h }, extent) : (2 * dist * Math.tan(rad(FOV / 2))) / h;
  const spritePerPx = ortho ? worldPerPx : (2 * Math.tan(rad(FOV / 2))) / h;
  const ink = pick(colours, "--ink-muted");
  // Stage colour read here, not a required token: re-read each time colours change (theme flip re-renders). Not hex: plain ink.
  const stage = getComputedStyle(document.documentElement).getPropertyValue("--surface-2").trim();
  const axisInk = HEX.test(stage) && HEX.test(ink) ? mix(ink, stage, AXIS_INK) : ink; // dimmer than a muted vector: axes are scaffolding
  const font = colours["--font-sans"] || "sans-serif";
  const r = Math.max(0.02 * extent, MARK_PX * worldPerPx); // world units; a floor of MARK_PX CSS px so small extents still show
  const rPx = r / worldPerPx;

  // One list drives textures and layout: axes, then vectors, then points (a later label is the one pushed on overlap).
  const specs = [];
  ["x", "y", "z"].forEach((k, i) => {
    if (axes?.[k]) specs.push({ text: axes[k], colour: ink, at: [0, 1, 2].map((j) => (j === i ? extent : 0)), gap: GAP_PX });
  });
  vectors.forEach((v) => {
    if (v.label) specs.push({ text: v.label, colour: pick(colours, v.colour), at: v.to, gap: GAP_PX });
  });
  points.forEach((p) => {
    if (p.label) specs.push({ text: p.label, colour: pick(colours, p.colour), at: p.at, gap: 2 * rPx + GAP_PX });
  });

  // Textures only when text or colour change (scene arrays are new objects every render, so key on the content).
  const texKey = specs.map((x) => `${x.colour}\n${x.text}`).join("\n\n");
  const made = useMemo(() => specs.map((x) => makeLabel(x.text, x.colour, font, dpr)), [texKey, font, dpr]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => made.forEach((m) => m.tex.dispose()), [made]);

  const layKey = JSON.stringify(specs.map((x) => [x.at, x.gap]));
  const anchors = useMemo(() => {
    const euler = rot;
    const f = h / (2 * Math.tan(rad(FOV / 2))); // px per unit at distance 1
    const zoom = orthoZoom({ width: Math.max(size.width, 1), height: h }, extent);
    const project = (at) => {
      const q = new Vector3(...at).applyEuler(euler);
      const k = ortho ? zoom : f / Math.max(dist - q.z, 1e-6);
      return [q.x * k, q.y * k];
    };
    return layoutLabels(
      specs.map((x, i) => ({ at: x.at, gap: x.gap, w: made[i].cssW, h: made[i].cssH })),
      project,
    );
  }, [made, rot, size.width, h, ortho, dist, extent, layKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <group rotation={rot}>
      <Axes extent={extent} colour={axisInk} r={(AXIS_PX / 2) * worldPerPx} />
      {specs.map((x, i) => (
        <Label key={i} made={made[i]} at={x.at} anchor={anchors[i]} perPx={spritePerPx} />
      ))}
      {vectors.map((v, i) => (
        <Arrow key={i} to={v.to} colour={pick(colours, v.colour)} r={r} />
      ))}
      {points.map((p, i) => (
        <mesh key={i} position={p.at} scale={r * 2}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshBasicMaterial color={pick(colours, p.colour)} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

export default function SceneCanvas({ scene, colours, view, camera, onLost }) {
  const extent = scene.extent ?? 1;
  const ortho = camera === "ortho";
  const dist = ortho ? extent * 10 : (extent * 1.9) / Math.tan(rad(FOV / 2));
  const rot = useMemo(() => new Euler(rad(view.pitch), rad(view.yaw), 0, "YXZ"), [view.pitch, view.yaw]);
  return (
    <Canvas
      frameloop="demand"
      flat
      orthographic={ortho}
      dpr={[1, 2]}
      gl={{ powerPreference: "low-power" }}
      camera={{ position: [0, 0, dist], near: extent * 0.1, far: dist * 3, ...(ortho ? { zoom: 1 } : { fov: FOV }) }}
    >
      <LostWatch onLost={onLost} />
      {ortho ? <OrthoFit extent={extent} /> : null}
      <World scene={scene} colours={colours} rot={rot} ortho={ortho} dist={dist} />
    </Canvas>
  );
}
