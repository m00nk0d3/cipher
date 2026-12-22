/**
 * IPC channel and message type definitions shared between the preload bridge
 * and the main process. Keeping these in one place prevents drift between the
 * two sides of the contextBridge.
 */

export interface CipherApi {
  onReady(listener: () => void): void
  send(message: string): Promise<string>
  searchMemory(query: string): Promise<Memory[]>
  readFile(path: string): Promise<string>
}

export interface Memory {
  id: number
  summary: string
  content: string
  importance: number
  timestamp: string
}
