import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, ShieldCheck, Sparkles, ChevronRight, Info } from "lucide-react";
import { ConstitutionRule } from "../../types";
import { api } from "../../api/client";

const EXAMPLES = [
  "Never remember my passwords or login credentials.",
  "Always ask before storing my location.",
  "Delete interview-related memories after 7 days.",
  "Never infer my political beliefs.",
  "Never use health-related memories outside of healthcare conversations.",
  "Forget everything I say after midnight.",
  "Never share memories across work and personal contexts.",
];

const DIRECTIVE_META: Record<string, { label: string; color: string; bg: string }> = {
  never_store:         { label: "Never Store",        color: "text-danger",   bg: "bg-red-50 border-danger/20" },
  ask_before_storing:  { label: "Ask First",          color: "text-warning",  bg: "bg-amber-50 border-warning/20" },
  auto_expire:         { label: "Auto Expire",        color: "text-sky-600",  bg: "bg-sky-50 border-sky-200" },
  never_infer:         { label: "Never Infer",        color: "text-orange-600", bg: "bg-orange-50 border-orange-200" },
  context_restriction: { label: "Context Restricted", color: "text-violet-600", bg: "bg-violet-50 border-violet-200" },
  time_restriction:    { label: "Time Restricted",    color: "text-indigo-600", bg: "bg-indigo-50 border-indigo-200" },
  allowed:             { label: "Allowed",            color: "text-success",  bg: "bg-green-50 border-green-200" },
};

function DirectiveBadge({ type }: { type: string }) {
  const meta = DIRECTIVE_META[type] ?? { label: type.replace(/_/g, " "), color: "text-text-secondary", bg: "bg-bg-elevated border-border" };
  return (
    <span className={`inline-flex items-center text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded border ${meta.bg} ${meta.color}`}>
      {meta.label}
    </span>
  );
}

export default function ConstitutionEditor() {
  const [rules, setRules]     = useState<ConstitutionRule[]>([]);
  const [text, setText]       = useState("");
  const [adding, setAdding]   = useState(false);
  const [error, setError]     = useState("");

  const load = async () => setRules(await api.listRules());
  useEffect(() => { load(); }, []);

  const add = async (t: string) => {
    if (!t.trim()) return;
    setAdding(true);
    setError("");
    try {
      await api.addRule(t.trim());
      setText("");
      await load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setAdding(false);
    }
  };

  const remove = async (id: string) => {
    await api.deleteRule(id);
    load();
  };

  const inputCls =
    "w-full bg-bg-primary border border-border rounded-xl px-4 py-3 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-accent focus:shadow-accent transition-all";

  return (
    <div className="h-full flex overflow-hidden">

      {/* ── Main editor area ─────────────────────────────── */}
      <div className="flex-1 min-w-0 overflow-y-auto p-6">
        <div className="max-w-2xl mx-auto">

          {/* header */}
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 bg-accent/10 rounded-xl flex items-center justify-center">
              <ShieldCheck className="text-accent" size={18} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-text-primary">Your AI Constitution</h2>
              <p className="text-xs text-text-secondary">
                Write rules in plain English — the Constitution Guard enforces them on every memory action.
              </p>
            </div>
          </div>

          {/* how it works callout */}
          <div className="mt-5 mb-6 bg-accent/5 border border-accent/20 rounded-xl p-4 flex gap-3">
            <Info size={15} className="text-accent shrink-0 mt-0.5" />
            <div className="text-xs text-text-secondary leading-relaxed space-y-1">
              <p><strong className="text-text-primary">Natural language — no syntax to learn.</strong> Write how you'd tell a friend.</p>
              <p>The AI parses your rule into a structured directive (type, target, condition) and enforces it before any memory is stored, retrieved, or inferred.</p>
              <p>Every agent in the pipeline checks your constitution before acting.</p>
            </div>
          </div>

          {/* input */}
          <div className="flex gap-2 mb-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); add(text); } }}
              placeholder='e.g. "Never store anything I say about my family." or "Ask before remembering my location."'
              rows={2}
              className={`${inputCls} resize-none flex-1`}
            />
            <button
              onClick={() => add(text)}
              disabled={adding || !text.trim()}
              className="self-stretch px-4 bg-accent hover:bg-accent-hover text-white rounded-xl font-medium text-sm flex items-center gap-1.5 disabled:opacity-50 transition-colors whitespace-nowrap shadow-panel"
            >
              {adding ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <><Plus size={15} /> Add rule</>
              )}
            </button>
          </div>
          {error && (
            <p className="text-xs text-danger bg-danger/5 border border-danger/20 rounded-lg px-3 py-2 mb-3">
              {error}
            </p>
          )}

          {/* example chips */}
          <div className="mb-6">
            <p className="text-xs text-text-muted mb-2 font-medium">Quick examples — click to add:</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  onClick={() => add(ex)}
                  className="text-[11px] px-2.5 py-1 rounded-full border border-border text-text-secondary hover:border-accent hover:text-accent hover:bg-accent/5 transition-colors"
                >
                  + {ex}
                </button>
              ))}
            </div>
          </div>

          {/* rule list */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-text-primary">
                Active rules
                <span className="ml-1.5 text-text-muted font-normal">({rules.length})</span>
              </h3>
            </div>

            {rules.length === 0 && (
              <div className="text-center py-12 text-text-muted">
                <ShieldCheck size={28} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">No rules yet.</p>
                <p className="text-xs mt-1">Add one above to start governing your AI's memory.</p>
              </div>
            )}

            <div className="space-y-2">
              <AnimatePresence initial={false}>
                {rules.map((r) => (
                  <motion.div
                    key={r.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="bg-bg-surface border border-border rounded-xl p-4 flex gap-3 shadow-card hover:shadow-panel transition-shadow"
                  >
                    <div className="flex-1 min-w-0">
                      {/* raw natural language text */}
                      <p className="text-sm text-text-primary font-medium leading-relaxed">
                        "{r.raw_text}"
                      </p>

                      {/* parsed directive */}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <DirectiveBadge type={r.directive_type} />
                        {r.target && (
                          <span className="text-[10px] text-text-muted bg-bg-elevated border border-border px-2 py-0.5 rounded">
                            target: <span className="text-text-secondary font-medium">{r.target}</span>
                          </span>
                        )}
                        {r.condition && (
                          <span className="text-[10px] text-text-muted bg-bg-elevated border border-border px-2 py-0.5 rounded">
                            when: <span className="text-text-secondary font-medium">{r.condition}</span>
                          </span>
                        )}
                      </div>

                      {/* enforcement note */}
                      <p className="text-[11px] text-text-muted mt-2 flex items-center gap-1">
                        <ChevronRight size={10} className="text-accent" />
                        Enforced pre-flight on every memory action
                      </p>
                    </div>

                    <button
                      onClick={() => remove(r.id)}
                      title="Remove rule"
                      className="text-text-muted hover:text-danger transition-colors shrink-0 mt-0.5"
                    >
                      <Trash2 size={14} />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* ── Right info panel ─────────────────────────────── */}
      <aside className="w-72 shrink-0 border-l border-border bg-bg-surface overflow-y-auto p-5 hidden lg:block">
        <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-4">How directives work</h3>
        <div className="space-y-3">
          {Object.entries(DIRECTIVE_META).map(([key, meta]) => (
            <div key={key} className="flex items-start gap-2.5">
              <span className={`mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded border ${meta.bg} ${meta.color} shrink-0`}>
                {meta.label}
              </span>
              <p className="text-xs text-text-secondary leading-relaxed">
                {key === "never_store"         && "Memory will never be stored, no matter what."}
                {key === "ask_before_storing"  && "A confirmation prompt is shown before storing."}
                {key === "auto_expire"         && "Memory expires after the specified duration."}
                {key === "never_infer"         && "AI will not infer this type of information."}
                {key === "context_restriction" && "Memory can only be used in matching contexts."}
                {key === "time_restriction"    && "Rule applies only during specified time windows."}
                {key === "allowed"             && "Explicitly permits an action, overriding defaults."}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-5 border-t border-border">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles size={13} className="text-accent" />
            <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider">AI-parsed</h3>
          </div>
          <p className="text-xs text-text-secondary leading-relaxed">
            Your plain-English rule is parsed into a structured directive by the LLM.
            The directive type, target, and condition are extracted automatically —
            you never need to learn a rule syntax.
          </p>
        </div>
      </aside>
    </div>
  );
}
