import { useEffect, useRef, useState } from "react";
import { Search, Shuffle, X } from "lucide-react";
import { CATEGORIES, type GraphNode } from "@/data/graph-data";
import { colorFor, findNode, nodes, searchNodes } from "@/lib/graph";
import { GraphCanvas } from "./GraphCanvas";
import { NodeReader } from "./NodeReader";

function NodeSearch({ onSelect }: { onSelect: (node: GraphNode) => void }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const results = searchNodes(query);
  const show = open && !!query.trim();

  function update(value: string) {
    setQuery(value);
    setOpen(true);
    setCursor(0);
  }

  function choose(node: GraphNode) {
    update("");
    input.current?.blur();
    onSelect(node);
  }

  return (
    <div className="kg-search" onBlur={(e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
    }}>
      <Search aria-hidden="true" />
      <input type="text" role="combobox" ref={input} autoComplete="off"
        placeholder="搜索节点或别名" aria-label="搜索节点或别名"
        aria-expanded={show} aria-controls="kg-matches" aria-autocomplete="list"
        aria-activedescendant={show && results[cursor] ? "kg-result-" + cursor : undefined}
        value={query} onChange={(e) => update(e.target.value)} onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Escape" && query) {
            e.stopPropagation();
            update("");
          }
          if (!show || !results.length) return;
          if (e.key === "Enter") {
            e.preventDefault();
            choose(results[cursor]);
          }
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          e.preventDefault();
          const next = (cursor + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
          setCursor(next);
          document.getElementById("kg-result-" + next)?.scrollIntoView({ block: "nearest" });
        }} />
      {query && <button type="button" className="kg-icon" aria-label="清空搜索"
        onClick={() => { update(""); input.current?.focus(); }}><X /></button>}
      <div className="kg-results" id="kg-matches" role="listbox" hidden={!show}>
        {show && !results.length && <p role="status">没有找到相关节点</p>}
        {show && results.map((node, index) => (
          <button type="button" role="option" key={node.id} id={"kg-result-" + index}
            aria-selected={index === cursor} tabIndex={-1} onMouseDown={(e) => e.preventDefault()}
            onMouseEnter={() => setCursor(index)} onClick={() => choose(node)}>
            <i className="kg-dot" style={{ background: colorFor(node) }} />
            <span>{node.name}</span><small>{node.category}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

interface GraphProps {
  nodeName?: string;
  onNavigate: (name?: string) => void;
}

export function KnowledgeGraph({ nodeName, onNavigate }: GraphProps) {
  const [category, setCategory] = useState("");
  const selected = nodeName ? findNode(nodeName) : undefined;
  const workspace = useRef<HTMLDivElement>(null);

  function select(node: GraphNode) {
    if (selected?.id !== node.id) onNavigate(node.name);
  }

  function close() {
    if (nodeName) onNavigate();
  }

  function filter(name: string) {
    setCategory(category === name ? "" : name);
    close();
  }

  function explore() {
    const choices = nodes.filter((n) => n.id !== selected?.id && (!category || category === n.category));
    if (choices.length) select(choices[Math.floor(Math.random() * choices.length)]);
  }

  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) close();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [nodeName, onNavigate]);

  useEffect(() => {
    if (!selected || !workspace.current) return;
    const frame = requestAnimationFrame(() => {
      const rect = workspace.current?.getBoundingClientRect();
      if (rect && (rect.top < 54 || rect.bottom > window.innerHeight)) {
        workspace.current?.scrollIntoView({ block: "start" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [selected]);

  return (
    <div className="kg">
      <div className="kg-top">
        <div className="kg-heading">
          <h2>知识图谱<span>.</span></h2>
        </div>
        <div className="knowledge-map-pet-stage">
          <button type="button" className="knowledge-map-pet" aria-label="随机探索一个节点"
            title="随机探索一个节点" onClick={explore}>
            <img src="/graph/assets/pet-running.webp" alt="" draggable="false" />
          </button>
        </div>
        <NodeSearch onSelect={select} />
      </div>
      <div className="kg-toolbar">
        <div className="kg-categories" role="group" aria-label="按领域浏览">
          <button type="button" aria-pressed={!category} onClick={() => filter("")}>全部</button>
          {CATEGORIES.map((cat) => (
            <button type="button" key={cat.name} aria-pressed={category === cat.name}
              onClick={() => filter(cat.name)}>
              <i className="kg-dot" style={{ background: cat.color }} />{cat.name}
            </button>
          ))}
        </div>
        <button type="button" className="kg-random" onClick={explore} aria-label="随机探索">
          <Shuffle /><span>随机探索</span>
        </button>
      </div>
      <div ref={workspace} className={"kg-workspace" + (selected ? " has-reader" : "")}>
        <GraphCanvas selected={selected} category={category} onSelect={select}
          onFilter={filter} onClose={close} onReset={() => filter("")} />
        {selected && <NodeReader key={selected.id} node={selected} onClose={close} onSelect={select} />}
      </div>
    </div>
  );
}
