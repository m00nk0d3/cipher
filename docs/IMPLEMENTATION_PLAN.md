# Cipher Implementation Plan

> **Status:** Draft — source of truth for the build.
>
> This document turns the five decision records and the architecture overview
> into an ordered, issue-ready implementation plan. It is written to map
> **1:1 onto GitHub Epics and Issues**: each numbered sub-issue below is one
> GitHub issue, each Epic is one GitHub Epic. The ADRs remain the architecture
> source of truth; this plan is the execution translation of them.
>
> Reference:
> - [ADR-001 — Stack and model selection](../docs/ADRs/ADR-001-stack-and-model.md)
> - [ADR-002 — Reuse the shared memory brain](../docs/ADRs/ADR-002-memory-brain-reuse.md)
> - [ADR-003 — Persona and response rules](../docs/ADRs/ADR-003-persona-and-rules.md)
> - [ADR-004 — Chat-first interface](../docs/ADRs/ADR-004-chat-first-interface.md)
> - [ADR-005 — Local-first and privacy](../docs/ADRs/ADR-005-local-first-and-privacy.md)
> - [ARCHITECTURE.md](./ARCHITECTURE.md)

---

## 1. Goal

Cipher is a local, personal AI assistant — same brain, same rules, same persona
as the OpenCode agent — that runs entirely on the user's machine with no cloud
dependencies. Cipher productizes the agent's own architecture: it reuses the
shared memory brain in full, applies the identical pro-bro persona, and runs the
same Ornith 1.5 9B model through LM Studio, wrapped in a ChatGPT-style chat
surface.

The current code is an intentional **scaffold**: the ADRs are the blueprint and
the TypeScript is a placeholder shell. This plan builds the shell into a working
product, one atomic, well-documented sub-issue at a time.

## 2. Design principles

| Principle | Description |
| --- | --- |
| Same brain | Reuses the agent's `brain.db` memory system in full. |
| Same rules | Applies the identical pro-bro persona and professional-output hard-rule. |
| Same model | Runs Ornith 1.5 9B via LM Studio. |
| Local-first | No cloud, no API keys, no data egress. |
| Chat-first | A natural, ChatGPT-style conversation as the primary surface. |
| Broad access | Reads the user's notes, projects, and machine context. |

## 3. Ownership boundaries

| Layer | Responsibility |
| --- | --- |
| Cipher (this repo) | Chat surface, settings, files/notes explorer, memory view, IPC bridge, orchestrator, persona engine, LLM client |
| Shared brain (agent repo) | `brain.db`, query/capture/retrieval/planning/audit tools, context bridge |
| LM Studio | Local model host; inference endpoint for Ornith 1.5 9B |
| Electron / OS | Windowing, packaging, user-level runtime provisioning |

Cipher never calls a cloud model, never sends the user's data off the machine,
and never writes outside a user-scoped directory.

## 4. Non-goals for the first release

- Real-time (push) updates from the model or the shared brain. Integration is
  polled with short, bounded intervals; live sockets are explicitly out of scope.
- Remote sync of `brain.db`. Memory is local only.
- Direct agent launchers. Cipher talks to the model, not to coding agents.
- Multi-model fallback to a cloud provider. The local model is always the path.
- System-wide changes. No modification of the system Python or system packages.

## 5. Architecture overview

```text
Presentation layer — Renderer
  ├─ Chat UI        ChatGPT-style conversation, streaming, history
  ├─ Settings       Persona, model, preferences
  ├─ Files/Notes    Explorer over the user's notes and project context
  └─ Memory view    What Cipher remembers, including the knowledge graph

Preload / contextBridge (secure IPC, tool access control)

Application layer — Main process
  ├─ Orchestrator   Sessions, routing, memory injection/retrieval, tool routing
  ├─ Persona engine Bro/pro rules applied to every response
  ├─ Tools          File read/write, system, notes, memory ops
  └─ LLM client     LM Studio + Ornith 1.5 9B, streaming, tool-calling

Memory — the shared BRAIN
  ├─ brain.db        SQLite: memories, links, tasks
  ├─ memory tools    query / capture / retrieval / plan / audit
  └─ context_bridge  cross-session sync
```

```text
User input → Orchestrator → [retrieve memories] → LLM client (Ornith)
        → [apply persona] → [enforce output rule] → Renderer
```

---

## 6. Epics and sub-issues

> Each `[#N]` is one GitHub issue. Each Epic is one GitHub Epic.
> Dependencies are listed per sub-issue. A sub-issue is **complete** only when
> its Acceptance Criteria are met and its tests pass.

### Epic 1 — Foundations & build hygiene

Purpose: make the project build and test cleanly before any feature logic is
added. The scaffold is missing files the build references, has drifted test
dependencies, and has no `node_modules`. This Epic removes every blocker so the
first feature slice compiles against real ground.

| # | Sub-issue | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| 1.1 | Install dependencies | Install the pinned dev/runtime dependency tree (`npm ci`), so all build inputs are present and version-pinned. | `npm ci` completes with exit 0; no `npx`-installed drift. |
| 1.2 | Pin test tooling | Align `vitest` (and its config imports) with the pinned version so the test harness loads without pulling a newer major. | `npx vitest --version` matches `package.json`; config loads with no `UNRESOLVED_IMPORT`. |
| 1.3 | Add missing main entry | Create `src/main/index.html` referenced by `electron.vite.config.ts` (`main.rollupOptions.input.index`). | `electron-vite build:main` resolves the entry and emits `out/main/index.html`. |
| 1.4 | Add missing tools module | Create `src/main/tools.ts` providing `registerChat`, `registerMemory`, `registerTools` exports consumed by `orchestrator.ts`. | `tsc --noEmit` on `src/main` resolves `./tools`; no unresolved import. |
| 1.5 | Typecheck the codebase | Run `tsc --noEmit` across renderer, preload, and main; resolve type errors introduced by the scaffold. | `tsc --noEmit` exits 0. |
| 1.6 | Establish the test baseline | Ensure `npm test` (`vitest run`) executes the existing suite and reports a green pass/fail with no dependency drift. | `npm test` runs and completes with a deterministic exit code. |

**Dependencies:** (none — this is the unblock)

---

### Epic 2 — Local LLM client

Purpose: the only genuinely new module. A local-only client that talks to LM
Studio, selects the Ornith 1.5 9B model, streams responses, and supports the
tool-calling loop. Every capability here is bounded to local inference; there is
no fallback to a cloud endpoint.

| # | Sub-issue | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| 2.1 | LM Studio client core | Implement an HTTP client for the LM Studio API (`/v1` OpenAI-compatible chat endpoint) with configurable base URL, timeout, and retry-with-backoff. | Client lists models via `/v1/models` and errors cleanly when LM Studio is unreachable. |
| 2.2 | Model selection & config | Expose model selection (default `ornith-1.5-9b`) and configurable server settings (base URL, GPU/CUDA acceleration) through a typed config object. | Default model is `ornith-1.5-9b`; a custom base URL is applied without code changes. |
| 2.3 | Streaming chat request | Implement `chat(messages)` that streams token-by-token from LM Studio, yielding partial content as it arrives. | A chat request returns streamed chunks; the concatenated output equals the full response. |
| 2.4 | Tool-calling loop | Implement the tool-calling protocol: after the model returns tool calls, Cipher invokes each tool and feeds the results back as tool messages until the model produces a final answer. | Given a tool call, the tool result is injected and the loop terminates with a non-tool final message. |
| 2.5 | Offline / degraded state | Detect LM Studio unavailability and surface a clear, graceful degraded message instead of throwing an unhandled error. | When LM Studio is down, `chat()` resolves to a degraded message rather than rejecting. |
| 2.6 | Local-only guarantee | Assert no request leaves the machine: no external hosts, no credentials, no egress. Document and enforce at the client boundary. | Client makes requests to the local LM Studio base URL only; no outbound network calls are made. |
| 2.7 | Unit tests | Cover streaming, model selection, tool-calling injection, and degraded-state handling using recorded fixtures (no live model). | All client tests pass with offline fixtures; no network is required. |

**Dependencies:** Epic 1 (1.4 — `tools.ts` home for the client).

**Local-model considerations:** inference latency and hardware requirements
depend on the host machine; streaming reduces perceived latency; GPU/CUDA
acceleration is honored when available. The client must degrade gracefully when
the local model is unavailable rather than fall back to the cloud.

---

### Epic 3 — Orchestrator

Purpose: session management and turn routing. The orchestrator is the router:
it retrieves memories, calls the LLM client with context and tools, applies the
persona engine, enforces the output rule, and returns the response. Currently it
is a stub returning a hardcoded greeting.

| # | Sub-issue | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| 3.1 | Replace response stub | Replace the hardcoded `generateResponse` with a real routing pipeline: retrieve → build prompt (context + tools) → LLM client → persona → enforce → return. | `generateResponse` no longer returns the greeting; it returns a streamed, persona-applied response. |
| 3.2 | Memory injection | Inject retrieved memories into the prompt so prior decisions and preferences influence responses. | A query about a remembered decision includes that memory in the prompt. |
| 3.3 | Wire the LLM client | Have the orchestrator call the LM Studio client (Epic 2) for inference. | `cipher:send` invokes the local LLM client and returns its streamed result. |
| 3.4 | Tool routing | Route tool calls from the model to the correct tool handler (read-file, memory search, …). | A model tool call is dispatched to the matching registered tool. |
| 3.5 | Session state | Maintain per-session message history and injected context so multi-turn conversations retain continuity. | A second message in a session sees the first message's content. |
| 3.6 | IPC binding | Bind the `cipher:send` IPC handler to the real routing pipeline (currently returns the stub). | `cipher:send` returns an orchestrated response, not the greeting. |

**Dependencies:** Epic 2 (2.3, 2.4) for the LLM client and tool-calling loop.

---

### Epic 4 — Shared memory brain bridge

Purpose: adapt the shared brain (`brain.db`) to Cipher's Electron IPC surface.
Cipher reuses the brain in full; this Epic wires the two typed adapters
(`searchMemory`, `capture`) to the real query/capture/retrieval tools instead of
their empty stubs.

| # | Sub-issue | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| 4.1 | Implement searchMemory | Route `searchMemory` to the shared brain retrieval (surface/query) so it returns relevant memories with summary, content, importance, timestamp. | `searchMemory("…")` returns the brain's relevant memories; empty query returns no error. |
| 4.2 | Implement capture | Route `capture` to the shared brain capture so notable events are persisted and an id is returned. | `capture(summary, content)` persists a memory and returns its id. |
| 4.3 | Retrieval scoring | Apply importance scoring and temporal decay so the freshest, highest-importance records rank above stale ones. | A stale low-importance record ranks below a fresh high-importance one. |
| 4.4 | Consistency on write | Ensure a "task done"/"task pending" write is consistent across the two consumers (Cipher and the agent) via importance/decay bias. | Concurrent writes converge toward the freshest, highest-importance record. |
| 4.5 | Schema stability | Treat the schema as a contract; any change is append-only and backward-compatible with data written by the other consumer. | Adding a new column does not break reads of pre-existing rows. |
| 4.6 | Unit tests | Cover retrieval ranking, capture id return, and the empty-query path using a fixture or in-memory brain. | Tests pass without touching the shared production `brain.db`. |

**Dependencies:** Epic 1 (1.4 — `tools.ts` home), shared brain tools (agent repo).

---

### Epic 5 — Persona engine

Purpose: enforce the bro-in-chat / lead-engineer-in-output split on every
response. The rules are already defined (shared brain persona); this Epic makes
the persona engine **apply** them programmatically and **enforce** the no-slang /
no-joke rule for any code, commit, PR, or documentation artifact.

| # | Sub-issue | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| 5.1 | Persona prompt injection | Inject the persona definition into the prompt before generation so the model adopts the bro/pro voice. | The generated persona string is present in the prompt sent to the model. |
| 5.2 | Mode transition | Make the chat/pro boundary instant and boundary-driven: professional output the moment code/commit/PR/doc work is touched. | A request to write code triggers the professional mode for that output. |
| 5.3 | Output enforcement gate | Validate output against the no-slang/no-joke/no-roast rule for code/doc artifacts; reject and rewrite on violation. | A code artifact containing slang is flagged and corrected before it is returned. |
| 5.4 | Chat-mode shaping | Shape chat responses to be warm, witty, and informal (bro/dude/man, light sarcasm) without ever leaking into code output. | A casual question returns an informal response; a code task returns professional output. |
| 5.5 | Unit tests | Cover mode detection, the enforcement gate, and the injection string against fixture inputs. | The gate rejects a sample slang-laden code block and passes a clean one. |

**Dependencies:** Epic 2 (persona prompt is part of the client turn), Epic 3 (applied to the response path).

---

### Epic 6 — Chat-first interface

Purpose: the primary surface — a ChatGPT-style conversation with streaming,
message history, and a natural-language input. The renderer is a thin view; all
intelligence lives in the main process.

| # | Sub-issue | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| 6.1 | Streaming send | Send a user message to `cipher:send` and stream the assistant's response into the chat bubble token-by-token. | Sending a message streams the response; the bubble updates as tokens arrive. |
| 6.2 | Message history | Persist and render the conversation (user + assistant messages) with stable ids. | The history shows every sent message and its response in order. |
| 6.3 | Input bar | Provide a text input with Enter-to-send (Shift+Enter for newline) and a disabled Send button during streaming. | Enter sends; Shift+Enter inserts a newline; the button reflects loading state. |
| 6.4 | Error handling | Render a graceful error bubble when sending fails (e.g., degraded LLM state) instead of crashing. | A failed send shows an error message in the chat rather than an exception. |
| 6.5 | Ready handshake | Listen for `cipher:ready` and initialize the UI (auto-scroll, enable input). | The UI activates only after the main process signals ready. |
| 6.6 | Styles | Provide a clean, dark, ChatGPT-like layout (header, chat column, input bar). | The rendered UI matches the intended chat-first appearance. |

**Dependencies:** Epic 3 (3.6 IPC binding), Epic 1 (preload types).

---

### Epic 7 — Supporting surfaces

Purpose: the secondary panels — Settings/Persona, Files/Notes explorer, and
Memory/knowledge-graph view. Each is supporting, not primary.

| # | Sub-issue | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| 7.1 | Settings/Persona panel | Configure the persona and preferences; render the persona definition and its effect. | The user can edit the persona string and see it applied. |
| 7.2 | Model selection panel | Select the local model and LM Studio settings from the UI. | The user can change the base URL / model and it takes effect. |
| 7.3 | Files/Notes explorer | Browse and query the user's notes and project context through the IPC `readFile`/search channels. | The user can open and read a note/project file from the panel. |
| 7.4 | Memory view | Inspect what Cipher remembers, including the knowledge graph. | The panel lists memories and shows link relationships. |
| 7.5 | IPC channels | Define and expose `cipher:search-memory` and `cipher:read-file` (and any supporting channels) through the preload bridge. | Each channel is exposed on `cipherApi` with the documented signature. |
| 7.6 | Preload bridge | Expose the typed API on `window.cipherApi` with context isolation and tool access control. | `window.cipherApi` exposes the documented methods only. |

**Dependencies:** Epic 4 (4.1, 4.5), Epic 1 (preload types), preload bridge.

---

### Epic 8 — Runtime provisioning & packaging

Purpose: the local, `sudo`-free, user-scoped runtime and cross-platform packaging.
Cipher manages its own Python runtime in a user directory and provisions it with
`uv`, without modifying the system Python.

| # | Sub-issue | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| 8.1 | User-scoped Python runtime | Provision a managed Python 3.12 in a user directory (`~/.local/share/cipher/…`) via `uv`, without touching system Python. | A user-scoped Python is installed under the user directory. |
| 8.2 | No-sudo installer | Provide a user-level installer that does not require `sudo` or system writes. | Installation completes without `sudo`; no system directories are written. |
| 8.3 | electron-builder assets | Produce checksummed AppImage/Debian assets for Linux and installers for Windows. | `npm run dist` produces platform-specific, checksummed assets. |
| 8.4 | Postinstall app deps | Run `electron-builder install-app-deps` on install so native/runtime deps are present. | Installing the app runs the postinstall and resolves app deps. |
| 8.5 | Offline resilience | Cipher starts and runs with no network; local inference and local memory are available offline. | Cipher runs fully offline; no bootstrapping step requires the network. |

**Dependencies:** Epic 2 (local model host), ADR-005.

---

### Epic 9 — Testing & quality gates

Purpose: a deterministic, green test suite and a quality gate that runs before
any release. Tests must be offline — no live model, no shared production
`brain.db`.

| # | Sub-issue | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| 9.1 | Expand test coverage | Add unit tests for the orchestrator routing, persona enforcement gate, tools, and memory bridge (Epic 3, 5, 4). | New tests pass with fixtures; no network or shared DB required. |
| 9.2 | Typecheck gate | Make `tsc --noEmit` a required check on the build/test path. | The typecheck runs green on every build. |
| 9.3 | Pre-release smoke test | Verify the packaged app boots, the chat handshake fires, and a sample turn streams a response. | The packaged app performs one successful streamed turn. |

**Dependencies:** all preceding epics.

---

## 7. Execution order

```
Epic 1 (foundations)
  → Epic 2 (LLM client)        [independent of 3–8, blocks the client]
  → Epic 3 (orchestrator)      [depends on 2]
  → Epic 4 (memory bridge)     [independent; needed by 7]
  → Epic 5 (persona engine)    [applied to the orchestrator response path]
  → Epic 6 (chat interface)    [depends on 3, 7.6]
  → Epic 7 (supporting surfaces) [depends on 4, preload]
  → Epic 8 (runtime & packaging) [depends on 2]
  → Epic 9 (testing & quality)  [depends on all]
```

Recommended first slice: **Epic 1**, then **Epic 2**, then **Epic 3** — this
unblocks the end-to-end chat turn (retrieve → LLM → persona → render) before the
secondary surfaces and packaging are layered on.

## 8. Definition of Done

For every sub-issue:

1. Implementation is complete and matches the ADR's intent.
2. Acceptance Criteria are individually met.
3. Relevant unit tests exist and pass (offline, deterministic).
4. The change typechecks (`tsc --noEmit`) and does not introduce regressions.
5. The change is committed with a conventional commit message.
6. Documentation (this plan, ADRs, or inline comments) is updated as needed.

## 9. Conventional commit convention

| Type | Use for |
| --- | --- |
| `feat` | New feature / sub-issue implementation. |
| `fix` | Bug fix. |
| `chore` | Build/test/config/gitignore housekeeping. |
| `docs` | Documentation changes. |

Example: `feat(llm): stream chat requests through the LM Studio client`
