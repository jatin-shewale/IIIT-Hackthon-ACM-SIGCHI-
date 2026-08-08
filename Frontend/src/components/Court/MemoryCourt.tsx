import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Scale, Gavel, ChevronDown, AlertCircle } from "lucide-react";
import { Memory } from "../../types";
import { api } from "../../api/client";

const CONF_BADGE: Record<string, string> = {
  high:   "bg-green-50 text-green-700 border-green-200",
  medium: "bg-amber-50 text-amber-700 border-amber-200",
  low:    "bg-red-50 text-red-600 border-red-200",
};

const VERDICT_META = [
  { v: "accepted",          label: "Accept",            cls: "bg-green-50 text-green-700 border-green-300 hover:bg-green-100" },
  { v: "partially_accepted", label: "Partially accept",  cls: "bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100" },
  { v: "rejected",          label: "Reject",            cls: "bg-red-50 text-red-600 border-red-300 hover:bg-red-100" },
];

export default function MemoryCourt() {
  const [memories, setMemories]   = useState<Memory[]>([]);
  const [cases, setCases]         = useState<Record<string, any>>({});
  const [loading, setLoading]     = useState(true);
  const [expanded, setExpanded]   = useState<string | null>(null);

  useEffect(() => {
    api.listMemories()
      .then((all: Memory[]) => setMemories(all.filter((m) => m.memory_type !== "ghost")))
      .finally(() => setLoading(false));
  }, []);

  const challenge = async (m: Memory) => {
    setCases((p) => ({ ...p, [m.id]: { loading: true } }));
    try {
      const result = await api.challengeMemory(m.id);
      setCases((p) => ({ ...p, [m.id]: result }));
      setExpanded(m.id);
    } catch (e: any) {
      setCases((p) => ({ ...p, [m.id]: { error: e.message } }));
    }
  };

  const verdict = async (m: Memory, v: string) => {
    const c = cases[m.id];
    if (!c?.case_id) return;
    await api.submitVerdict(c.case_id, v);
    setCases((p) => ({ ...p, [m.id]: { ...p[m.id], resolved: v } }));
  };

  return (
    <div className="h-full overflow-y-auto bg-bg-primary">
      <div className="max-w-3xl mx-auto px-6 py-6">
        {/* header */}
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 bg-amber-50 rounded-xl flex items-center justify-center">
            <Scale size={18} className="text-amber-600" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-text-primary">Memory Court</h2>
            <p className="text-xs text-text-secondary">
              Challenge any inferred memory — the AI must show its evidence, confidence, and alternatives.
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {loading && [1,2,3].map((i) => (
            <div key={i} className="h-16 rounded-xl shimmer" />
          ))}

          {!loading && memories.length === 0 && (
            <div className="text-center py-12 text-text-muted">
              <Scale size={28} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No memories to challenge yet.</p>
            </div>
          )}

          {memories.map((m) => {
            const c       = cases[m.id];
            const isOpen  = expanded === m.id && c && !c.loading;
            const CONF    = m.confidence ?? "medium";

            return (
              <div
                key={m.id}
                className="bg-bg-surface border border-border rounded-2xl shadow-card overflow-hidden"
              >
                {/* memory row */}
                <div className="flex items-start gap-3 p-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-text-primary leading-snug">{m.content}</p>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span className="text-[11px] text-text-muted capitalize">{m.memory_type}</span>
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border uppercase tracking-wide ${CONF_BADGE[CONF] ?? ""}`}>
                        {CONF} confidence
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {c?.resolved && (
                      <span className="text-xs text-text-muted flex items-center gap-1">
                        <Gavel size={11} /> {c.resolved.replace("_", " ")}
                      </span>
                    )}
                    {!c && (
                      <button
                        onClick={() => challenge(m)}
                        className="text-xs bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 font-medium rounded-lg px-3 py-1.5 transition-colors"
                      >
                        Challenge
                      </button>
                    )}
                    {c && !c.error && (
                      <button
                        onClick={() => setExpanded(isOpen ? null : m.id)}
                        className="p-1 rounded hover:bg-bg-elevated text-text-muted transition-colors"
                      >
                        <ChevronDown size={15} className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                    )}
                  </div>
                </div>

                {/* loading indicator */}
                {c?.loading && (
                  <div className="px-4 pb-4">
                    <div className="flex items-center gap-2 text-xs text-text-muted">
                      <span className="w-3.5 h-3.5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                      Consulting the court…
                    </div>
                  </div>
                )}

                {/* error */}
                {c?.error && (
                  <div className="px-4 pb-4 flex items-center gap-2 text-xs text-danger">
                    <AlertCircle size={12} /> {c.error}
                  </div>
                )}

                {/* case details */}
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 pt-1 border-t border-border space-y-4">
                        <div>
                          <p className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-1">Why it was inferred</p>
                          <p className="text-sm text-text-secondary leading-relaxed">{c.why_inferred}</p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-2">Alternative interpretations</p>
                          <ul className="space-y-1.5">
                            {c.alternative_interpretations?.map((a: string, i: number) => (
                              <li key={i} className="flex gap-2 text-xs text-text-secondary">
                                <span className="w-4 h-4 rounded-full bg-bg-elevated text-text-muted flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                                  {i + 1}
                                </span>
                                {a}
                              </li>
                            ))}
                          </ul>
                        </div>

                        {!c.resolved && (
                          <div>
                            <p className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-2">Render your verdict</p>
                            <div className="flex flex-wrap gap-2">
                              {VERDICT_META.map(({ v, label, cls }) => (
                                <button
                                  key={v}
                                  onClick={() => verdict(m, v)}
                                  className={`text-xs font-medium border rounded-lg px-3 py-1.5 transition-colors ${cls}`}
                                >
                                  {label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {c.resolved && (
                          <div className="flex items-center gap-2 text-xs text-text-secondary pt-1">
                            <Gavel size={12} className="text-accent" />
                            Verdict: <span className="font-semibold text-text-primary capitalize">{c.resolved.replace("_", " ")}</span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
