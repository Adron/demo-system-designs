#!/usr/bin/env node
// Builds an importable .excalidraw file from a small diagram spec.
//
// Usage: node tools/excalidraw.mjs <spec.json> <out.excalidraw>
//
// Spec shape:
// {
//   "title": "Optional heading drawn above the diagram",
//   "nodes": [
//     { "id": "api", "label": "API\nGo service", "x": 0, "y": 0,
//       "w": 180, "h": 80, "shape": "rectangle|ellipse|diamond",
//       "stroke": "#1e1e1e", "fill": "#a5d8ff", "fontSize": 18, "align": "center|left" }
//   ],
//   "edges": [
//     { "from": "web", "to": "api", "label": "HTTPS", "dashed": false, "arrow": "end|both|none" }
//   ],
//   "texts": [ { "text": "Free text", "x": 0, "y": 0, "fontSize": 16 } ]
// }

import { readFileSync, writeFileSync } from "node:fs";

const [specPath, outPath] = process.argv.slice(2);
if (!specPath || !outPath) {
  console.error("usage: node tools/excalidraw.mjs <spec.json> <out.excalidraw>");
  process.exit(1);
}

const spec = JSON.parse(readFileSync(specPath, "utf8"));
let counter = 1;
const seed = () => (counter++ * 2654435761) % 2147483647;

function base(type, id, x, y, w, h, extra = {}) {
  return {
    id, type, x, y, width: w, height: h, angle: 0,
    strokeColor: "#1e1e1e", backgroundColor: "transparent",
    fillStyle: "solid", strokeWidth: 2, strokeStyle: "solid",
    roughness: 1, opacity: 100, groupIds: [], frameId: null,
    roundness: null, seed: seed(), version: 1, versionNonce: seed(),
    isDeleted: false, boundElements: [], updated: 1, link: null, locked: false,
    ...extra,
  };
}

function textEl(id, text, x, y, w, h, opts = {}) {
  const fontSize = opts.fontSize ?? 18;
  return base("text", id, x, y, w, h, {
    strokeColor: opts.stroke ?? "#1e1e1e",
    text, originalText: text, fontSize, fontFamily: 5,
    textAlign: opts.align ?? "center", verticalAlign: "middle",
    containerId: opts.containerId ?? null, autoResize: true, lineHeight: 1.25,
  });
}

function measure(text, fontSize) {
  const lines = text.split("\n");
  const longest = Math.max(...lines.map((l) => l.length));
  return { w: Math.ceil(longest * fontSize * 0.6), h: Math.ceil(lines.length * fontSize * 1.25) };
}

const elements = [];
const nodes = new Map();

if (spec.title) {
  const fs = 28;
  const m = measure(spec.title, fs);
  elements.push(textEl("title", spec.title, 0, -90, m.w, m.h, { fontSize: fs, align: "left" }));
}

for (const n of spec.nodes ?? []) {
  const fontSize = n.fontSize ?? 18;
  const m = measure(n.label, fontSize);
  const w = n.w ?? Math.max(160, m.w + 40);
  const h = n.h ?? Math.max(70, m.h + 30);
  const shape = n.shape ?? "rectangle";
  const textId = `${n.id}-text`;
  const box = base(shape, n.id, n.x, n.y, w, h, {
    strokeColor: n.stroke ?? "#1e1e1e",
    backgroundColor: n.fill ?? "transparent",
    roundness: shape === "rectangle" ? { type: 3 } : { type: 2 },
    boundElements: [{ type: "text", id: textId }],
  });
  elements.push(box);
  elements.push(textEl(textId, n.label, n.x + (w - m.w) / 2, n.y + (h - m.h) / 2, m.w, m.h, {
    fontSize, containerId: n.id, align: n.align ?? "center", stroke: n.textColor,
  }));
  nodes.set(n.id, { box, x: n.x, y: n.y, w, h });
}

// Point where the line from the box centre towards (tx, ty) leaves the box.
function edgePoint(n, tx, ty) {
  const cx = n.x + n.w / 2, cy = n.y + n.h / 2;
  const dx = tx - cx, dy = ty - cy;
  if (dx === 0 && dy === 0) return [cx, cy];
  const sx = dx === 0 ? Infinity : (n.w / 2) / Math.abs(dx);
  const sy = dy === 0 ? Infinity : (n.h / 2) / Math.abs(dy);
  const s = Math.min(sx, sy);
  return [cx + dx * s, cy + dy * s];
}

(spec.edges ?? []).forEach((e, i) => {
  const a = nodes.get(e.from), b = nodes.get(e.to);
  if (!a || !b) throw new Error(`edge ${i}: unknown node ${!a ? e.from : e.to}`);
  const [x1, y1] = edgePoint(a, b.x + b.w / 2, b.y + b.h / 2);
  const [x2, y2] = edgePoint(b, a.x + a.w / 2, a.y + a.h / 2);
  const id = `edge-${i}`;
  const arrow = e.arrow ?? "end";
  const el = base("arrow", id, x1, y1, Math.abs(x2 - x1), Math.abs(y2 - y1), {
    strokeColor: e.stroke ?? "#1e1e1e",
    strokeStyle: e.dashed ? "dashed" : "solid",
    roundness: { type: 2 },
    points: [[0, 0], [x2 - x1, y2 - y1]],
    lastCommittedPoint: null,
    startBinding: { elementId: e.from, focus: 0, gap: 4 },
    endBinding: { elementId: e.to, focus: 0, gap: 4 },
    startArrowhead: arrow === "both" ? "arrow" : null,
    endArrowhead: arrow === "none" ? null : "arrow",
    elbowed: false,
  });
  elements.push(el);
  a.box.boundElements.push({ type: "arrow", id });
  b.box.boundElements.push({ type: "arrow", id });
  if (e.label) {
    const fs = 14;
    const m = measure(e.label, fs);
    const labelId = `${id}-label`;
    el.boundElements.push({ type: "text", id: labelId });
    elements.push(textEl(labelId, e.label, (x1 + x2) / 2 - m.w / 2, (y1 + y2) / 2 - m.h / 2, m.w, m.h, {
      fontSize: fs, containerId: id,
    }));
  }
});

(spec.texts ?? []).forEach((t, i) => {
  const fs = t.fontSize ?? 16;
  const m = measure(t.text, fs);
  elements.push(textEl(`note-${i}`, t.text, t.x, t.y, m.w, m.h, { fontSize: fs, align: "left", stroke: t.stroke }));
});

const doc = {
  type: "excalidraw",
  version: 2,
  source: "https://github.com/Adron/demo-system-designs",
  elements,
  appState: { viewBackgroundColor: spec.background ?? "#ffffff", gridSize: null },
  files: {},
};

writeFileSync(outPath, JSON.stringify(doc, null, 2) + "\n");
console.log(`wrote ${outPath} (${elements.length} elements)`);
