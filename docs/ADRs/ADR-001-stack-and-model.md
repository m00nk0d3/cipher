# ADR-001: Stack and model selection

- **Status:** Accepted
- **Date:** 2026-12-22
- **Deciders:** m00nk0d3

## Context

Cipher is a personal AI assistant that must run entirely on the user's machine with no cloud dependencies. The stack and model had to be chosen to satisfy three hard constraints: **local inference**, **fast development**, and **cross-platform packaging**.

Cipher is intentionally a *productization* of the OpenCode agent's own architecture. The agent already runs on **Ornith 1.5 9B** through **LM Studio** and is built with **Electron + TypeScript + React**. Reusing that stack means the new project inherits a proven, fast-to-develop, well-tested foundation rather than re-inventing it.

## Decision

Adopt **Electron + TypeScript + React** for the UI and main process, **LM Studio** as the local model host, and **Ornith 1.5 9B** as the model. Testing uses **Vitest**; packaging uses **electron-builder** for Linux and Windows assets.

## Consequences

- **Local inference** — the model runs on-device via LM Studio; no API keys, no egress.
- **Developer velocity** — TypeScript across renderer, preload, and main; Vitest for unit tests; HMR for the renderer.
- **Single mental model** — the same stack as the agent and spectre, reducing cognitive load and enabling shared tooling.
- **Packaging** — electron-builder produces checksummed AppImage/Debian assets with a user-level, `sudo`-free installer.
- **Trade-off** — Electron's runtime footprint is larger than a bare web app. This is acceptable given the local-model requirement and the value of cross-platform packaging.
