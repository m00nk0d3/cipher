# ADR-004: Chat-first interface

- **Status:** Accepted
- **Date:** 2026-12-22
- **Deciders:** m00nk0d3

## Context

Cipher's primary surface should be approachable and natural. The user wants a ChatGPT-style conversation experience — type a question, get an answer, with streaming. Secondary surfaces (files, notes, settings, memory) are supporting, not primary. The interface must feel like talking to a person, not configuring a system.

## Decision

Build a **chat-first** interface as the primary surface, with supporting panels for files, notes, settings, and memory:

- **Chat UI** — ChatGPT-style conversation with streaming responses, message history, and an input for natural questions.
- **Settings/Persona** — configure the persona, model, and preferences.
- **Files/Notes explorer** — browse and query the user's notes and project context.
- **Memory view** — inspect what Cipher remembers and the knowledge graph.

## Consequences

- **Approachability** — the lowest-friction entry point; the user talks to Cipher like a person.
- **Streaming** — responses stream token-by-token via the LLM client, reducing perceived latency.
- **Context surfacing** — the memory view makes Cipher's recall transparent and inspectable, building trust.
- **Separation of concerns** — the chat surface is thin; all intelligence lives in the main process (orchestrator, tools, LLM client, memory). The renderer is a view, never the source of truth.
