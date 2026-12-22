# Architecture Overview

Cipher is a local, personal AI assistant. It is a productization of the OpenCode agent's own architecture: the same brain, the same rules, the same persona — running locally on the user's machine with a ChatGPT-style interface.

## Design principles

| Principle | Description |
|-----------|-------------|
| Same brain | Reuses the agent's `brain.db` memory system in full. |
| Same rules | Applies the identical pro-bro persona and professional-output hard-rule. |
| Same model | Runs Ornith 1.5 9B via LM Studio — the same local model the agent uses. |
| Local-first | No cloud, no API keys, no data egress. |
| Chat-first | A natural, ChatGPT-style conversation as the primary surface. |
| Broad access | Reads the user's notes, projects, and machine context. |

## Architecture

```mermaid
flowchart TD
    subgraph Presentation["Presentation layer — Renderer"]
        CHAT["Chat UI<br/>(ChatGPT-style, streaming)"]
        SETTINGS["Settings / Persona"]
        FILES["Files / Notes explorer"]
        MEMORY_VIEW["Memory / knowledge graph"]
    end

    IPC["Preload / contextBridge<br/>(secure IPC, tool access control)"]

    subgraph Application["Application layer — Main Process"]
        ORCH["Orchestrator<br/>(sessions, routing)"]
        PERSONA["Persona engine<br/>(bro/pro rules apply)"]
        TOOLS["Tools<br/>(files, system, memory ops)"]
        LLM["LLM client<br/>(LM Studio + Ornith 1.5 9B)"]
    end

    subgraph Memory["Memory — the shared BRAIN"]
        DB["brain.db<br/>(SQLite: memories, links, tasks)"]
        TOOL["memory-tool.js<br/>(query / capture / retrieval / plan / audit)"]
        CAP["capture.js<br/>(auto-learn reflex)"]
        BRIDGE["context_bridge.md<br/>(cross-session sync)"]
    end

    CHAT --> IPC
    SETTINGS --> IPC
    FILES --> IPC
    MEMORY_VIEW --> IPC
    IPC --> ORCH
    ORCH --> PERSONA
    ORCH --> TOOLS
    ORCH --> LLM
    TOOLS --> DB
    LLM --> DB
    TOOL --> DB
    CAP --> DB
```

## Module breakdown

| Module | Path | Responsibility | Reuse |
|--------|------|----------------|-------|
| Chat UI | `src/renderer/` | Conversation surface, streaming, history | New |
| Preload | `src/preload/` | Secure `contextBridge`, tool access control | New |
| Orchestrator | `src/main/` | Session management, memory injection/retrieval, tool routing | Mostly reuse |
| Persona engine | `src/main/` | Applies bro/pro rules to every response | Reuse rules, new application |
| Tools | `src/main/` | File read/write, system, notes, memory ops | Mostly reuse |
| LLM client | `src/main/` | LM Studio connection, Ornith, streaming, tool-calling | **New** (only genuinely new module) |
| Memory | `docs/` + shared | `brain.db`, query/capture/retrieval/planning/audit tools | **Fully reuse** |

## Data flow — a typical turn

```mermaid
sequenceDiagram
    participant U as User
    participant UI as Chat UI
    participant ORCH as Orchestrator
    participant BRAIN as Memory (brain.db)
    participant LLM as LLM Client (Ornith)
    participant PE as Persona engine

    U->>UI: "What did I decide about Cipher?"
    UI->>ORCH: route turn
    ORCH->>BRAIN: retrieval (surface relevant memories)
    BRAIN-->>ORCH: injected context
    ORCH->>LLM: prompt + context + tools
    LLM-->>ORCH: streamed response
    ORCH->>PE: response
    PE-->>UI: formatted (bro/pro rules applied)
    UI-->>U: rendered
```

## Technology stack

| Concern | Choice |
|---------|--------|
| Framework | Electron + TypeScript + React |
| Model | Ornith 1.5 9B via LM Studio |
| Memory | SQLite (`brain.db`) + memory query/capture tools |
| Testing | Vitest |
| Packaging | electron-builder (Linux / Windows) |

## Decision records

| ADR | Topic |
|-----|-------|
| ADR-001 | Stack and model selection |
| ADR-002 | Reuse the shared memory brain |
| ADR-003 | Persona and response rules |
| ADR-004 | Chat-first interface |
| ADR-005 | Local-first and privacy |
