import * as d3 from "d3";
import { CATEGORIES, graphData, type GraphNode } from "@/data/graph-data";

export const nodes = graphData.nodes;
export const links = graphData.links;
const byId = new Map(nodes.map((node) => [node.id, node]));
const colors = new Map<string, string>(CATEGORIES.map((c) => [c.name, c.color]));
export const colorFor = (node: GraphNode) => colors.get(node.category);

const relationships = {
  prerequisites: ["前置知识", "后续学习"],
  broader_than: ["上位概念", "细分方向"],
  instantiates: ["涉及方法", "相关例题"],
  related: ["相关概念", "相关概念"],
};

export function neighbors(node: GraphNode) {
  return links.filter((l) => l.source === node.id || l.target === node.id).map((link) => {
    const from = link.source === node.id;
    return {
      node: byId.get(from ? link.target : link.source)!,
      relation: relationships[link.kind][from ? 0 : 1],
      weight: link.weight,
    };
  }).sort((a, b) => b.weight - a.weight);
}

const normalize = (text: string) => text.trim().toLowerCase().replace(/[\s_-]/g, "");
const terms = nodes.map((node) => ({
  node,
  keys: [node.name, ...node.aliases, node.shortName].filter((term) => term !== undefined).map(normalize),
}));

export function findNode(name: string) {
  const key = normalize(name);
  return byId.get(name) ?? terms.find((entry) => entry.keys.includes(key))?.node;
}

export function searchNodes(query: string) {
  const key = normalize(query);
  if (!key) return [];
  return terms.filter(({ keys }) => keys.some((s) => s.includes(key)))
    .sort((a, b) => Number(b.keys.includes(key)) - Number(a.keys.includes(key)))
    .map(({ node }) => node);
}

export type Point = { x: number; y: number };
export type PlotNode = GraphNode & Point & d3.SimulationNodeDatum & { degree: number; major: boolean };
export type Size = { width: number; height: number };

export function createNodes(): PlotNode[] {
  const examples = new Set(links.filter((link) => link.kind === "instantiates").map((link) => link.source));
  // 从中心的紧凑螺旋开始，让各个子图在模拟过程中自然分离。
  return nodes.map((node, i) => {
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    const radius = 10 * Math.sqrt(i + 0.5);
    const degree = neighbors(node).length;
    const major = degree >= 3 && !examples.has(node.id);
    return { ...node, degree, major, x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
  });
}

// 随节点数量扩大圆盘面积，保持相近的节点密度。
const overviewRadius = 40 * Math.sqrt(Math.max(1, nodes.length));

function circularBoundary(points: PlotNode[]) {
  return (alpha: number) => {
    for (const p of points) {
      const distance = Math.hypot(p.x, p.y);
      if (distance <= overviewRadius) continue;
      const pull = (1 - overviewRadius / distance) * alpha * 0.75;
      p.vx = (p.vx ?? 0) - p.x * pull;
      p.vy = (p.vy ?? 0) - p.y * pull;
    }
  };
}

// https://observablehq.com/@d3/disjoint-force-directed-graph/2
export function simulate(points: PlotNode[], targets?: Point[]) {
  // forceLink 会把 ID 替换为节点引用，不能直接传入笔记的原始关系。
  const edges = links.map((edge) => ({ ...edge }));
  const link = d3.forceLink<PlotNode, d3.SimulationLinkDatum<PlotNode>>(edges).id((p) => p.id);
  link.distance(82);
  if (targets) link.strength(0.04);

  const pullX = d3.forceX<PlotNode>();
  const pullY = d3.forceY<PlotNode>();
  if (targets) {
    // 阅读时使用同一个力模型，松手后节点回到聚焦位置。
    pullX.x((_, i) => targets[i].x).strength(0.4);
    pullY.y((_, i) => targets[i].y).strength(0.4);
  }
  return d3.forceSimulation(points)
    .force("link", link)
    .force("charge", d3.forceManyBody().strength(targets ? -45 : -250))
    .force("x", pullX)
    .force("y", pullY)
    .force("collision", d3.forceCollide(targets ? 10 : 31))
    .force("boundary", targets ? null : circularBoundary(points));
}

export function overviewView({ width, height }: Size) {
  const availableHeight = height - (width < 560 ? 52 : 0);
  const diameter = Math.min(width - 64, availableHeight - 72);
  return d3.zoomIdentity.translate(width / 2, availableHeight / 2).scale(diameter / (2 * overviewRadius));
}

export function fit(points: Point[], { width, height }: Size) {
  const [x0, x1] = d3.extent(points, (p) => p.x) as [number, number];
  const [y0, y1] = d3.extent(points, (p) => p.y) as [number, number];
  const margin = width < 480 ? 45 : 73;
  const k = Math.min((width - 2 * margin) / Math.max(1, x1 - x0), (height - 123) / Math.max(1, y1 - y0), 2.4);
  return d3.zoomIdentity.translate(width / 2, height / 2 - 24).scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
}

// 聚焦时把相邻节点展开成一圈，保留原图坐标，关闭笔记后回到原位。
export function constellation(points: PlotNode[], selected: GraphNode, focus: Set<string>, size: Size) {
  const center = points.find((p) => p.id === selected.id)!;
  const { width, height } = size;
  const k = Math.min(2, width / 300);
  const view = d3.zoomIdentity.translate(width / 2, height / 2 - 22).scale(k).translate(-center.x, -center.y);
  const radius = Math.min(width - 130, height - 143) / (2 * k);
  const orbit = points.filter((p) => p !== center && focus.has(p.id));
  const angle = (p: Point) => Math.atan2(p.y - center.y, p.x - center.x);
  orbit.sort((a, b) => angle(a) - angle(b));
  const start = orbit.length === 4 ? -3 * Math.PI / 4 : -Math.PI / 2;
  const positions = points.map((p) => {
    const i = orbit.indexOf(p);
    if (i < 0) return p;
    const theta = orbit.length === 2 ? (i ? Math.PI / 3 : -Math.PI * 0.81) : start + 2 * Math.PI * i / orbit.length;
    return { x: center.x + radius * Math.cos(theta), y: center.y + radius * Math.sin(theta) };
  });
  return { view, positions };
}

interface Box extends Point { w: number; h: number }

function intersects(a: Box, b: Box) {
  return Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;
}

function domainLabels(points: PlotNode[], view: d3.ZoomTransform, size: Size) {
  const occupied: Box[] = points.map((p) => ({ x: view.applyX(p.x), y: view.applyY(p.y), w: 16, h: 16 }));
  const labels = [];
  for (const domain of CATEGORIES) {
    const group = points.filter((p) => p.category === domain.name);
    const centerX = view.applyX(group.reduce((sum, p) => sum + p.x, 0) / group.length);
    const centerY = view.applyY(group.reduce((sum, p) => sum + p.y, 0) / group.length);
    const distance = ([x, y]: number[]) => Math.hypot(x - centerX, y - centerY);
    const candidates = group.flatMap((p) => {
      const x = view.applyX(p.x);
      const y = view.applyY(p.y);
      return [
        [x, y - 26], [x, y + 26], [x - 47, y], [x + 47, y],
        [x - 24, y - 26], [x + 24, y - 26], [x - 24, y + 26], [x + 24, y + 26],
        [x - 48, y - 24], [x + 48, y - 24], [x - 48, y + 24], [x + 48, y + 24],
      ];
    }).sort((a, b) => distance(a) - distance(b));
    for (const [x, cy] of candidates) {
      const cx = Math.max(33, Math.min(size.width - 33, x));
      const box = { x: cx, y: cy, w: 65, h: 22 };
      if (Math.abs(cx - x) > 26 || cy < 12 || cy > size.height - 65) continue;
      if (occupied.some((other) => intersects(box, other))) continue;
      occupied.push(box);
      labels.push({ x: cx, y: cy, name: domain.name });
      break;
    }
  }
  return labels;
}

function labelWidth(text: string, fontSize: number) {
  return [...text].reduce((n, ch) => n + (ch.charCodeAt(0) > 255 ? 1 : 0.6) * fontSize, 9);
}

export function placeLabels(
  points: PlotNode[], view: d3.ZoomTransform, size: Size, focus: Set<string>, active?: string, hover?: PlotNode,
) {
  const baseScale = overviewView(size).k;
  const distant = !focus.size && (view.k < 0.72 || view.k < baseScale * 0.85);
  const fullNames = view.k >= Math.max(1, baseScale * 1.2);
  const domains = distant ? domainLabels(points, view, size) : [];
  const labels = new Map<string, Point & { text: string }>();
  let hoverBox: Box | undefined;
  const occupied: Box[] = points.filter((p) => !focus.size || focus.has(p.id))
    .map((p) => ({ x: view.applyX(p.x), y: view.applyY(p.y), w: 19, h: 19 }));
  for (const domain of domains) occupied.push({ ...domain, w: 66, h: 28 });
  occupied.push({ x: size.width - 72, y: size.height - 29, w: 144, h: 58 });
  const priority = (p: PlotNode) => p.id === active ? Infinity : p.major ? p.degree : 0;
  const ordered = [...points].sort((a, b) => priority(b) - priority(a));
  for (const p of ordered) {
    const x = view.applyX(p.x);
    const y = view.applyY(p.y);
    if (focus.size && !focus.has(p.id)) continue;
    if (distant && (!p.major || domains.some((d) => d.name === p.name))) continue;
    const text = fullNames || p.id === active ? p.name : p.shortName || p.name;
    const w = labelWidth(text, p.id === active ? 14 : p.major ? 12 : 11);
    const gap = p.id === active ? 23 : 21;
    const dx = w / 2 + gap - 5;
    const dy = active && y < size.height / 2 - 30 ? -gap : gap;
    const positions = [[0, dy], [0, -dy], [dx, 0], [-dx, 0], [-dx, dy], [dx, dy], [-dx, -dy], [dx, -dy]];
    for (const [offsetX, offsetY] of positions) {
      const box = { x: Math.max(w / 2 + 4, Math.min(size.width - w / 2 - 4, x + offsetX)), y: y + offsetY, w, h: 20 };
      if (Math.abs(box.x - x - offsetX) > w / 2 || box.y < 11 || box.y > size.height - 10) continue;
      if (occupied.some((other) => intersects(box, other))) continue;
      occupied.push(box);
      if (p.id === hover?.id) hoverBox = box;
      labels.set(p.id, { text, x: box.x - x, y: offsetY });
      break;
    }
  }
  const hoverLabel = hover && hoverPosition(hover, hoverBox, view, size, occupied);
  return { labels, domains, hoverLabel };
}

// 全名跟随原标签的位置，避免悬停时重新排版导致点击落空。
function hoverPosition(p: PlotNode, label: Box | undefined, view: d3.ZoomTransform, size: Size, occupied: Box[]) {
  const w = labelWidth(p.name, 13);
  const x = label?.x ?? view.applyX(p.x);
  const nodeY = view.applyY(p.y);
  const y = label?.y ?? nodeY + (nodeY < 36 ? 23 : -23);
  const shift = (w - (label?.w ?? 0)) / 2;
  const candidates = [x, x - shift, x + shift].map((cx) => ({
    x: Math.max(w / 2, Math.min(size.width - w / 2, cx)), y, w, h: 20,
  }));
  return candidates.find((box) => !occupied.some((other) => other !== label && intersects(box, other))) ?? candidates[0];
}
