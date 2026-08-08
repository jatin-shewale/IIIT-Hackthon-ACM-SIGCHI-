import { motion } from "framer-motion";
import {
  Brain, ShieldCheck, Scale, Ghost, Zap, Clock, Network,
  ArrowRight, CheckCircle2, Sparkles,
} from "lucide-react";
import { useStore } from "../../store/useStore";
import { api } from "../../api/client";
import { useState } from "react";

interface Props {
  onLogin: () => void;
  onDemoSuccess: () => void;
}

const FEATURES = [
  {
    icon: Brain,
    title: "Negotiated Memory",
    desc: "Every memory is proposed, not assumed. You accept, reject, or set exactly how long it lasts.",
    color: "text-accent",
    bg: "bg-accent/10",
  },
  {
    icon: ShieldCheck,
    title: "AI Constitution",
    desc: "Write plain-English rules — never remember passwords, ask before storing location — enforced on every action.",
    color: "text-indigo-500",
    bg: "bg-indigo-50",
  },
  {
    icon: Scale,
    title: "Memory Court",
    desc: "Challenge any inferred memory. The AI must show its evidence, confidence, and alternative interpretations.",
    color: "text-amber-500",
    bg: "bg-amber-50",
  },
  {
    icon: Ghost,
    title: "Ghost Memories",
    desc: "Things noticed but deliberately not stored — shown transparently, promotable with one click.",
    color: "text-slate-500",
    bg: "bg-slate-100",
  },
  {
    icon: Zap,
    title: "Live Agent Pipeline",
    desc: "Watch all 8 agents work in real time: retrieval, context building, risk scoring, and more.",
    color: "text-emerald-600",
    bg: "bg-emerald-50",
  },
  {
    icon: Clock,
    title: "Natural Decay",
    desc: "Contextual memories expire on a schedule you set. The Decay Arbiter runs independently to keep things healthy.",
    color: "text-orange-500",
    bg: "bg-orange-50",
  },
];

const MEMORY_TYPES = [
  { emoji: "🔴", label: "Core",       desc: "Who you fundamentally are. Never decays." },
  { emoji: "🟡", label: "Contextual", desc: "Current situation. Expires when you say." },
  { emoji: "🔵", label: "Episodic",   desc: "Specific moments. Never used to personalise unless asked." },
  { emoji: "⚫", label: "Ghost",      desc: "Noticed, not stored. Fully transparent." },
];

const AGENTS = [
  "Constitution Guard", "Memory Retrieval", "Context Builder",
  "Response Agent", "Memory Analyst", "Risk Agent", "Decay Arbiter", "Memory Court",
];

const PIPELINE_STEPS = [
  { n: "1", t: "Constitution Guard pre-checks your message",    d: "Your plain-English rules are enforced before anything else runs." },
  { n: "2", t: "Memory Retrieval scores your memory store",     d: "Each stored memory gets a relevance score 0–1 against your message." },
  { n: "3", t: "Context Builder classifies memories",           d: "Direct reference vs silent influence vs avoid — so nothing feels creepy." },
  { n: "4", t: "Response Agent replies with a provenance map",  d: "Every sentence knows which memory shaped it." },
  { n: "5", t: "Memory Analyst proposes what's worth keeping",  d: "Selective — no trivia, no duplicates, typed and confidence-scored." },
  { n: "6", t: "Risk Agent scores each proposal",               d: "Privacy, security, emotional, bias, context-drift — before you're asked." },
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.07, duration: 0.45, ease: "easeOut" },
  }),
};

export default function LandingPage({ onLogin, onDemoSuccess }: Props) {
  const { login } = useStore();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const tryDemo = async () => {
    setBusy(true);
    setErr("");
    try {
      const res = await api.demoLogin();
      login(res.access_token, res.user_id, res.email);
      onDemoSuccess();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary overflow-x-hidden">

      {/* ── Nav ──────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 bg-bg-surface/90 backdrop-blur border-b border-border">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="text-accent" size={22} />
            <span className="font-bold text-lg tracking-tight">Mnemo</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onLogin}
              className="text-sm text-text-secondary hover:text-text-primary transition-colors px-3 py-1.5"
            >
              Sign in
            </button>
            <button
              onClick={tryDemo}
              disabled={busy}
              className="flex items-center gap-1.5 bg-accent hover:bg-accent-hover text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-60"
            >
              <Sparkles size={14} />
              {busy ? "Loading…" : "Try demo"}
            </button>
          </div>
        </div>
      </nav>

      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="relative overflow-hidden px-6 pt-20 pb-24 text-center">
        {/* grid background */}
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "linear-gradient(#DDE1EE 1px,transparent 1px),linear-gradient(90deg,#DDE1EE 1px,transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        <div className="relative max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 bg-accent/10 text-accent text-xs font-semibold px-3 py-1 rounded-full mb-6"
          >
            <Zap size={12} /> ACM SIGCHI HCI Hackathon 2026 · PS06: Negotiating AI Memory
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="text-5xl md:text-6xl font-bold leading-tight tracking-tight mb-5"
          >
            AI memory that<br />
            <span className="text-accent">negotiates</span> with you
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg text-text-secondary max-w-xl mx-auto mb-10 leading-relaxed"
          >
            Not a database with a chat UI on top. Mnemo is a psychological,
            governed memory system — every memory proposed, explained,
            risk-scored, and consented to.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-14"
          >
            <button
              onClick={tryDemo}
              disabled={busy}
              className="flex items-center gap-2 bg-accent hover:bg-accent-hover text-white font-semibold px-7 py-3.5 rounded-xl shadow-panel transition-colors disabled:opacity-60 text-base"
            >
              <Sparkles size={18} />
              {busy ? "Starting…" : "Try the demo account"}
              <ArrowRight size={16} />
            </button>
            <button
              onClick={onLogin}
              className="text-sm text-text-secondary hover:text-text-primary border border-border rounded-xl px-6 py-3.5 transition-colors"
            >
              Sign in to your account
            </button>
          </motion.div>
          {err && <p className="text-danger text-sm -mt-8 mb-6">{err}</p>}

          {/* agent badge row */}
          <div className="flex flex-wrap justify-center gap-2">
            {AGENTS.map((a, i) => (
              <motion.span
                key={a}
                custom={i}
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                className="text-xs font-medium bg-bg-surface border border-border px-3 py-1 rounded-full text-text-secondary shadow-card"
              >
                {a}
              </motion.span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Memory Taxonomy ──────────────────────────────── */}
      <section className="bg-bg-surface border-y border-border px-6 py-14">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-2">Four kinds of memory</h2>
          <p className="text-text-secondary text-center text-sm mb-10">
            Grounded in Tulving's episodic/semantic distinction and Nissenbaum's Contextual Integrity framework.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {MEMORY_TYPES.map((t, i) => (
              <motion.div
                key={t.label}
                custom={i}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className="bg-bg-primary border border-border rounded-xl p-5 text-center shadow-card hover:shadow-panel transition-shadow"
              >
                <div className="text-3xl mb-2">{t.emoji}</div>
                <p className="font-semibold text-sm mb-1">{t.label}</p>
                <p className="text-xs text-text-secondary leading-relaxed">{t.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features grid ────────────────────────────────── */}
      <section id="features" className="px-6 py-16">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-2">Everything implemented, nothing spec'd</h2>
          <p className="text-text-secondary text-center text-sm mb-12">
            Runs fully offline with Ollama/gemma4. Set an API key to switch to Claude — no code changes.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f, i) => {
              const Icon = f.icon;
              return (
                <motion.div
                  key={f.title}
                  custom={i}
                  variants={fadeUp}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  className="bg-bg-surface border border-border rounded-xl p-5 shadow-card hover:shadow-panel transition-shadow"
                >
                  <div className={`w-9 h-9 ${f.bg} ${f.color} rounded-lg flex items-center justify-center mb-3`}>
                    <Icon size={18} />
                  </div>
                  <h3 className="font-semibold text-sm mb-1.5">{f.title}</h3>
                  <p className="text-xs text-text-secondary leading-relaxed">{f.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Pipeline walkthrough ─────────────────────────── */}
      <section className="bg-bg-surface border-y border-border px-6 py-16">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-10">What happens per message</h2>
          <div className="relative pl-8 border-l-2 border-border space-y-8">
            {PIPELINE_STEPS.map((s, i) => (
              <motion.div
                key={s.n}
                custom={i}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className="relative"
              >
                <span className="absolute -left-[41px] top-0 w-7 h-7 rounded-full bg-accent/10 text-accent font-bold text-xs flex items-center justify-center border border-accent/20">
                  {s.n}
                </span>
                <p className="font-semibold text-sm">{s.t}</p>
                <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">{s.d}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────── */}
      <section className="px-6 py-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-xl mx-auto"
        >
          <Brain className="text-accent mx-auto mb-4" size={36} />
          <h2 className="text-3xl font-bold mb-3">Ready to see it work?</h2>
          <p className="text-text-secondary text-sm mb-8 leading-relaxed">
            The demo account is pre-seeded with realistic memories, constitution rules,
            and a populated dashboard. No sign-up, no API key, no empty state.
          </p>
          <button
            onClick={tryDemo}
            disabled={busy}
            className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover text-white font-semibold px-8 py-3.5 rounded-xl shadow-panel transition-colors disabled:opacity-60 text-base"
          >
            <Sparkles size={18} />
            {busy ? "Loading…" : "Launch demo account"}
            <ArrowRight size={16} />
          </button>
          {err && <p className="text-danger text-sm mt-3">{err}</p>}

          <div className="mt-8 flex flex-wrap justify-center gap-5 text-xs text-text-muted">
            {["No API key needed", "Runs locally with Ollama", "Full pipeline live", "Open source"].map((t) => (
              <span key={t} className="flex items-center gap-1.5">
                <CheckCircle2 size={12} className="text-success" /> {t}
              </span>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ── Footer ───────────────────────────────────────── */}
      <footer className="border-t border-border px-6 py-5 flex items-center justify-between text-xs text-text-muted">
        <div className="flex items-center gap-2">
          <Brain size={14} className="text-accent" />
          <span>Mnemo — AI Memory, Negotiated</span>
        </div>
        <span>ACM SIGCHI HCI Hackathon 2026</span>
      </footer>
    </div>
  );
}
