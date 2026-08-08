import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Sparkles, Zap } from "lucide-react";
import { useStore } from "../../store/useStore";
import { api, wsUrl } from "../../api/client";
import AgentPipelineViz from "./AgentPipelineViz";
import MemoryNegotiationCard from "./MemoryNegotiationCard";

export default function ChatWindow() {
  const {
    messages, addMessage,
    conversationId, setConversationId,
    agentEvents, pushAgentEvent, clearAgentEvents,
    pendingSuggestions, setPendingSuggestions,
  } = useStore();

  const [input, setInput]     = useState("");
  const [sending, setSending] = useState(false);
  const wsRef                 = useRef<WebSocket | null>(null);
  const bottomRef             = useRef<HTMLDivElement>(null);
  const textareaRef           = useRef<HTMLTextAreaElement>(null);

  /* WebSocket */
  useEffect(() => {
    const ws = new WebSocket(wsUrl());
    wsRef.current = ws;
    ws.onmessage = (evt) => {
      const data = JSON.parse(evt.data);
      if (data.agent === "pipeline" && data.status === "complete") {
        if (data.memory_suggestions?.length) setPendingSuggestions(data.memory_suggestions);
        return;
      }
      if (data.agent === "decay_arbiter") return;
      pushAgentEvent(data);
    };
    return () => ws.close();
  }, []);

  /* auto-scroll */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, agentEvents, pendingSuggestions]);

  /* textarea auto-resize */
  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 140) + "px";
  };

  const send = async () => {
    if (!input.trim() || sending) return;
    const text = input.trim();
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    setSending(true);
    clearAgentEvents();
    addMessage({ id: `local-${Date.now()}`, role: "user", content: text });
    try {
      const res = await api.sendMessage(text, conversationId || undefined);
      setConversationId(res.conversation_id);
      addMessage({
        id: res.message_id,
        role: "assistant",
        content: res.response,
        memory_influence_map: res.memory_influence_map,
      });
    } catch (e: any) {
      // Check if blocked by constitution
      let msg = `Error: ${e.message}`;
      try {
        const parsed = JSON.parse(e.message.replace(/^\d+ \S+: /, ""));
        if (parsed?.detail?.blocked) {
          msg = `🛡️ Blocked by your AI Constitution: ${parsed.detail.reason}`;
        }
      } catch {}
      addMessage({ id: `err-${Date.now()}`, role: "assistant", content: msg });
    } finally {
      setSending(false);
    }
  };

  const pipelineActive = agentEvents.length > 0;

  return (
    <div className="h-full flex overflow-hidden">

      {/* ── Main chat column ─────────────────────────────── */}
      <div className="flex flex-col flex-1 min-w-0 h-full">

        {/* messages */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {messages.length === 0 && !pipelineActive && (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <div className="w-14 h-14 bg-accent/10 rounded-2xl flex items-center justify-center mb-4">
                <Sparkles className="text-accent" size={26} />
              </div>
              <h2 className="font-semibold text-lg text-text-primary mb-2">Start a conversation</h2>
              <p className="text-sm text-text-secondary max-w-sm leading-relaxed">
                Mnemo retrieves relevant memories, builds context, responds, then proposes
                what's worth remembering — with your consent.
              </p>
              <p className="mt-4 text-xs text-text-muted max-w-xs">
                Try: <span className="text-accent">"I have an interview next week and I'm stressed about it"</span>
              </p>
            </div>
          )}

          {messages.map((m) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`
                  max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed
                  ${m.role === "user"
                    ? "bg-accent text-white rounded-br-sm"
                    : "bg-bg-surface border border-border text-text-primary rounded-bl-sm shadow-card"
                  }
                `}
              >
                {m.content}
                {/* influence map badge */}
                {m.role === "assistant" && m.memory_influence_map && m.memory_influence_map.length > 0 && (
                  <div className="flex items-center gap-1 mt-2 pt-2 border-t border-border">
                    <Zap size={10} className="text-accent" />
                    <span className="text-[10px] text-text-muted">
                      {m.memory_influence_map.length} memor{m.memory_influence_map.length === 1 ? "y" : "ies"} influenced this response
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          ))}

          {/* negotiation cards */}
          <AnimatePresence>
            {pendingSuggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-3 pt-1"
              >
                {pendingSuggestions.map((s, i) => (
                  <MemoryNegotiationCard key={s.id} memory={s} index={i} />
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <div ref={bottomRef} />
        </div>

        {/* input bar */}
        <div className="border-t border-border bg-bg-surface px-4 py-3">
          <div className="flex items-end gap-2 max-w-3xl mx-auto">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInput}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
              }}
              placeholder="Message Mnemo… (Enter to send, Shift+Enter for new line)"
              rows={1}
              className="
                flex-1 resize-none bg-bg-primary border border-border rounded-xl
                px-4 py-3 text-sm text-text-primary placeholder:text-text-muted
                outline-none focus:border-accent focus:shadow-accent
                transition-all leading-relaxed overflow-hidden
              "
            />
            <button
              onClick={send}
              disabled={sending || !input.trim()}
              className="
                h-11 w-11 flex items-center justify-center rounded-xl
                bg-accent hover:bg-accent-hover text-white
                disabled:opacity-40 transition-colors shrink-0
                shadow-panel
              "
            >
              {sending
                ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <Send size={16} />
              }
            </button>
          </div>
        </div>
      </div>

      {/* ── Pipeline panel (right) ────────────────────────── */}
      <AnimatePresence>
        {pipelineActive && (
          <motion.aside
            key="pipeline-panel"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="shrink-0 border-l border-border bg-bg-primary overflow-hidden flex flex-col"
          >
            <div className="p-4 overflow-y-auto flex-1">
              <p className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">
                Live Processing
              </p>
              <AgentPipelineViz />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
