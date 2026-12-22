# Cipher

A local, personal AI assistant — the same brain, the same rules, the same persona, running entirely on your machine.

Cipher is a ChatGPT-style assistant powered by **Ornith 1.5 9B** through **LM Studio**. Unlike a stateless chatbot, Cipher is backed by a persistent **memory brain** — it remembers your decisions, preferences, and context across every conversation. It can read your notes, your projects, and your machine, so it answers from *your* world, not a vacuum.

## Key properties

- **Local-first** — no cloud, no API keys, no data leaving your machine.
- **Persistent memory** — the shared brain that grows with you over time.
- **Persona-preserving** — the same voice and discipline in every response.
- **Broad access** — notes, projects, and system context, on demand.

## Tech stack

| Layer | Technology |
|-------|------------|
| Framework | Electron + TypeScript + React |
| Model | Ornith 1.5 9B (via LM Studio) |
| Memory | SQLite (`brain.db`) + memory query/capture tools |
| Testing | Vitest |
| Packaging | electron-builder (Linux / Windows) |

## Repository layout

```mermaid
flowchart TD
    subgraph Cipher["Cipher project"]
        UI["src/renderer/ — Chat UI, settings, files"]
        IPC["src/preload/ — secure contextBridge"]
        MAIN["src/main/ — orchestrator, tools, llm client"]
        AI["src/ai/ — memory retrieval & persona"]
        TESTS["tests/ — Vitest suite"]
    end

    UI -->|"IPC (contextBridge)"| IPC
    IPC --> MAIN
    MAIN --> AI
    AI -->|"queries / captures / plans / audits"| MEMORY["docs/ — the shared BRAIN"]
```

## Getting started

Cipher is a local application. On first launch it provisions a managed Python 3.12 runtime (via `uv`) for the optional voice/STT runtimes, then downloads the local model artifacts. No `sudo`, no system modification.

```bash
# Install the release
curl -fsSL https://github.com/m00nk0d3/cipher/releases/latest/download/install-cipher.sh \
  -o /tmp/install-cipher.sh
bash /tmp/install-cipher.sh
```

## Documentation

- [Architecture Overview](docs/ARCHITECTURE.md)
- [Architecture Decision Records](docs/ADRs/)
  - [ADR-001 — Stack & model](docs/ADRs/ADR-001-stack-and-model.md)
  - [ADR-002 — Memory brain reuse](docs/ADRs/ADR-002-memory-brain-reuse.md)
  - [ADR-003 — Persona & rules](docs/ADRs/ADR-003-persona-and-rules.md)
  - [ADR-004 — Chat-first interface](docs/ADRs/ADR-004-chat-first-interface.md)
  - [ADR-005 — Local-first & privacy](docs/ADRs/ADR-005-local-first-and-privacy.md)

## License

MIT
