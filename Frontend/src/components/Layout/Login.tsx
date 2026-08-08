import { useState } from "react";
import { Brain, Sparkles, ArrowLeft } from "lucide-react";
import { api } from "../../api/client";
import { useStore } from "../../store/useStore";

interface Props {
  onBack: () => void;
}

export default function Login({ onBack }: Props) {
  const { login } = useStore();
  const [mode, setMode]         = useState<"signup" | "login">("login");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [name, setName]         = useState("");
  const [error, setError]       = useState("");
  const [busy, setBusy]         = useState(false);

  const demo = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await api.demoLogin();
      login(res.access_token, res.user_id, res.email);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (!email || !password) return;
    setBusy(true);
    setError("");
    try {
      const res = mode === "signup"
        ? await api.signup(email, password, name)
        : await api.login(email, password);
      login(res.access_token, res.user_id, res.email);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const inputCls =
    "w-full bg-bg-primary border border-border rounded-lg px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-accent focus:shadow-accent transition-all";

  return (
    <div className="min-h-screen w-screen flex items-center justify-center bg-bg-primary px-4">
      <div className="w-full max-w-sm">
        {/* back */}
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs text-text-secondary hover:text-text-primary mb-6 transition-colors"
        >
          <ArrowLeft size={13} /> Back to home
        </button>

        {/* brand */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center mb-3">
            <Brain className="text-accent" size={24} />
          </div>
          <h1 className="text-2xl font-bold text-text-primary">Welcome to Mnemo</h1>
          <p className="text-text-secondary text-sm mt-1">AI memory, negotiated — not assumed.</p>
        </div>

        {/* demo CTA */}
        <button
          onClick={demo}
          disabled={busy}
          className="w-full flex items-center justify-center gap-2 bg-accent hover:bg-accent-hover text-white rounded-xl py-3 mb-5 font-medium text-sm transition-colors disabled:opacity-60 shadow-panel"
        >
          <Sparkles size={15} />
          {busy ? "Loading…" : "Try the demo account"}
        </button>

        {/* divider */}
        <div className="flex items-center gap-3 my-4">
          <div className="flex-1 h-px bg-border" />
          <span className="text-xs text-text-muted font-medium">or</span>
          <div className="flex-1 h-px bg-border" />
        </div>

        {/* toggle tabs */}
        <div className="flex bg-bg-elevated rounded-lg p-1 mb-4">
          {(["login", "signup"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${
                mode === m
                  ? "bg-bg-surface text-text-primary shadow-card"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {m === "login" ? "Sign in" : "Create account"}
            </button>
          ))}
        </div>

        {/* form */}
        <div className="space-y-3">
          {mode === "signup" && (
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className={inputCls}
            />
          )}
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            type="email"
            className={inputCls}
          />
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            type="password"
            className={inputCls}
          />
          {error && (
            <p className="text-xs text-danger bg-danger/5 border border-danger/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          <button
            onClick={submit}
            disabled={busy || !email || !password}
            className="w-full bg-text-primary hover:bg-text-primary/90 text-bg-surface rounded-xl py-3 text-sm font-semibold transition-colors disabled:opacity-50 mt-1"
          >
            {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
}
