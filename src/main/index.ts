import { app, BrowserWindow } from 'electron'
import { registerMainWindow } from './orchestrator'

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1100,
    height: 800,
    backgroundColor: '#0a0a0a',
    titleBarStyle: 'hidden',
    transparent: true,
    frame: true,
    webPreferences: {
      preload: process.resourcesPath ? `${process.resourcesPath}/index.js` : './out/preload/index.js',
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  mainWindow.loadFile(`${process.resourcesPath || ''}/../renderer/index.html`)
  registerMainWindow(mainWindow)
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length > 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
