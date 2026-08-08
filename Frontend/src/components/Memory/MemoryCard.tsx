import { motion } from "framer-motion";
import { Trash2, Eye, Scale, Clock } from "lucide-react";
import { useState } from "react";
import { Memory } from "../../types";
import { api } from "../../api/client";

const TYPE_STYLES: Record<string, { border: string; badge: string }> = {
  core:       { border: "border-l-memory-core",    badge: "bg-red-50 text-memory-core border-red-200"        },
  contextual: { border: "border-l-memory-context", badge: "bg-amber-50 text-memory-context border-amber-200" },
  episodic:   { border: "border-l-memory-episode", badge: "bg-blue-50 text-memory-episode border-blue-200"   },
  ghost:      { border: "border-l-memory-ghost",   badge: "bg-slate-50 text-slate-500 border-slate-200"      },
  archived:   { border: "border-l-text-muted",     badge: "bg-bg-elevated text-text-muted border-border"     },
};

function decayRatio(expires_at: string | null): number {
  if (!expires_at) return 1;
  const now   = Date.now();
  const exp   = new Date(expires_at).getTime();
  const start = exp - 30 * 86_400_000;
  return Math.max(0, Math.min(1, (exp - now) / (exp - start)));
}

export default function MemoryCard({ memory, onChange }: { memory: Memory; onChange: () => void }) {
  const [impact, setImpact]         = useState<any>(null);
  const [showImpact, setShowImpact] = useState(false);

  const styles  = TYPE_STYLES[memory.memory_type] ?? TYPE_STYLES.archived;
  const ratio   = decayRatio(memory.expires_at);
  const isGhost = memory.memory_type === "ghost";

  const del = async () => {
    const imp = await api.impactSimulator(memory.id, "delete");
    setImpact(imp);
    setShowImpact(true);
  };

  const confirmDelete = async () => {
    await api.deleteMemory(memory.id);
    setShowImpact(false);
    onChange();
  };

  const promote = async () => {
    await api.promoteGhost(memory.id);
    onChange();
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className={`
        bg-bg-surface border border-border border-l-4 ${styles.border}
        rounded-2xl p-7 shadow-card hover:shadow-panel transition-shadow
        min-h-[11rem] flex flex-col justify-between
      `}
    >
      {/* ── content + action ──────────────────────── */}
      <div className="flex items-start justify-between gap-3">
        <p className={`text-lg leading-relaxed flex-1 ${isGhost ? "text-text-muted italic" : "text-text-primary"}`}>
          {memory.content}
        </p>
        <div className="shrink-0 -mt-0.5">
          {isGhost ? (
            <button
              onClick={promote}
              title="Promote to active memory"
              className="p-2 rounded-lg hover:bg-bg-elevated text-text-muted hover:text-accent transition-colors"
            >
              <Eye size={18} />
            </button>
          ) : (
            <button
              onClick={del}
              title="Delete (shows impact preview)"
              className="p-2 rounded-lg hover:bg-bg-elevated text-text-muted hover:text-danger transition-colors"
            >
              <Trash2 size={18} />
            </button>
          )}
        </div>
      </div>

      {/* ── meta row ─────────────────────────────── */}
      <div className="flex items-center gap-2 mt-4 flex-wrap">
        <span className={`text-sm font-bold uppercase tracking-wide px-2.5 py-1 rounded-lg border ${styles.badge}`}>
          {memory.memory_type}
        </span>
        <span className="text-sm text-text-muted">{memory.confidence} confidence</span>
        <span className="text-sm text-text-muted ml-auto">{memory.use_count}× used</span>
      </div>

      {/* ── decay waveform ───────────────────────── */}
      {memory.expires_at && !isGhost && (
        <div className="mt-3">
          <svg width="100%" height="16" viewBox="0 0 200 16" preserveAspectRatio="none">
            <path
              d={`M0,8 Q10,${8 - 6 * ratio} 20,8 T40,8 T60,8 T80,8 T100,8 T120,8 T140,8 T160,8 T180,8 T200,8`}
              stroke={ratio < 0.15 ? "#EF4444" : "#F59E0B"}
              strokeWidth="1.5"
              fill="none"
              opacity={0.3 + ratio * 0.65}
            />
          </svg>
          <div className="flex items-center gap-2 text-sm text-text-muted mt-1.5">
            <Clock size={13} />
            expires {new Date(memory.expires_at).toLocaleDateString()}
          </div>
        </div>
      )}

      {/* ── impact preview ───────────────────────── */}
      {showImpact && impact && (
        <div className="mt-3 p-3 bg-warning/5 border border-warning/20 rounded-xl text-sm space-y-1.5">
          <p className="flex items-center gap-1.5 text-warning font-semibold">
            <Scale size={13} /> Impact preview
          </p>
          <p className="text-text-secondary">
            {impact.responses_that_may_change} past response(s) used this memory
          </p>
          {impact.confidence_reduction && (
            <p className="text-text-muted">{impact.confidence_reduction}</p>
          )}
          <div className="flex gap-4 pt-1">
            <button onClick={confirmDelete} className="text-danger hover:underline font-semibold">
              Confirm delete
            </button>
            <button onClick={() => setShowImpact(false)} className="text-text-secondary hover:underline">
              Cancel
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
