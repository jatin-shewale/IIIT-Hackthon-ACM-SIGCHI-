import { useEffect, useState } from "react";
import { RefreshCw, Ghost, Brain, Clock, Layers } from "lucide-react";
import { Memory } from "../../types";
import { api } from "../../api/client";
import MemoryCard from "./MemoryCard";

const GROUPS: {
  key: Memory["memory_type"];
  label: string;
  desc: string;
  icon: any;
  iconColor: string;
  iconBg: string;
}[] = [
  { key: "core",       label: "Core",       desc: "Who you fundamentally are — never decays",   icon: Brain,  iconColor: "text-memory-core",    iconBg: "bg-red-50"   },
  { key: "contextual", label: "Contextual", desc: "Your current situation — decays over time",   icon: Clock,  iconColor: "text-memory-context", iconBg: "bg-amber-50" },
  { key: "episodic",   label: "Episodic",   desc: "Specific remembered moments",                icon: Layers, iconColor: "text-memory-episode", iconBg: "bg-blue-50"  },
  { key: "ghost",      label: "Ghost",      desc: "Noticed but not stored — promote if useful", icon: Ghost,  iconColor: "text-slate-500",      iconBg: "bg-slate-100"},
];

export default function MemoryShelf() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading]   = useState(true);
  const [filter, setFilter]     = useState<string>("all");

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.listMemories();
      setMemories(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filteredGroups = GROUPS.filter((g) => filter === "all" || filter === g.key);
  const total = memories.length;

  return (
    <div className="h-full overflow-y-auto bg-bg-primary">

      {/* ── Sticky header ─────────────────────────────── */}
      <div className="sticky top-0 z-10 bg-bg-primary/95 backdrop-blur border-b border-border">
        <div className="max-w-6xl mx-auto px-8 py-5 flex items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-text-primary">Memory Shelf</h2>
            <p className="text-sm text-text-secondary mt-0.5">
              {total} {total === 1 ? "memory" : "memories"} stored
            </p>
          </div>

          <div className="ml-auto flex items-center gap-3">
            {/* filter tabs */}
            <div className="flex bg-bg-elevated rounded-xl p-1 border border-border gap-0.5">
              {[{ key: "all", label: "All" }, ...GROUPS.map((g) => ({ key: g.key, label: g.label }))].map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className={`text-sm px-3 py-1.5 rounded-lg transition-colors font-medium ${
                    filter === f.key
                      ? "bg-bg-surface text-text-primary shadow-card"
                      : "text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <button
              onClick={load}
              title="Refresh"
              className="p-2.5 rounded-xl border border-border hover:bg-bg-elevated text-text-secondary hover:text-text-primary transition-colors"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Content — centred, max-width ─────────────── */}
      <div className="max-w-6xl mx-auto px-8 py-8 space-y-10">

        {/* skeleton */}
        {loading && (
          <div className="grid grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-40 rounded-2xl shimmer" />
            ))}
          </div>
        )}

        {!loading && filteredGroups.map((g) => {
          const items = memories.filter((m) => m.memory_type === g.key);
          const Icon  = g.icon;

          return (
            <section key={g.key}>
              {/* section header */}
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-9 h-9 rounded-xl ${g.iconBg} flex items-center justify-center shrink-0`}>
                  <Icon size={17} className={g.iconColor} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-text-primary">
                    {g.label}
                    <span className="ml-2 text-sm text-text-muted font-normal">({items.length})</span>
                  </h3>
                  <p className="text-sm text-text-secondary">{g.desc}</p>
                </div>
              </div>

              {items.length === 0 ? (
                <p className="text-sm text-text-muted italic pl-12">Nothing here yet.</p>
              ) : (
                /* always 2 columns */
                <div className="grid grid-cols-2 gap-6">
                  {items.map((m) => (
                    <MemoryCard key={m.id} memory={m} onChange={load} />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
