const BASE = "/api";

function getToken() {
  return localStorage.getItem("mnemo_token") || "";
}

async function request(path: string, options: RequestInit = {}) {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${res.status} ${res.statusText}: ${text}`);
  }
  const ct = res.headers.get("content-type") || "";
  return ct.includes("application/json") ? res.json() : res.text();
}

export const api = {
  demoLogin: () => request("/auth/demo", { method: "POST" }),
  signup: (email: string, password: string, display_name: string) =>
    request("/auth/signup", { method: "POST", body: JSON.stringify({ email, password, display_name }) }),
  login: (email: string, password: string) =>
    request("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),

  sendMessage: (message: string, conversation_id?: string) =>
    request("/chat", { method: "POST", body: JSON.stringify({ message, conversation_id }) }),
  getHistory: (conversationId: string) => request(`/chat/${conversationId}/history`),
  getAuditReplay: (conversationId: string) => request(`/chat/${conversationId}/audit`),
  listConversations: () => request("/chat/conversations"),

  listMemories: (params: { memory_type?: string; passport?: string } = {}) => {
    const qs = new URLSearchParams(params as any).toString();
    return request(`/memory${qs ? `?${qs}` : ""}`);
  },
  listPending: () => request("/memory/pending"),
  decideMemory: (memory_id: string, decision: string, duration_days?: number | null) =>
    request("/memory/decision", { method: "POST", body: JSON.stringify({ memory_id, decision, duration_days }) }),
  promoteGhost: (memoryId: string) => request(`/memory/${memoryId}/promote`, { method: "POST" }),
  updateMemory: (memoryId: string, payload: any) =>
    request(`/memory/${memoryId}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteMemory: (memoryId: string) => request(`/memory/${memoryId}`, { method: "DELETE" }),
  impactSimulator: (memoryId: string, action: string) => request(`/memory/${memoryId}/impact?action=${action}`),
  memoryGraph: () => request("/memory/graph/data"),
  healthDashboard: () => request("/memory/health/dashboard"),
  trustDashboard: () => request("/memory/trust/dashboard"),
  timeline: () => request("/memory/timeline"),
  passports: () => request("/memory/passports"),

  listRules: () => request("/constitution"),
  addRule: (raw_text: string) => request("/constitution", { method: "POST", body: JSON.stringify({ raw_text }) }),
  deleteRule: (ruleId: string) => request(`/constitution/${ruleId}`, { method: "DELETE" }),

  challengeMemory: (memoryId: string) => request(`/court/${memoryId}/challenge`, { method: "POST" }),
  submitVerdict: (caseId: string, verdict: string, note = "") =>
    request(`/court/${caseId}/verdict?verdict=${verdict}&note=${encodeURIComponent(note)}`, { method: "POST" }),
  listCases: () => request("/court"),
};

export function wsUrl(): string {
  const token = getToken();
  const proto = window.location.protocol === "https:" ? "wss" : "ws";
  return `${proto}://${window.location.host}/ws/${token}`;
}
