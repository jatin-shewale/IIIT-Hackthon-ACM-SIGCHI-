# Mnemo — 10-Minute Pitch Script

**0:00–1:00 — The hook**
"Every AI today has memory modeled after a hard drive. Save, retrieve, delete. But human
memory doesn't work like that — we remember things with emotional weight, memories decay
naturally, and context decides what matters right now. Mnemo is an AI memory system modeled
after that, not after database architecture. And unlike most hackathon demos, everything
I'm about to show you is a real, running product — no API key required, because we built a
full deterministic pipeline so you can evaluate the *system*, not a slide."

**1:00–2:30 — The pipeline demo**
Send a message in the demo account. Show the Live Agent Pipeline Visualizer light up node by
node. "Eight specialized agents, each with one job. Constitution Guard checks this against
your rules before anything else happens. Retrieval finds relevant memories. Context Builder
decides how to use them. Response replies — and returns exactly which memories shaped which
part of the answer. Memory Analyst decides what's newly worth remembering. A Risk Agent
scores it for privacy and safety before you're ever asked to approve it."

**2:30–4:30 — The negotiation demo**
Show a Memory Negotiation Card animate in. "Most AI saves your data silently. Mnemo asks
first — and gives real choices: today only, 7 days, 30 days, or always. That middle ground
is something no AI product offers today."

**4:30–6:00 — Memory Court**
Open the Court tab, challenge a stored memory. "Every inferred memory can be put on trial.
The AI has to show its evidence, its confidence, and at least one alternative reading of the
same conversation. You get to render the verdict — accept, partially accept, or reject."

**6:00–7:30 — The memory graph & shelf**
Show the D3 force graph and the four-type Memory Shelf. "This is the taxonomy — Core,
Contextual, Episodic, Ghost — grounded in Tulving's episodic/semantic distinction and
Nissenbaum's contextual integrity framework. And this graph is your AI's actual mind: every
memory, sized by how often it's used, connected to every conversation it shaped."

**7:30–8:30 — Constitution & dashboards**
Add a rule live: "Never use health memories outside healthcare conversations." Show the
Trust Dashboard. "The Decay Arbiter runs every six hours, independent of whether you're even
using the app, expiring what's outdated and telling you what's creating noise. Your AI's
memory has a health score you can maintain like a garden — and a trust score that tells you
how much of what it knows you actually consented to."

**8:30–9:30 — What's real vs. what's next**
"This whole thing runs today, end to end, on Docker Compose or two terminal windows, with a
mock LLM mode so it works without any API key. Swap in one environment variable and it's
running on a real Claude model instead — same agents, same contracts. Memory Compression,
cross-provider export, and Shared Memory Spaces are scoped and documented as the next
milestones."

**9:30–10:00 — The close**
"We didn't give AI a better memory. We gave users ownership of what their AI remembers.
That's not a feature — that's a different relationship."
