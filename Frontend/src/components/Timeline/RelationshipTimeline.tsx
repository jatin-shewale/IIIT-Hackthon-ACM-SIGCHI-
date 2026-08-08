import { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Clock, RefreshCw, Brain, CheckCircle2, XCircle, AlertTriangle,
  Trash2, Pencil, ShieldCheck, Eye, Scale, Zap, Filter, Search,
} from "lucide-react";
import { api } from "../../api/client";

// ── Event metadata ────────────────────────────────────────────────────────────

interface EventMeta {
  label:      string;
  color:      string;       // dot / accent colour (hex)
  textColor:  string;       // tailwind text class
  bgColor:    string;       // tailwind bg class for pill
  borderColor:string;       // tailwind border class for pill
  icon:       React.FC<{ size?: number; className?: string }>;
  category:   "memory" | "constitution" | "court" | "system";
}

const EVENT_META: Record<string, EventMeta> = {
  memory_requested:     { label: "Memory Requested",     color: "#6366F1", textColor: "text-indigo-600",  bgColor: "bg-indigo-50",  borderColor: "border-indigo-200", icon: Brain,        category: "memory"       },
  memory_accepted:      { label: "Memory Accepted",      color: "#22C55E", textColor: "text-green-600",   bgColor: "bg-green-50",   borderColor: "border-green-200",  icon: CheckCircle2, category: "memory"       },
  memory_rejected:      { label: "Memory Rejected",      color: "#EF4444", textColor: "text-red-500",     bgColor: "bg-red-50",     borderColor: "border-red-200",    icon: XCircle,      category: "memory"       },
  memory_expired:       { label: "Memory Expired",       color: "#F59E0B", textColor: "text-amber-600",   bgColor: "bg-amber-50",   borderColor: "border-amber-200",  icon: Clock,        category: "memory"       },
  memory_deleted:       { label: "Memory Deleted",       color: "#EF4444", textColor: "text-red-500",     bgColor: "bg-red-50",     borderColor: "border-red-200",    icon: Trash2,       category: "memory"       },
  memory_edited:        { label: "Memory Edited",        color: "#3B82F6", textColor: "text-blue-600",    bgColor: "bg-blue-50",    borderColor: "border-blue-200",   icon: Pencil,       category: "memory"       },
  ghost_promoted:       { label: "Ghost Promoted",       color: "#3B82F6", textColor: "text-blue-600",    bgColor: "bg-blue-50",    borderColor: "border-blue-200",   icon: Eye,          category: "memory"       },
  constitution_updated: { label: "Constitution Updated", color: "#6366F1", textColor: "text-indigo-600",  bgColor: "bg-indigo-50",  borderColor: "border-indigo-200", icon: ShieldCheck,  category: "constitution" },
  privacy_warning:      { label: "Privacy Warning",      color: "#F59E0B", textColor: "text-amber-600",   bgColor: "bg-amber-50",   borderColor: "border-amber-200",  icon: AlertTriangle,category: "constitution" },
  court_verdict:        { label: "Court Verdict",        color: "#8B5CF6", textColor: "text-violet-600",  bgColor: "bg-violet-50",  borderColor: "border-violet-200", icon: Scale,        category: "court"        },
  decay_run:            { label: "Decay Run",            color: "#9CA3AF", textColor: "text-slate-500",   bgColor: "bg-slate-50",   borderColor: "border-slate-200",  icon: Zap,          category: "system"       },
};

function getMeta(type: string): EventMeta {
  return EVENT_META[type] ?? {
    label:       type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    color:       "#9CA3AF",
    textColor:   "text-slate-500",
    bgColor:     "bg-slate-50",
    borderColor: "border-slate-200",
    icon:        Clock,
    category:    "system",
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function groupByDate(events: any[]): [string, any[]][] {
  const map = new Map<string, any[]>();
  for (const e of events) {
    const key = formatDate(e.created_at);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(e);
  }
  return Array.from(map.entries());
}

// ── Stat pill ─────────────────────────────────────────────────────────────────

function StatPill({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex flex-col items-center bg-bg-surface border border-border rounded-2xl px-5 py-3 shadow-card min-w-[90px]">
      <span className="text-2xl font-bold" style={{ color }}>{value}</span>
      <span className="text-xs text-text-muted mt-0.5 text-center leading-tight">{label}</span>
    </div>
  );
}

// ── Category filter tabs ──────────────────────────────────────────────────────

const CATEGORIES = [
  { key: "all",          label: "All" },
  { key: "memory",       label: "Memory" },
  { key: "constitution", label: "Constitution" },
  { key: "court",        label: "Court" },
  { key: "system",       label: "System" },
] as const;

type CategoryKey = typeof CATEGORIES[number]["key"];

// ── Main component ────────────────────────────────────────────────────────────

export default function RelationshipTimeline() {
  const [events, setEvents]     = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [category, setCategory] = useState<CategoryKey>("all");
  const [search, setSearch]     = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try { setEvents(await api.timeline()); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  // ── Stats ──────────────────────────────────────────────────────────────────
  const stats = useMemo(() => ({
    accepted:  events.filter((e) => e.event_type === "memory_accepted").length,
    rejected:  events.filter((e) => e.event_type === "memory_rejected").length,
    expired:   events.filter((e) => e.event_type === "memory_expired").length,
    total:     events.length,
  }), [events]);

  // ── Filtered + grouped ────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    return events.filter((e) => {
      const meta = getMeta(e.event_type);
      if (category !== "all" && meta.category !== category) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          meta.label.toLowerCase().includes(q) ||
          (e.content ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [events, category, search]);

  const groups = useMemo(() => groupByDate(filtered), [filtered]);

  return (
    <div className="h-full overflow-y-auto bg-bg-primary">
      <div className="max-w-3xl mx-auto px-6 py-8">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-indigo-50 rounded-2xl flex items-center justify-center shadow-card">
              <Clock size={22} className="text-indigo-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-text-primary">Relationship Timeline</h2>
              <p className="text-sm text-text-secondary mt-0.5">
                Every memory event between you and your AI
              </p>
            </div>
          </div>
          <button
            onClick={load}
            title="Refresh"
            className="p-2.5 rounded-xl border border-border hover:bg-bg-elevated text-text-secondary hover:text-text-primary transition-colors shadow-card"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>

        {/* ── Stats row ───────────────────────────────────────────────────── */}
        {!loading && events.length > 0 && (
          <div className="flex gap-3 mb-8 flex-wrap">
            <StatPill label="Total events"    value={stats.total}    color="#6366F1" />
            <StatPill label="Accepted"        value={stats.accepted} color="#22C55E" />
            <StatPill label="Rejected"        value={stats.rejected} color="#EF4444" />
            <StatPill label="Expired"         value={stats.expired}  color="#F59E0B" />
          </div>
        )}

        {/* ── Controls ────────────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          {/* search */}
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events or memory content…"
              className="w-full pl-9 pr-4 py-2.5 bg-bg-surface border border-border rounded-xl text-sm placeholder:text-text-muted text-text-primary outline-none focus:border-accent transition-colors shadow-card"
            />
          </div>
          {/* category filter */}
          <div className="flex bg-bg-elevated rounded-xl p-1 border border-border gap-0.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                onClick={() => setCategory(c.key)}
                className={`text-sm px-3 py-1.5 rounded-lg transition-colors font-medium whitespace-nowrap ${
                  category === c.key
                    ? "bg-bg-surface text-text-primary shadow-card"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Loading skeletons ────────────────────────────────────────────── */}
        {loading && (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-20 rounded-2xl shimmer" />
            ))}
          </div>
        )}

        {/* ── Empty ───────────────────────────────────────────────────────── */}
        {!loading && filtered.length === 0 && (
          <div className="text-center py-20">
            <div className="w-14 h-14 bg-bg-elevated rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Clock size={26} className="text-text-muted opacity-40" />
            </div>
            <p className="text-base font-medium text-text-secondary">
              {events.length === 0 ? "No events yet — start a conversation." : "No events match your filter."}
            </p>
          </div>
        )}

        {/* ── Timeline ────────────────────────────────────────────────────── */}
        {!loading && groups.map(([date, dayEvents]) => (
          <div key={date} className="mb-10">

            {/* date divider */}
            <div className="flex items-center gap-3 mb-5">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs font-semibold text-text-muted uppercase tracking-widest px-2">
                {date}
              </span>
              <div className="h-px flex-1 bg-border" />
            </div>

            {/* events for this day */}
            <div className="relative">
              {/* vertical spine */}
              <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-border rounded-full" />

              <div className="space-y-3 pl-14">
                {dayEvents.map((e, i) => {
                  const meta    = getMeta(e.event_type);
                  const Icon    = meta.icon;
                  const isOpen  = expanded === e.id;

                  return (
                    <motion.div
                      key={e.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.02, duration: 0.25 }}
                      className="relative"
                    >
                      {/* dot + icon on the spine */}
                      <div
                        className="absolute -left-[38px] top-4 w-8 h-8 rounded-xl flex items-center justify-center border-2 border-bg-primary shadow-card"
                        style={{ background: meta.color }}
                      >
                        <Icon size={14} className="text-white" />
                      </div>

                      {/* card */}
                      <button
                        onClick={() => setExpanded(isOpen ? null : e.id)}
                        className="w-full text-left"
                      >
                        <div className={`
                          bg-bg-surface border rounded-2xl px-5 py-4 shadow-card
                          hover:shadow-panel transition-all
                          ${isOpen ? "border-accent/30 bg-accent/5" : "border-border"}
                        `}>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5 flex-1 min-w-0">
                              {/* category pill */}
                              <span className={`
                                shrink-0 text-xs font-semibold px-2.5 py-0.5 rounded-full border
                                ${meta.bgColor} ${meta.textColor} ${meta.borderColor}
                              `}>
                                {meta.label}
                              </span>
                            </div>
                            {/* time */}
                            <time className="text-sm text-text-muted shrink-0 font-medium tabular-nums">
                              {formatTime(e.created_at)}
                            </time>
                          </div>

                          {/* content preview */}
                          {e.content && (
                            <p className={`text-sm text-text-secondary mt-2 leading-relaxed ${isOpen ? "" : "line-clamp-1"}`}>
                              "{e.content}"
                            </p>
                          )}

                          {/* expanded details */}
                          <AnimatePresence>
                            {isOpen && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.18 }}
                                className="overflow-hidden"
                              >
                                <div className="mt-3 pt-3 border-t border-border/60 grid grid-cols-2 gap-3 text-xs text-text-muted">
                                  <div>
                                    <span className="font-semibold text-text-secondary block mb-0.5">Event type</span>
                                    <code className="text-xs bg-bg-elevated px-1.5 py-0.5 rounded text-text-secondary">
                                      {e.event_type}
                                    </code>
                                  </div>
                                  <div>
                                    <span className="font-semibold text-text-secondary block mb-0.5">Timestamp</span>
                                    <span>{new Date(e.created_at).toLocaleString()}</span>
                                  </div>
                                  {e.memory_type && (
                                    <div>
                                      <span className="font-semibold text-text-secondary block mb-0.5">Memory type</span>
                                      <span className="capitalize">{e.memory_type}</span>
                                    </div>
                                  )}
                                  {e.confidence && (
                                    <div>
                                      <span className="font-semibold text-text-secondary block mb-0.5">Confidence</span>
                                      <span className="capitalize">{e.confidence}</span>
                                    </div>
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </button>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}

      </div>
    </div>
  );
}
