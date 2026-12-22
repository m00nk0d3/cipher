# ADR-005: Local-first and privacy

- **Status:** Accepted
- **Date:** 2026-12-22
- **Deciders:** m00nk0d3

## Context

Cipher processes the user's private notes, projects, and machine data. The user requires that **no data ever leaves the machine** — no API keys, no egress, no cloud. This is non-negotiable. Privacy is a core product value, not a compliance checkbox.

## Decision

Enforce a **strict local-first** architecture:

- **Model inference** runs locally via LM Studio (Ornith 1.5 9B) — no external model calls.
- **Memory** is stored locally in `brain.db` — no remote sync of memories.
- **File access** reads local notes, projects, and machine context — no uploads.
- **Packaging** installs a user-level, `sudo`-free runtime (managed Python 3.12 via `uv`) and does not modify system Python.

## Data flow

```mermaid
flowchart LR
    subgraph Local["All-local — no egress"]
        U[User input] --> C[Cipher]
        C --> M[brain.db memory]
        C --> F[files / notes / machine]
        C --> L[LM Studio / Ornith<br/>local inference]
        L --> C
    end
    style Local fill:#1b5e20,stroke:#4caf50,color:#fff
```

## Consequences

- **Privacy** — the user's notes, projects, and machine data never leave the box; no API keys to leak.
- **Cost** — zero per-token cost; inference runs on-device.
- **Offline resilience** — Cipher works with no network.
- **Trade-off** — the model runs locally, so inference latency and hardware requirements depend on the machine. This is an acceptable cost for the privacy guarantee and is mitigated by GPU acceleration (CUDA) where available.
- **Runtime provisioning** — Cipher manages its own Python runtime in a user-scoped directory (`~/.local/share/cipher/...`) and provisions it with `uv`, avoiding system modification and `sudo`.

## Alternative considered

- **Hybrid (local + cloud API fallback)** — fall back to a cloud model when local inference is unavailable.
  - **Rejected** — violates the no-egress principle and reintroduces API-key leakage. Privacy is a hard constraint; the local model is always the path.
