import { create } from "zustand";
import { AgentEvent, ChatMessage, Memory } from "../types";

interface AppState {
  userId: string | null;
  email: string | null;
  token: string | null;
  login: (token: string, userId: string, email: string) => void;
  logout: () => void;

  activeTab: "chat" | "memory" | "constitution" | "court" | "graph" | "health" | "trust" | "timeline";
  setTab: (t: AppState["activeTab"]) => void;

  conversationId: string | null;
  messages: ChatMessage[];
  setConversationId: (id: string) => void;
  addMessage: (m: ChatMessage) => void;
  setMessages: (m: ChatMessage[]) => void;

  agentEvents: AgentEvent[];
  pushAgentEvent: (e: AgentEvent) => void;
  clearAgentEvents: () => void;

  pendingSuggestions: Memory[];
  setPendingSuggestions: (m: Memory[]) => void;
  removeSuggestion: (id: string) => void;

  auditMode: boolean;
  toggleAuditMode: () => void;
}

export const useStore = create<AppState>((set, get) => ({
  userId: localStorage.getItem("mnemo_user_id"),
  email: localStorage.getItem("mnemo_email"),
  token: localStorage.getItem("mnemo_token"),
  login: (token, userId, email) => {
    localStorage.setItem("mnemo_token", token);
    localStorage.setItem("mnemo_user_id", userId);
    localStorage.setItem("mnemo_email", email);
    set({ token, userId, email });
  },
  logout: () => {
    localStorage.removeItem("mnemo_token");
    localStorage.removeItem("mnemo_user_id");
    localStorage.removeItem("mnemo_email");
    set({ token: null, userId: null, email: null });
  },

  activeTab: "chat",
  setTab: (t) => set({ activeTab: t }),

  conversationId: null,
  messages: [],
  setConversationId: (id) => set({ conversationId: id }),
  addMessage: (m) => set({ messages: [...get().messages, m] }),
  setMessages: (m) => set({ messages: m }),

  agentEvents: [],
  pushAgentEvent: (e) => set({ agentEvents: [...get().agentEvents, e] }),
  clearAgentEvents: () => set({ agentEvents: [] }),

  pendingSuggestions: [],
  setPendingSuggestions: (m) => set({ pendingSuggestions: m }),
  removeSuggestion: (id) => set({ pendingSuggestions: get().pendingSuggestions.filter((s) => s.id !== id) }),

  auditMode: false,
  toggleAuditMode: () => set({ auditMode: !get().auditMode }),
}));
