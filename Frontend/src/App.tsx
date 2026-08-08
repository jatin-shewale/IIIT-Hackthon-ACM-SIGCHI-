import { useEffect, useState } from "react";
import { useStore } from "./store/useStore";
import LandingPage from "./components/Layout/LandingPage";
import Login from "./components/Layout/Login";
import Sidebar from "./components/Layout/Sidebar";
import ChatWindow from "./components/Chat/ChatWindow";
import MemoryShelf from "./components/Memory/MemoryShelf";
import ConstitutionEditor from "./components/Constitution/ConstitutionEditor";
import MemoryCourt from "./components/Court/MemoryCourt";
import MemoryGraph from "./components/Memory/MemoryGraph";
import HealthDashboard from "./components/Memory/HealthDashboard";
import RelationshipTimeline from "./components/Timeline/RelationshipTimeline";

type AppRoute = "landing" | "login" | "app";

export default function App() {
  const { token, activeTab } = useStore();
  const [route, setRoute] = useState<AppRoute>("landing");

  useEffect(() => {
    document.title = "Mnemo — AI Memory, Negotiated";
  }, []);

  // If we just got a token (demo/login), jump straight to app
  useEffect(() => {
    if (token) setRoute("app");
  }, [token]);

  if (route === "landing") {
    return (
      <LandingPage
        onLogin={() => setRoute("login")}
        onDemoSuccess={() => setRoute("app")}
      />
    );
  }

  if (route === "login" || !token) {
    return <Login onBack={() => setRoute("landing")} />;
  }

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-bg-primary">
      <Sidebar />
      <main className="flex-1 min-w-0 overflow-hidden">
        {activeTab === "chat"         && <ChatWindow />}
        {activeTab === "memory"       && <MemoryShelf />}
        {activeTab === "constitution" && <ConstitutionEditor />}
        {activeTab === "court"        && <MemoryCourt />}
        {activeTab === "graph"        && <MemoryGraph />}
        {activeTab === "health"       && <HealthDashboard />}
        {activeTab === "timeline"     && <RelationshipTimeline />}
      </main>
    </div>
  );
}
