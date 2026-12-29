import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, BookOpen, ChevronDown, ChevronRight, X } from "lucide-react";
import { type GraphNode } from "@/data/graph-data";
import { colorFor, findNode, neighbors } from "@/lib/graph";

function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const tokenPattern = /(\[[^\]]+\]\([^\)]+\)|\[\[[^\]]+\]\]|`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_)/g;
  const pieces: ReactNode[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(tokenPattern)) {
    const token = match[0];
    const index = match.index ?? 0;
    if (index > lastIndex) pieces.push(text.slice(lastIndex, index));

    if (token.startsWith("[[")) {
      const name = token.slice(2, -2).split("#")[0];
      const node = findNode(name);
      pieces.push(node ? (
        <Link key={keyPrefix + index} to="/" search={{ node: node.name }} resetScroll={false}>
          {name}
        </Link>
      ) : name);
    } else if (token.startsWith("[")) {
      const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (link) {
        pieces.push(
          <a
            href={link[2]}
            target="_blank"
            rel="noreferrer"
            key={`${keyPrefix}-${index}`}
          >
            {link[1]}
          </a>,
        );
      } else {
        pieces.push(token);
      }
    } else if (token.startsWith("`")) {
      pieces.push(<code key={`${keyPrefix}-${index}`}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith("**") || token.startsWith("__")) {
      pieces.push(<strong key={`${keyPrefix}-${index}`}>{token.slice(2, -2)}</strong>);
    } else {
      pieces.push(<em key={`${keyPrefix}-${index}`}>{token.slice(1, -1)}</em>);
    }
    lastIndex = index + token.length;
  }

  if (lastIndex < text.length) pieces.push(text.slice(lastIndex));
  return pieces;
}

function MarkdownContent({
  markdown,
  title,
}: {
  markdown: string;
  title: string;
}) {
  const lines = markdown.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let index = 0;
  let blockKey = 0;
  let skippedTitle = false;
  let skippedIntro = false;

  while (index < lines.length) {
    const line = lines[index].trimEnd();
    const trimmed = line.trim();
    if (!trimmed) {
      index += 1;
      continue;
    }

    const titleHeading = trimmed.match(/^#\s+(.+)$/);
    if (!skippedTitle && titleHeading?.[1].trim() === title) {
      skippedTitle = true;
      index += 1;
      continue;
    }
    skippedTitle = true;

    if (/^##\s+展开\s*$/.test(trimmed)) {
      index += 1;
      continue;
    }

    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (index < lines.length && lines[index].trim().startsWith(">")) {
        quoteLines.push(lines[index].trim().replace(/^>\s?/, ""));
        index += 1;
      }
      const quote = quoteLines.join(" ");
      if (skippedIntro) {
        blocks.push(
          <blockquote key={`block-${blockKey++}`}>
            {renderInlineMarkdown(quote, `quote-${blockKey}`)}
          </blockquote>,
        );
      }
      skippedIntro = true;
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (index < lines.length && /^\s*[-*]\s+/.test(lines[index])) {
        items.push(lines[index].trim().replace(/^[-*]\s+/, ""));
        index += 1;
      }
      blocks.push(
        <ul key={`block-${blockKey++}`}>
          {items.map((item, itemIndex) => (
            <li key={`item-${itemIndex}`}>
              {renderInlineMarkdown(item, `list-${blockKey}-${itemIndex}`)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    const heading = trimmed.match(/^(#{2,6})\s+(.+)$/);
    if (heading) {
      const Heading = heading[1].length > 2 ? "h5" : "h4";
      blocks.push(
        <Heading key={`block-${blockKey++}`}>
          {renderInlineMarkdown(heading[2], `heading-${blockKey}`)}
        </Heading>,
      );
      index += 1;
      continue;
    }

    const paragraphLines: string[] = [];
    while (index < lines.length) {
      const next = lines[index].trim();
      if (!next || /^#{2,6}\s+/.test(next) || next.startsWith(">") || /^[-*]\s+/.test(next)) break;
      paragraphLines.push(next);
      index += 1;
    }
    blocks.push(
      <p key={`block-${blockKey++}`}>
        {renderInlineMarkdown(paragraphLines.join(" "), `paragraph-${blockKey}`)}
      </p>,
    );
  }

  return <div className="knowledge-map-markdown">{blocks}</div>;
}

interface ReaderProps {
  node: GraphNode;
  onSelect: (node: GraphNode) => void;
  onClose: () => void;
}

export function NodeReader({ node, onSelect, onClose }: ReaderProps) {
  const [expanded, setExpanded] = useState(false);
  const connected = neighbors(node);
  return (
    <aside className="kg-reader" aria-label="节点笔记">
      <div className="kg-reader-bar">
        <span><i className="kg-dot" style={{ background: colorFor(node) }} />{node.category}</span>
        <button type="button" className="kg-icon" onClick={onClose} aria-label="关闭笔记" title="关闭笔记 (Esc)"><X /></button>
      </div>
      <div className="kg-reader-content">
        <h3 aria-live="polite">{node.name}</h3>
        <p className="kg-intro">{renderInlineMarkdown(node.description, "summary")}</p>
        <div className="kg-actions">
          <button type="button" className="knowledge-map-expand-button" aria-expanded={expanded}
            aria-controls="knowledge-map-reader" onClick={() => setExpanded(!expanded)}>
            <BookOpen />{expanded ? "收起正文" : "展开正文"}<ChevronDown />
          </button>
          {node.demo && (
            <a href={node.demo} target="_blank" rel="noreferrer">打开交互 demo<ArrowUpRight /></a>
          )}
        </div>
        <div id="knowledge-map-reader" hidden={!expanded}>
          {expanded && <MarkdownContent markdown={node.content} title={node.name} />}
        </div>
        {connected.length > 0 && (
          <div className="kg-neighbors">
            <h4>关联节点 <span>{connected.length}</span></h4>
            {connected.map(({ node: other, relation }) => (
              <button type="button" key={other.id} onClick={() => onSelect(other)}>
                <i className="kg-dot" style={{ background: colorFor(other) }} />
                <span>{other.name}</span><small>{relation}</small><ChevronRight />
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
