import { createFileRoute } from "@tanstack/react-router";
import { KnowledgeGraph } from "@/components/KnowledgeGraph";

export const Route = createFileRoute("/")({
  component: Index,
  validateSearch: (search): { node?: string } => ({
    node: typeof search.node === "string" ? search.node : undefined,
  }),
});

function Index() {
  const { node } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <KnowledgeGraph
      nodeName={node}
      onNavigate={(name) => navigate({
        search: (prev: { node?: string }) => ({ ...prev, node: name }),
        resetScroll: false,
      })}
    />
  );
}
