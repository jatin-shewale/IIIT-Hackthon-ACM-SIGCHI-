import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import { Network, X } from "lucide-react";
import { api } from "../../api/client";

const TYPE_COLOR: Record<string, string> = {
  core: "#E53935", contextual: "#F59E0B", episodic: "#3B82F6",
  ghost: "#9CA3AF", archived: "#D1D5DB",
};

export default function MemoryGraph() {
  const svgRef   = useRef<SVGSVGElement | null>(null);
  const wrapRef  = useRef<HTMLDivElement | null>(null);
  const [selected, setSelected] = useState<any>(null);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    (async () => {
      const { nodes, edges } = await api.memoryGraph();
      setLoading(false);
      if (!svgRef.current || !wrapRef.current) return;

      const width  = wrapRef.current.clientWidth;
      const height = wrapRef.current.clientHeight;
      const svg    = d3.select(svgRef.current);
      svg.selectAll("*").remove();

      svg.attr("width", width).attr("height", height);

      const convIds    = Array.from(new Set(edges.map((e: any) => e.target)));
      const graphNodes = [
        ...nodes.map((n: any) => ({ ...n, kind: "memory" })),
        ...convIds.map((id: string) => ({ id, label: "conversation", kind: "conversation", use_count: 0 })),
      ];
      const graphEdges = edges.map((e: any) => ({ source: e.source, target: e.target }));

      const sim = d3
        .forceSimulation(graphNodes as any)
        .force("link",    d3.forceLink(graphEdges as any).id((d: any) => d.id).distance(100))
        .force("charge",  d3.forceManyBody().strength(-200))
        .force("center",  d3.forceCenter(width / 2, height / 2))
        .force("collide", d3.forceCollide(32));

      // container for pan/zoom
      const g   = svg.append("g");
      const zoom = d3.zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.3, 3])
        .on("zoom", (event) => g.attr("transform", event.transform));
      svg.call(zoom as any);

      // edges
      const link = g.append("g")
        .selectAll("line")
        .data(graphEdges)
        .join("line")
        .attr("stroke", "#DDE1EE")
        .attr("stroke-width", 1.5);

      // nodes
      const node = g.append("g")
        .selectAll("circle")
        .data(graphNodes)
        .join("circle")
        .attr("r", (d: any) =>
          d.kind === "conversation" ? 7 : 9 + Math.min(d.use_count || 0, 12) * 1.2
        )
        .attr("fill", (d: any) =>
          d.kind === "conversation" ? "#6366F1" : (TYPE_COLOR[d.type] ?? "#9CA3AF")
        )
        .attr("stroke", "#fff")
        .attr("stroke-width", 2)
        .style("cursor", "pointer")
        .on("click", (_evt, d: any) => setSelected(d))
        .call(
          d3.drag<any, any>()
            .on("start", (event, d) => { if (!event.active) sim.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
            .on("drag",  (event, d) => { d.fx = event.x; d.fy = event.y; })
            .on("end",   (event, d) => { if (!event.active) sim.alphaTarget(0); d.fx = null; d.fy = null; }) as any
        );

      // labels
      const label = g.append("g")
        .selectAll("text")
        .data(graphNodes.filter((n: any) => n.kind === "memory"))
        .join("text")
        .text((d: any) => (d.label ?? "").slice(0, 20))
        .attr("font-size", 9)
        .attr("fill", "#6B7280")
        .attr("dx", 13)
        .attr("dy", 3)
        .style("pointer-events", "none")
        .style("user-select", "none");

      sim.on("tick", () => {
        link
          .attr("x1", (d: any) => d.source.x)
          .attr("y1", (d: any) => d.source.y)
          .attr("x2", (d: any) => d.target.x)
          .attr("y2", (d: any) => d.target.y);
        node.attr("cx", (d: any) => d.x).attr("cy", (d: any) => d.y);
        label.attr("x", (d: any) => d.x).attr("y", (d: any) => d.y);
      });
    })();
  }, []);

  return (
    <div className="h-full flex overflow-hidden bg-bg-primary">
      {/* graph area */}
      <div className="flex-1 flex flex-col overflow-hidden p-5">
        {/* header */}
        <div className="flex items-center gap-3 mb-4 shrink-0">
          <div className="w-8 h-8 bg-indigo-50 rounded-xl flex items-center justify-center">
            <Network size={16} className="text-indigo-600" />
          </div>
          <div>
            <h2 className="text-base font-bold text-text-primary">Memory Provenance Graph</h2>
            <p className="text-xs text-text-secondary">
              Nodes = memories (size = use count, colour = type) · edges = conversations influenced · drag & scroll to explore
            </p>
          </div>
        </div>

        {/* legend */}
        <div className="flex flex-wrap gap-3 mb-3 shrink-0">
          {Object.entries(TYPE_COLOR).map(([k, c]) => (
            <div key={k} className="flex items-center gap-1.5 text-xs text-text-secondary">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: c }} />
              {k}
            </div>
          ))}
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-accent" />
            conversation
          </div>
        </div>

        {/* svg wrapper */}
        <div
          ref={wrapRef}
          className="flex-1 rounded-2xl border border-border bg-bg-surface shadow-card overflow-hidden relative"
        >
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          <svg ref={svgRef} className="w-full h-full" />
        </div>
      </div>

      {/* detail panel */}
      {selected && (
        <div className="w-64 shrink-0 border-l border-border bg-bg-surface p-4 overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-text-primary">Node detail</h3>
            <button
              onClick={() => setSelected(null)}
              className="p-1 rounded hover:bg-bg-elevated text-text-muted"
            >
              <X size={14} />
            </button>
          </div>
          <p className="text-[11px] text-text-muted uppercase tracking-wide mb-1">
            {selected.kind === "conversation" ? "Conversation" : selected.type}
          </p>
          <p className="text-sm text-text-primary leading-relaxed">{selected.label}</p>
          {selected.use_count !== undefined && (
            <p className="text-xs text-text-muted mt-2">Used {selected.use_count} time{selected.use_count !== 1 ? "s" : ""}</p>
          )}
          {selected.confidence && (
            <p className="text-xs text-text-muted mt-1">Confidence: {selected.confidence}</p>
          )}
        </div>
      )}
    </div>
  );
}
