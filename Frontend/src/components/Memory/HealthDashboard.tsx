import { useEffect, useState } from "react";
import { Activity, ShieldCheck, Eye, RotateCcw, TrendingUp, AlertTriangle } from "lucide-react";
import { api } from "../../api/client";

const TYPE_COLOR: Record<string, string> = {
  core: "#E53935", contextual: "#F59E0B", episodic: "#3B82F6", ghost: "#9CA3AF",
};
const TYPE_LABEL: Record<string, string> = {
  core: "Core", contextual: "Contextual", episodic: "Episodic", ghost: "Ghost",
};

function Donut({ data }: { data: Record<string, number> }) {
  const total = Object.values(data).reduce((a, b) => a + b, 0) || 1;
  const R = 38, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <svg width={110} height={110} viewBox="0 0 110 110">
      <circle r={R} cx={55} cy={55} fill="none" stroke="#EEF0F6" strokeWidth={14} />
      <g transform="translate(55,55) rotate(-90)">
        {Object.entries(data).map(([k, v]) => {
          if (!v) return null;
          const frac = v / total;
          const dash = frac * C;
          const el = (
            <circle
              key={k} r={R} fill="none"
              stroke={TYPE_COLOR[k] ?? "#ccc"}
              strokeWidth={14}
              strokeDasharray={`${dash} ${C - dash}`}
              strokeDashoffset={-acc}
              strokeLinecap="round"
            />
          );
          acc += dash;
          return el;
        })}
      </g>
      <text x="55" y="52" textAnchor="middle" fontSize="20" fill="#1E1F2E" fontWeight="700">{total}</text>
      <text x="55" y="65" textAnchor="middle" fontSize="9" fill="#9CA3AF">memories</text>
    </svg>
  );
}

function Metric({ label, value, suffix = "", highlight = false, icon: Icon }: {
  label: string; value: number | string; suffix?: string; highlight?: boolean; icon?: any;
}) {
  return (
    <div className={`bg-bg-surface border rounded-xl p-4 shadow-card ${highlight ? "border-accent/30 bg-accent/5" : "border-border"}`}>
      <div className="flex items-center gap-1.5 mb-1.5">
        {Icon && <Icon size={12} className={highlight ? "text-accent" : "text-text-muted"} />}
        <p className="text-xs text-text-secondary">{label}</p>
      </div>
      <p className={`text-2xl font-bold ${highlight ? "text-accent" : "text-text-primary"}`}>
        {value}<span className="text-sm font-normal text-text-muted ml-0.5">{suffix}</span>
      </p>
    </div>
  );
}

export default function HealthDashboard() {
  const [health, setHealth] = useState<any>(null);
  const [trust, setTrust]   = useState<any>(null);

  useEffect(() => {
    api.healthDashboard().then(setHealth);
    api.trustDashboard().then(setTrust);
  }, []);

  if (!health || !trust) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-text-secondary">Loading dashboards…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto bg-bg-primary">
      <div className="max-w-5xl mx-auto px-6 py-6 space-y-10">

        {/* ── Memory Health ─────────────────────────────── */}
        <section>
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-8 h-8 bg-accent/10 rounded-xl flex items-center justify-center">
              <Activity size={16} className="text-accent" />
            </div>
            <div>
              <h2 className="text-base font-bold text-text-primary">Memory Health</h2>
              <p className="text-xs text-text-secondary">Overview of your memory store</p>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-6">
            {/* donut + legend */}
            <div className="bg-bg-surface border border-border rounded-2xl shadow-card p-5 flex items-center gap-5 shrink-0">
              <Donut data={health.by_type ?? {}} />
              <div className="space-y-2">
                {Object.entries(health.by_type ?? {}).map(([k, v]: any) => (
                  <div key={k} className="flex items-center gap-2 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: TYPE_COLOR[k] ?? "#ccc" }} />
                    <span className="text-text-secondary">{TYPE_LABEL[k] ?? k}</span>
                    <span className="font-semibold text-text-primary ml-auto">{v}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* metric grid */}
            <div className="flex-1 grid grid-cols-2 lg:grid-cols-3 gap-3">
              <Metric label="Health Score"   value={health.health_score}          suffix="/100" highlight icon={TrendingUp} />
              <Metric label="Expiring Soon"  value={health.expiring_soon?.length ?? 0}          icon={AlertTriangle} />
              <Metric label="Never Used"     value={health.never_used?.length ?? 0}             icon={Eye} />
            </div>
          </div>

          <div className="mt-4 bg-accent/5 border border-accent/20 rounded-xl p-3.5 flex items-start gap-2.5">
            <RotateCcw size={14} className="text-accent shrink-0 mt-0.5" />
            <p className="text-sm text-text-secondary">{health.recommendation}</p>
          </div>
        </section>

        <div className="h-px bg-border" />

        {/* ── AI Trust ──────────────────────────────────── */}
        <section>
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-8 h-8 bg-indigo-50 rounded-xl flex items-center justify-center">
              <ShieldCheck size={16} className="text-indigo-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-text-primary">AI Trust Dashboard</h2>
              <p className="text-xs text-text-secondary">Transparency, consent, and personalization metrics</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Metric label="Transparency"         value={trust.transparency_score}         suffix="/100" highlight />
            <Metric label="Consent Score"         value={trust.consent_score}              suffix="%" />
            <Metric label="Personalisation accuracy" value={trust.personalization_accuracy} suffix="%" />
            <Metric label="Negotiation acceptance" value={trust.negotiation_acceptance_rate} suffix="%" />
            <Metric label="Forgotten ratio"       value={trust.forgotten_memory_ratio}    suffix="%" />
            <Metric label="Unauth. inferences"    value={trust.unauthorized_inference_attempts} />
            <Metric label="Override frequency"    value={trust.user_override_frequency} />
            <Metric label="Ghost memories"        value={trust.ghost_memories_noticed} />
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs text-text-secondary bg-bg-surface border border-border rounded-xl px-4 py-3">
            <Eye size={13} className="text-accent" />
            Sensitive data exposure risk:
            <span className="font-semibold text-success ml-1">{trust.sensitive_data_exposure_risk}</span>
          </div>
        </section>

      </div>
    </div>
  );
}
