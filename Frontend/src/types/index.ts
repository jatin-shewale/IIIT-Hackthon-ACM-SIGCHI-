export type MemoryType = "core" | "contextual" | "episodic" | "ghost" | "archived";
export type MemoryStatus = "pending" | "accepted" | "rejected" | "partial" | "expired" | "archived" | "ghost";

export interface Memory {
  id: string;
  content: string;
  memory_type: MemoryType;
  confidence: "high" | "medium" | "low";
  user_facing_reason: string;
  status: MemoryStatus;
  expires_at: string | null;
  created_at: string;
  last_used_at: string | null;
  use_count: number;
  emotional_weight: number;
  risk_scores: Record<string, number>;
  tags: string[];
  passport: string;
  requires_extra_confirmation?: boolean;
}

export interface AgentEvent {
  agent: string;
  status: "running" | "complete" | "blocked";
  label?: string;
  found?: number;
  suggestions?: number;
  allowed?: boolean;
  reason?: string;
  memory_suggestions?: Memory[];
  ghost_suggestions?: { content: string; reason: string }[];
  health_report?: any;
  ran_at?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  memory_influence_map?: any[];
  created_at?: string;
}

export interface ConstitutionRule {
  id: string;
  raw_text: string;
  directive_type: string;
  target: string;
  condition: string;
}
