import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck, Search, Puzzle, MessageCircle, Brain,
  AlertTriangle, CheckCircle2, Loader2, Circle,
} from "lucide-react";
import { useStore } from "../../store/useStore";

const AGENT_META: Record<string, { label: string; icon: any; color: string; bgActive: string; bgDone: string }> = {
  constitution_guard: {
    label: "Constitution Guard", icon: ShieldCheck,
    color: "text-indigo-600", bgActive: "bg-indigo-50 border-indigo-300", bgDone: "bg-green-50 border-green-300",
  },
  memory_retrieval: {
    label: "Memory Retrieval", icon: Search,
    color: "text-sky-600", bgActive: "bg-sky-50 border-sky-300", bgDone: "bg-green-50 border-green-300",
  },
  context_builder: {
    label: "Context Builder", icon: Puzzle,
    color: "text-violet-600", bgActive: "bg-violet-50 border-violet-300", bgDone: "bg-green-50 border-green-300",
  },
  response: {
    label: "Response Agent", icon: MessageCircle,
    color: "text-blue-600", bgActive: "bg-blue-50 border-blue-300", bgDone: "bg-green-50 border-green-300",
  },
  memory_analyst: {
    label: "Memory Analyst", icon: Brain,
    color: "text-purple-600", bgActive: "bg-purple-50 border-purple-300", bgDone: "bg-green-50 border-green-300",
  },
};

const ORDER = [
  "constitution_guard",
  "memory_retrieval",
  "context_builder",
  "response",
  "memory_analyst",
];

export default function AgentPipelineViz() {
  const { agentEvents } = useStore();
  if (!agentEvents.length) return null;

  const statusOf = (agent: string) => {
    const evts = agentEvents.filter((e) => e.agent === agent);
    if (!evts.length) return "idle";
    const last = evts[evts.length - 1];
    if (last.status === "complete" && last.allowed === false) return "blocked";
    return last.status;
  };

  const detailOf = (agent: string) => {
    const evts = agentEvents.filter((e) => e.agent === agent);
    return evts[evts.length - 1] ?? null;
  };

  return (
    <div className="bg-bg-surface border border-border rounded-xl shadow-card overflow-hidden">
      {/* header */}
      <div className="px-4 py-2.5 border-b border-border flex items-center gap-2">
        <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
          Agent Pipeline
        </span>
        <span className="flex-1" />
        {/* overall progress dots */}
        {ORDER.map((k) => {
          const s = statusOf(k);
          return (
            <span
              key={k}
              className={`w-3.5 h-2.5 rounded-full transition-colors ${
                s === "complete" ? "bg-success"
                : s === "running"  ? "bg-accent"
                : s === "blocked"  ? "bg-danger"
                : "bg-border"
              }`}
            />
          );
        })}
      </div>

      {/* agent rows */}
      <div className="divide-y divide-border">
        {ORDER.map((key, idx) => {
          const meta   = AGENT_META[key];
          const Icon   = meta.icon;
          const status = statusOf(key);
          const detail = detailOf(key);
          const isRunning = status === "running";
          const isDone    = status === "complete";
          const isBlocked = status === "blocked";
          const isIdle    = status === "idle";

          return (
            <motion.div
              key={key}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.04 }}
              className={`
                flex items-start gap-3 px-4 py-3 transition-colors
                ${isRunning ? meta.bgActive : isDone ? "bg-green-50/40" : isBlocked ? "bg-red-50/40" : ""}
              `}
            >
              {/* status icon */}
              <div className="mt-0.5 shrink-0">
                {isRunning && (
                  <Loader2 size={15} className={`animate-spin ${meta.color}`} />
                )}
                {isDone && (
                  <CheckCircle2 size={15} className="text-success" />
                )}
                {isBlocked && (
                  <AlertTriangle size={15} className="text-danger" />
                )}
                {isIdle && (
                  <Circle size={15} className="text-text-muted" />
                )}
              </div>

              {/* label + details */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Icon size={13} className={isIdle ? "text-text-muted" : meta.color} />
                  <span className={`text-xs font-medium ${isIdle ? "text-text-muted" : "text-text-primary"}`}>
                    {meta.label}
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  {isRunning && detail?.label && (
                    <motion.p
                      key="running-label"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="text-[11px] text-text-secondary mt-0.5 truncate"
                    >
                      {detail.label}
                    </motion.p>
                  )}

                  {isDone && (
                    <motion.div
                      key="done-details"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex flex-wrap gap-2 mt-0.5"
                    >
                      {detail?.found !== undefined && (
                        <span className="text-[11px] text-text-secondary">
                          {detail.found} memor{detail.found === 1 ? "y" : "ies"} found
                        </span>
                      )}
                      {detail?.suggestions !== undefined && (
                        <span className="text-[11px] text-text-secondary">
                          {detail.suggestions} suggestion{detail.suggestions !== 1 ? "s" : ""}
                        </span>
                      )}
                      {detail?.allowed !== undefined && detail.allowed && (
                        <span className="text-[11px] text-success">Allowed</span>
                      )}
                    </motion.div>
                  )}

                  {isBlocked && (
                    <motion.p
                      key="blocked"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-[11px] text-danger mt-0.5"
                    >
                      {detail?.reason ?? "Blocked by constitution"}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
