import { useState } from "react";
import { motion } from "framer-motion";
import { Brain, ShieldAlert, Check, X, Clock } from "lucide-react";
import { Memory } from "../../types";
import { api } from "../../api/client";
import { useStore } from "../../store/useStore";

const DURATIONS = [
  { label: "Today only", value: 0 },
  { label: "7 days",     value: 7 },
  { label: "30 days",    value: 30 },
  { label: "Always",     value: -1 },
];

const TYPE_LABEL: Record<string, string> = {
  core: "🔴 Core", contextual: "🟡 Contextual", episodic: "🔵 Episodic",
};

export default function MemoryNegotiationCard({ memory, index }: { memory: Memory; index: number }) {
  const { removeSuggestion } = useStore();
  const [duration, setDuration] = useState<number>(memory.memory_type === "core" ? -1 : 30);
  const [resolved, setResolved] = useState<"accepted" | "rejected" | null>(null);
  const [busy, setBusy]         = useState(false);

  const risk    = memory.risk_scores ?? {};
  const maxRisk = Math.max(0, ...Object.values(risk));

  const decide = async (decision: "accepted" | "rejected") => {
    setBusy(true);
    try {
      await api.decideMemory(memory.id, decision, decision === "accepted" ? duration : null);
      setResolved(decision);
      setTimeout(() => removeSuggestion(memory.id), 700);
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: resolved ? 0 : 1, y: resolved ? -8 : 0 }}
      transition={{ type: "spring", stiffness: 280, damping: 24, delay: index * 0.12 }}
      className="bg-bg-surface border border-border rounded-2xl shadow-panel p-4 max-w-md"
    >
      {/* type + header */}
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-xl bg-accent/10 flex items-center justify-center shrink-0 mt-0.5">
          <Brain size={15} className="text-accent" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-semibold text-text-muted">
              {TYPE_LABEL[memory.memory_type] ?? memory.memory_type}
            </span>
          </div>
          <p className="text-sm font-semibold text-text-primary leading-snug">
            "{memory.content}"
          </p>
          <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
            {memory.user_facing_reason}
          </p>

          {/* risk warning */}
          {maxRisk > 0.4 && (
            <div className="flex items-start gap-1.5 mt-2 p-2 bg-warning/10 border border-warning/20 rounded-lg">
              <ShieldAlert size={12} className="text-warning shrink-0 mt-0.5" />
              <p className="text-[11px] text-warning font-medium">
                Risk score {Math.round(maxRisk * 100)}% — review before accepting
              </p>
            </div>
          )}

          {/* constitution flag */}
          {memory.requires_extra_confirmation && (
            <div className="flex items-start gap-1.5 mt-2 p-2 bg-orange-50 border border-orange-200 rounded-lg">
              <ShieldAlert size={12} className="text-orange-500 shrink-0 mt-0.5" />
              <p className="text-[11px] text-orange-600 font-medium">
                Your AI Constitution requires extra confirmation for this
              </p>
            </div>
          )}

          {/* duration picker */}
          {memory.memory_type !== "core" && (
            <div className="mt-3">
              <div className="flex items-center gap-1.5 text-[11px] text-text-muted mb-1.5">
                <Clock size={10} />
                How long should I remember this?
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DURATIONS.map((d) => (
                  <button
                    key={d.value}
                    onClick={() => setDuration(d.value)}
                    className={`
                      text-xs px-2.5 py-1 rounded-full border transition-colors
                      ${duration === d.value
                        ? "border-accent bg-accent/10 text-accent font-medium"
                        : "border-border text-text-secondary hover:border-accent/50 hover:text-text-primary"
                      }
                    `}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* action buttons */}
          <div className="flex gap-2 mt-3">
            <button
              onClick={() => decide("accepted")}
              disabled={busy}
              className="flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold bg-accent hover:bg-accent-hover text-white rounded-xl py-2 transition-colors disabled:opacity-50 shadow-panel"
            >
              <Check size={13} /> Accept
            </button>
            <button
              onClick={() => decide("rejected")}
              disabled={busy}
              className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium bg-bg-elevated hover:bg-bg-hover border border-border text-text-secondary rounded-xl py-2 transition-colors disabled:opacity-50"
            >
              <X size={13} /> Skip
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
