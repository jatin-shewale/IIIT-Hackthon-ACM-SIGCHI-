import { Brain, MessageSquare, Ghost, ShieldCheck, Scale, Network, Activity, Clock, LogOut, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useStore } from "../../store/useStore";

const TABS: { key: any; label: string; icon: any; badge?: string }[] = [
  { key: "chat",         label: "Chat",          icon: MessageSquare },
  { key: "memory",       label: "Memory Shelf",  icon: Ghost },
  { key: "constitution", label: "Constitution",   icon: ShieldCheck },
  { key: "court",        label: "Memory Court",  icon: Scale },
  { key: "graph",        label: "Memory Graph",  icon: Network },
  { key: "health",       label: "Dashboards",    icon: Activity },
  { key: "timeline",     label: "Timeline",      icon: Clock },
];

export default function Sidebar() {
  const { activeTab, setTab, logout, email } = useStore();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`
        flex flex-col h-full bg-bg-surface border-r border-border
        transition-all duration-200 shrink-0
        ${collapsed ? "w-20" : "w-80"}
      `}
    >
      {/* Logo */}
      <div className={`flex items-center gap-3.5 h-14 px-4 border-b border-border shrink-0 ${collapsed ? "justify-center" : ""}`}>
        <Brain className="text-accent shrink-0" size={20} />
        {!collapsed && (
          <span className="font-bold text-base tracking-tight text-text-primary truncate">Mnemo</span>
        )}
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              title={collapsed ? t.label : undefined}
              className={`
                w-full flex items-center gap-3 px-2.5 py-2.5 rounded-lg text-sm
                transition-colors text-left group relative
                ${active
                  ? "bg-accent/10 text-accent font-medium"
                  : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
                }
                ${collapsed ? "justify-center" : ""}
              `}
            >
              <Icon size={17} className="shrink-0" />
              {!collapsed && <span className="truncate">{t.label}</span>}
              {/* tooltip when collapsed */}
              {collapsed && (
                <span className="
                  pointer-events-none absolute left-full ml-2 whitespace-nowrap
                  bg-text-primary text-bg-surface text-xs px-2 py-1 rounded-md
                  opacity-0 group-hover:opacity-100 transition-opacity z-50
                ">
                  {t.label}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-border px-2 py-3 space-y-1 shrink-0">
        {/* Email */}
        {!collapsed && email && (
          <p className="text-[11px] text-text-muted px-2.5 truncate mb-1">{email}</p>
        )}

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed((c) => !c)}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`
            w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm
            text-text-secondary hover:bg-bg-elevated hover:text-text-primary transition-colors
            ${collapsed ? "justify-center" : ""}
          `}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          {!collapsed && <span>Collapse</span>}
        </button>

        {/* Logout */}
        <button
          onClick={logout}
          title="Log out"
          className={`
            w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm
            text-text-secondary hover:bg-red-50 hover:text-danger transition-colors
            ${collapsed ? "justify-center" : ""}
          `}
        >
          <LogOut size={16} className="shrink-0" />
          {!collapsed && <span>Log out</span>}
        </button>
      </div>
    </aside>
  );
}
