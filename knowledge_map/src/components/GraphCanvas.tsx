import { useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import * as d3 from "d3";
import { Minus, Plus, Scan } from "lucide-react";
import type { GraphNode } from "@/data/graph-data";
import { colorFor, constellation, createNodes, fit, links, neighbors, overviewView, placeLabels, simulate, type PlotNode } from "@/lib/graph";

interface CanvasProps {
  selected?: GraphNode;
  category: string;
  onSelect: (node: GraphNode) => void;
  onFilter: (name: string) => void;
  onClose: () => void;
  onReset: () => void;
}

function neighborhood(node?: GraphNode) {
  return new Set(node ? [node.id, ...neighbors(node).map((entry) => entry.node.id)] : []);
}

const duration = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 460;

export function GraphCanvas({ selected, category, onSelect, onFilter, onClose, onReset }: CanvasProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const zoom = useMemo(() => d3.zoom<SVGSVGElement, unknown>().scaleExtent([0.16, 5]), []);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [view, setView] = useState(d3.zoomIdentity);
  const [hover, setHover] = useState<GraphNode>();
  const [revision, setRevision] = useState(0);
  const ready = size.width > 0;
  const home = useMemo(createNodes, [revision]);
  const paused = useRef<{ points: PlotNode[]; alpha: number } | null>(null);
  const reading = !!selected;
  // 阅读视图有独立的模拟坐标，关闭时总览保留原来的布局。
  const points = useMemo(() => reading ? home.map((p) => ({ ...p, fx: null, fy: null })) : home, [home, reading]);
  const [, redraw] = useReducer((frame: number) => frame + 1, 0);
  const coords = useMemo(() => new Map(points.map((p) => [p.id, p])), [points]);
  const overview = useRef<{ view: d3.ZoomTransform; width: number; height: number; category: string } | null>(null);
  const lastSelection = useRef(selected);
  const selectedIds = useMemo(() => neighborhood(selected), [selected]);
  const hoverIds = useMemo(() => neighborhood(hover), [hover]);
  const focus = useMemo(() => {
    if (selected) return selectedIds;
    return new Set(points.filter((p) => p.category === category).map((p) => p.id));
  }, [points, selected, selectedIds, category]);
  const scene = useMemo(() => selected && size.width ? constellation(home, selected, focus, size) : null,
    [home, selected, focus, size]);
  const hovered = hover && hover.id !== selected?.id ? coords.get(hover.id) : undefined;
  const { labels, domains, hoverLabel } = placeLabels(points, view, size, focus, selected?.id, hovered);

  useLayoutEffect(() => {
    const svg = svgRef.current!;
    const observer = new ResizeObserver(() => {
      setSize({ width: svg.clientWidth, height: svg.clientHeight });
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const el = svgRef.current!;
    const svg = d3.select(el);
    zoom.on("zoom", (event) => setView(event.transform));
    svg.call(zoom).on("dblclick.zoom", null);
    return () => { svg.interrupt().on(".zoom", null); };
  }, [zoom]);

  useLayoutEffect(() => {
    const el = svgRef.current!;
    if (!size.width || size.width !== el.clientWidth || size.height !== el.clientHeight || !points.length) return;
    const svg = d3.select(el);
    const saved = overview.current;
    const restore = lastSelection.current && !selected && saved && saved.category === category
      && saved.width === size.width && saved.height === size.height;
    const visible = category ? home.filter((p) => p.category === category) : [];
    const defaultView = visible.length ? fit(visible, size) : overviewView(size);
    const target = scene?.view ?? (restore ? saved.view : defaultView);
    const animate = saved || lastSelection.current !== selected;
    lastSelection.current = selected;
    setHover(undefined);
    svg.interrupt();
    if (animate && duration()) {
      svg.transition().duration(duration()).call(zoom.transform, target);
    } else {
      svg.call(zoom.transform, target);
    }
    if (!selected) {
      overview.current = { view: target, ...size, category };
      zoom.on("end.overview", (event) => {
        overview.current = { view: event.transform, ...size, category };
      });
    }
    return () => { zoom.on("end.overview", null); };
  }, [size, selected, category, points, home, scene, zoom]);

  useLayoutEffect(() => {
    if (!ready || (reading && !scene)) return;
    const el = svgRef.current!;
    const svg = d3.select(el);
    const simulation = simulate(points, scene?.positions);
    if (paused.current?.points === points) simulation.alpha(paused.current.alpha);
    simulation.on("tick", redraw);
    if (!duration()) {
      simulation.stop().tick(300);
      redraw();
    }

    const drag = d3.drag<SVGGElement, PlotNode>()
      .container(el)
      .clickDistance(4)
      .on("start", (event, p) => {
        svg.interrupt();
        if (!event.active) simulation.alphaTarget(0.3).restart();
        p.fx = p.x;
        p.fy = p.y;
      })
      .on("drag", (event, p) => {
        const k = d3.zoomTransform(el).k;
        p.fx = (p.fx ?? p.x) + event.dx / k;
        p.fy = (p.fy ?? p.y) + event.dy / k;
      })
      .on("end", (event, p) => {
        if (!event.active) simulation.alphaTarget(0);
        p.fx = null;
        p.fy = null;
      });
    const elements = svg.selectAll<SVGGElement, PlotNode>(".knowledge-map-node").data(points);
    elements.call(drag);
    return () => {
      simulation.stop();
      if (!reading) paused.current = { points, alpha: simulation.alpha() };
      elements.on(".drag", null);
    };
  }, [points, scene, reading, ready]);

  function magnify(factor: number) {
    d3.select(svgRef.current!).interrupt().transition().duration(duration() / 2).call(zoom.scaleBy, factor);
  }

  function reset() {
    overview.current = null;
    setRevision((r) => r + 1);
    onReset();
  }

  return (
    <div className="kg-map">
      <svg ref={svgRef} className="kg-sky" role="group" aria-label="知识图谱，可缩放、拖动和选择节点"
        onClick={(e) => { if (e.target === svgRef.current && selected) onClose(); }}>
        <g className="kg-edges" aria-hidden="true">
          {links.map((edge) => {
            const a = coords.get(edge.source)!;
            const b = coords.get(edge.target)!;
            const direct = selected && (a.id === selected.id || b.id === selected.id);
            const hovered = hover && (a.id === hover.id || b.id === hover.id);
            const dim = focus.size > 0 && !(focus.has(a.id) && focus.has(b.id));
            const active = direct || (hovered && !dim);
            const reversed = b.id === selected?.id;
            const start = reversed ? b : a;
            const end = reversed ? a : b;
            const path = "M" + view.applyX(start.x) + " " + view.applyY(start.y) +
              "L" + view.applyX(end.x) + " " + view.applyY(end.y);
            return (
              <g key={edge.source + edge.target} strokeWidth={0.75 * Math.sqrt(edge.weight)} style={{ color: colorFor(start) }}
                className={active ? "is-lit" : dim || hover ? "is-faint" : ""}>
                <path d={path} className={edge.kind === "related" ? "kg-associated" : ""} />
                {direct && <path key={selected.id} className="kg-signal" pathLength="1" d={path} />}
              </g>
            );
          })}
        </g>
        {points.map((p) => {
          const isSelected = p.id === selected?.id;
          const dim = focus.size > 0 && !focus.has(p.id);
          const quiet = hover && !hoverIds.has(p.id) && !isSelected;
          const label = labels.get(p.id);
          return (
            <g key={p.id} className={"knowledge-map-node" + (dim ? " is-dim" : quiet ? " is-quiet" : "")}
              style={{ color: colorFor(p) }} transform={`translate(${view.applyX(p.x)},${view.applyY(p.y)})`}
              role="button" aria-label={p.name} aria-pressed={isSelected} aria-hidden={dim} tabIndex={dim ? -1 : 0}
              onMouseEnter={() => { if (!dim && window.matchMedia("(hover: hover)").matches) setHover(p); }}
              onMouseLeave={() => setHover(undefined)}
              onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setHover(p); }}
              onBlur={() => setHover(undefined)}
              onClick={() => onSelect(p)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                onSelect(p);
              }}>
              <circle r={Math.min(21, Math.max(11, view.k * 43))} fill="transparent" />
              <circle className="kg-core" r="7" />
              {label && (
                <text x={label.x} y={label.y} className={p.major ? "kg-major" : ""}
                  opacity={hovered === p ? 0 : 1}>{label.text}</text>
              )}
            </g>
          );
        })}
        {domains.map(({ x, y, name }) => (
          <g className="kg-domain" key={name} transform={`translate(${x},${y})`}
            onClick={() => onFilter(name)} aria-hidden="true">
            <rect x="-31" y="-12" width="62" height="24" rx="8" />
            <text>{name}</text>
          </g>
        ))}
        {hoverLabel && (
          <text className="kg-hover-name" aria-hidden="true" x={hoverLabel.x} y={hoverLabel.y}>
            {hovered?.name}
          </text>
        )}
      </svg>
      <div className="kg-tools">
        <button type="button" aria-label="放大图谱" title="放大" onClick={() => magnify(1.35)}><Plus /></button>
        <button type="button" aria-label="缩小图谱" title="缩小" onClick={() => magnify(1 / 1.35)}><Minus /></button>
        <button type="button" aria-label="重置视图" title="重置视图" onClick={reset}><Scan /></button>
      </div>
    </div>
  );
}
