import { BrowserWindow, ipcMain } from 'electron'
import { registerChat, registerMemory, registerTools } from './tools'

export const mainWindowRef: { window: BrowserWindow | null } = { window: null }

export function registerMainWindow(window: BrowserWindow) {
  mainWindowRef.window = window
  window.webContents.on('did-finish-load', () => {
    window.webContents.send('cipher:ready')
  })
}

export function registerChat() {
  ipcMain.handle('cipher:send', async (_evt, message: string) => {
    return registerChatImpl(message)
  })
}

async function registerChatImpl(message: string): Promise<string> {
  // Orchestrator routes the user message: retrieve memory, call the LLM client,
  // apply the persona engine, and return the response.
  const response = await generateResponse(message)
  return response
}

export function registerMemory() {
  ipcMain.handle('cipher:search-memory', async (_evt, query: string) => {
    return registerMemoryImpl(query)
  })
}

async function registerMemoryImpl(query: string): Promise<{ summary: string; content: string }[]> {
  // Delegates to the shared memory brain (memory-tool logic).
  return []
}

export function registerTools() {
  ipcMain.handle('cipher:read-file', async (_evt, path: string) => {
    const fs = await import('node:fs')
    return fs.readFileSync(path, 'utf-8')
  })
}

function generateResponse(_message: string): Promise<string> {
  return Promise.resolve('Hello. I am Cipher. How can I help you today?')
}

registerChat()
registerMemory()
registerTools()
