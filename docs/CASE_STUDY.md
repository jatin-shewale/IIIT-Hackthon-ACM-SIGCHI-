# Mnemo — Case Study
### ACM SIGCHI HCI Hackathon 2026 · PS06: Negotiating AI Memory

---

## 1. Problem framing

Every mainstream AI assistant today treats memory as a database operation happening to the
user, not with them. Preferences get inferred silently; there's no visibility into what's
stored, no granularity in how long something is kept, and no mechanism to challenge a wrong
inference. The result is a familiar anxiety: *"what does this thing think it knows about
me?"* — with no way to find out short of asking and hoping the answer is honest.

This isn't hypothetical. Research on algorithmic transparency and user trust in personalized
systems consistently finds that opacity — not personalization itself — is what erodes trust
(Nissenbaum's contextual integrity work is the clearest articulation: privacy violations
happen when information flows outside the norms of the context it was shared in, not merely
when information is used). Binary, silent AI memory violates contextual integrity by
default: it strips context and duration from everything it stores.

## 2. Design process

We started from three blunt questions, asked as if we were the user:
1. *What does it remember about me right now?* — most systems can't answer this cleanly.
2. *Why does it think that?* — almost never explained.
3. *Can I say "yes, but only for two weeks"?* — never offered; it's forever-or-nothing.

Those three questions became the three product pillars: **Shelf** (what), **Court** (why),
**Negotiation** (how long). Everything else in the system — the agent pipeline, the
Constitution, the dashboards — exists in service of making those three questions answerable
in real time, inside the product, not in a privacy policy nobody reads.

Design principles that fell out of this:
- **No silent writes.** Every memory that isn't a Ghost was, at some point, explicitly
  negotiated — visible in the Negotiation Card, logged in the Timeline.
- **Duration is a first-class input**, not a binary. "30 days" is a different answer than
  "forever," and the interface has to make that choice as easy as clicking a button.
- **Explanation is not optional post-hoc UI** — it's a structural output of the agent
  pipeline itself (`memory_influence_map`, `retrieval_reasoning`), not a separate
  summarization step bolted on after the fact.

## 3. The four-type taxonomy

Grounded in Endel Tulving's (1972) distinction between **episodic** memory (specific,
autobiographical events) and **semantic** memory (general facts abstracted from experience),
extended with Nissenbaum's (2004) insight that appropriate information flow depends on
context and norms, not just content:

| Type | Maps to | Decay behavior | Personalization use |
|---|---|---|---|
| **Core** | Semantic, identity-level | Never | Always available |
| **Contextual** | Semantic, situational | User-set duration | Available while active |
| **Episodic** | Tulving's episodic memory | Never auto-deleted, but never auto-surfaced | Only on explicit recall |
| **Ghost** | Below the storage threshold | N/A (not stored) | None until promoted |

This is a genuine mismatch with how every current AI memory feature works: most systems
collapse everything into a flat, undifferentiated preference store. Treating episodic memory
as fundamentally *not for personalization unless asked* is the taxonomy's sharpest claim —
it directly prevents the "it brought up something I told it once, out of context" failure
mode that makes AI memory feel invasive rather than helpful.

## 4. Architecture & agent rationale

A single-model "remember everything, retrieve by vibes" approach can't produce the
guarantees this product needs — you can't audit a monolithic call, and you can't cleanly
insert a governance checkpoint into the middle of one model's forward pass. Splitting into
eight single-purpose agents makes every governance property an explicit, callable,
independently-testable step in a pipeline rather than an emergent property of one large
prompt:

- **Constitution Guard runs first**, before retrieval even happens, because a rule like
  "never remember passwords" should block the *storage* path outright — a downstream
  agent filtering the output only helps if the blocking behavior actually sits upstream
  of the write. In this implementation it's called both as a pre-flight check on the
  turn and again per individual memory suggestion.
- **Retrieval and Context Building are split** because "is this memory relevant" and "how
  should this memory be used" are different questions with different failure modes —
  conflating them is how systems end up either dumping irrelevant context (mentioning a
  sensitive Ghost-tier fact) or under-using relevant context (never surfacing a Core
  memory because it didn't keyword-match).
- **Response is the only agent that talks to the user**, and it returns a
  `memory_influence_map`, not just text — this is the raw material Audit Mode and Memory
  Replay render, without needing a second pass to reverse-engineer what happened.
- **Memory Analyst and Risk Agent are separate** so that "is this worth remembering" (a
  usefulness judgment) never gets to skip "is this safe to store" (a harm judgment) — a
  suggestion has to clear both before a Negotiation Card is ever shown.
- **Decay Arbiter runs on a schedule, not on request**, because memory that only changes
  when you're looking at it doesn't feel alive — it feels static with a UI over it. Running
  independently (APScheduler in this build; Celery beat in production) is what makes
  expiry, renewal suggestions, and health scoring actually mean something.

## 5. Interface design

- **Three-panel-adjacent layout via tabs** (Chat / Shelf / Constitution / Court / Graph /
  Dashboards / Timeline) rather than a fixed three-pane desktop layout, so the product
  degrades gracefully to mobile widths without a second, separate mobile design.
- **The Agent Pipeline Visualizer** exists because "trust the black box" is exactly the
  failure mode this whole product is trying to fix — showing the five request-time agents
  running, in order, with their actual outputs (found N memories, blocked/allowed,
  N suggestions) turns the pipeline from a marketing claim into something the user
  watches happen.
- **Negotiation Cards use a spring entrance** (Framer Motion, stiffness 300 / damping 25)
  deliberately tuned to feel like something arriving for your attention, not a modal
  interrupting you — cards are dismissible without a decision, and undecided suggestions
  simply remain queryable via the Memory Shelf's "pending" state rather than forcing a choice.
- **Memory Court's alternative-interpretations list** is the single UI element most
  directly answering "why does it think that" — every challengeable memory can produce at
  least two plausible alternative readings of the same evidence, which is the honest
  answer to how confident inference actually is.

## 6. Evaluation

**Heuristic evaluation against Nielsen's 10 principles** (selected, most relevant):
- *Visibility of system status* — the Pipeline Visualizer and WebSocket-streamed agent
  events directly address this; the user always knows whether the system is retrieving,
  building context, or analyzing.
- *User control and freedom* — every memory has a delete path with an Impact Simulator
  preview before the irreversible action, and Court verdicts can be revised.
- *Recognition rather than recall* — the Memory Shelf shows what's stored grouped by type,
  rather than requiring the user to remember what they might have told the AI.
- *Help users recognize, diagnose, and recover from errors* — the Memory Court exists
  specifically for this: a wrong inference is diagnosable (why was it inferred, how
  confident) and recoverable (reject / partially accept / modify).

**GDPR readiness**: every memory carries a full audit trail (`AuditLog`), deletion is a
real destructive operation with a required impact preview, and Article 17 (Right to
Erasure) maps directly onto the delete endpoint plus the Timeline's permanent record of
that the deletion occurred (without retaining the deleted content itself in the log).

**Accessibility**: all interactive elements are native `button`/`input` elements (no
custom click-handlers on non-interactive divs), color is never the sole signal for memory
type (each card also has a text label), and the color palette maintains AA-level contrast
against the near-black background for primary text.

**Limitations, honestly**: retrieval and risk-scoring quality depend entirely on the
underlying LLM in production mode (the mock mode is keyword-based and intentionally
simple — it exists to make the *pipeline and governance* auditable without an API key, not
to demonstrate retrieval quality). A real deployment needs semantic embedding-based
retrieval rather than the LLM re-reading the full memory list on every turn, which the
architecture already anticipates (`tags: TEXT[]` on the Memory model is scoped for this)
but does not yet implement.

## Future work

Memory Compression (merging duplicate/near-duplicate memories into one with supporting
evidence), the Memory Marketplace export (Open Memory Format / encrypted backup, so users
own their governed memory independent of any one AI provider), Shared Memory Spaces
(family/team memory with per-contributor permissions), and Memory Sandbox (test
hypothetical memory states without committing them) are all scoped in the original design
brief and are the natural next milestones once the core negotiation loop above is validated
with real users.
