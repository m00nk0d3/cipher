# ADR-002: Reuse the shared memory brain

- **Status:** Accepted
- **Date:** 2026-12-22
- **Deciders:** m00nk0d3

## Context

Cipher's defining property is persistent memory: it must remember the user's decisions, preferences, and context across conversations. Re-implementing this from scratch would duplicate a system that already works. The OpenCode agent already ships a complete, proven memory brain — a SQLite-backed store (`brain.db`) with summaries, content, a linked knowledge graph, importance scoring, temporal decay, an auto-capture reflex, proactive retrieval, and a cross-session context bridge.

## Decision

Cipher **reuses the agent's memory brain in full**: the same `brain.db` schema, the same query/capture/retrieval/planning/audit tools, the same context bridge, and the same rules. Cipher adds its own LLM client and chat surface *on top* of this brain; it does not re-invent memory.

## Consequences

### Positive

- **Immediate competence** — Cipher is born with working memory, retrieval, and self-improvement rather than an empty store.
- **Consistency** — the agent and Cipher reason over the same knowledge graph, so context is coherent across both.
- **Lower risk** — the memory layer is already exercised end-to-end.

### Negative / risks

- **Single point of failure** — the agent and Cipher both write to one `brain.db`. A schema break or write conflict affects both.
  - **Mitigation:** the schema is self-healing (`ensureSchema()` creates all tables idempotently on every invocation) and forward-compatible.
- **Consistency requirements** — two consumers must agree on writes (e.g., "task done" vs "task pending").
  - **Mitigation:** importance scoring and temporal decay bias toward the freshest, highest-importance record; the capture reflex consolidates near-duplicate entries.
- **Schema stability** — any future change to the memory schema must remain backward-compatible with data written by the other consumer.
  - **Mitigation:** the schema is treated as a contract; migrations are append-only and additive.

## Alternative considered

- **Separate brains, shared query protocol** — each app keeps its own store and queries a shared index.
  - **Rejected** — added complexity for marginal isolation; the shared brain gives stronger coherence at the cost of a strict-schema discipline that is already in place.
