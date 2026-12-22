import { contextBridge, ipcRenderer } from 'electron'

const api = {
  onReady(listener: () => void) {
    ipcRenderer.on('cipher:ready', listener)
  },
  send(message: string) {
    return ipcRenderer.invoke('cipher:send', message)
  },
  searchMemory(query: string) {
    return ipcRenderer.invoke('cipher:search-memory', query)
  },
  readFile(path: string) {
    return ipcRenderer.invoke('cipher:read-file', path)
  },
}

contextBridge.exposeInMainWorld('cipherApi', api)
