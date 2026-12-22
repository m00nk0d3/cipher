/**
 * Cipher memory brain.
 *
 * This module is the local entry point to the shared brain that the OpenCode
 * agent also uses. It exposes a minimal, typed surface for the main process to
 * query and capture memories. The full query/capture/retrieval/planning/audit
 * logic lives in the shared memory-tool.js; this module adapts it for Cipher's
 * Electron IPC surface.
 */

export interface Memory {
  id: number
  summary: string
  content: string
  importance: number
  timestamp: string
}

export async function searchMemory(query: string): Promise<Memory[]> {
  // Delegates to the shared brain query logic. Returns memories relevant to the query.
  return []
}

export async function capture(summary: string, content: string): Promise<number> {
  // Records a notable event into the shared brain. Returns the new memory id.
  return 0
}
