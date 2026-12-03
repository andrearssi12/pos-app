const { app, BrowserWindow, dialog, session } = require("electron")
const { spawn } = require("node:child_process")
const crypto = require("node:crypto")
const fs = require("node:fs")
const http = require("node:http")
const net = require("node:net")
const path = require("node:path")

let mainWindow = null
let serverProcess = null
let isQuitting = false

function getStandaloneDir() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "standalone")
  }
  return path.join(__dirname, "..", "desktop-dist", "standalone")
}

function getBootstrapScriptPath() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "electron", "bootstrap-db.cjs")
  }
  return path.join(__dirname, "bootstrap-db.cjs")
}

function getOrCreateAuthSecret(userDataDir) {
  const configPath = path.join(userDataDir, "desktop-config.json")
  try {
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, "utf8"))
      if (parsed.authSecret) return parsed.authSecret
    }
  } catch {
    // Regenerate if config file is corrupted
  }
  const authSecret = crypto.randomBytes(32).toString("base64")
  fs.mkdirSync(userDataDir, { recursive: true })
  fs.writeFileSync(configPath, JSON.stringify({ authSecret }, null, 2), "utf8")
  return authSecret
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer()
    srv.unref()
    srv.on("error", reject)
    srv.listen(0, "127.0.0.1", () => {
      const address = srv.address()
      const port = typeof address === "object" && address ? address.port : 3000
      srv.close(() => resolve(port))
    })
  })
}

function runNodeScript(scriptPath, cwd, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [scriptPath], {
      cwd,
      env: { ...env, ELECTRON_RUN_AS_NODE: "1" },
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    })

    let stderr = ""
    child.stdout.on("data", (d) => process.stdout.write(d))
    child.stderr.on("data", (d) => {
      stderr += d.toString()
      process.stderr.write(d)
    })

    child.on("error", reject)
    child.on("exit", (code) => {
      if (code === 0) resolve()
      else reject(new Error(stderr || `Process exited with code ${code}`))
    })
  })
}

function waitForServer(url, timeoutMs = 30000) {
  const startedAt = Date.now()
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(url, (res) => {
        res.resume()
        resolve()
      })
      req.on("error", () => {
        if (Date.now() - startedAt > timeoutMs) {
          reject(new Error(`Timed out waiting for local server at ${url}`))
          return
        }
        setTimeout(check, 200)
      })
    }
    check()
  })
}

function stopServer() {
  if (serverProcess && !serverProcess.killed) {
    serverProcess.kill()
    serverProcess = null
  }
}

async function createAppWindow() {
  const standaloneDir = getStandaloneDir()
  const serverPath = path.join(standaloneDir, "server.js")

  if (!fs.existsSync(serverPath)) {
    throw new Error(`Bundled server not found at ${serverPath}`)
  }

  const userDataDir = app.getPath("userData")
  fs.mkdirSync(userDataDir, { recursive: true })

  const dbPath = path.join(userDataDir, "pos.db")
  const databaseUrl = `file:${dbPath.replace(/\\/g, "/")}`
  const port = await getFreePort()
  const appUrl = `http://127.0.0.1:${port}`
  const authSecret = getOrCreateAuthSecret(userDataDir)

  const runtimeEnv = {
    ...process.env,
    NODE_ENV: "production",
    PORT: String(port),
    HOSTNAME: "127.0.0.1",
    DATABASE_URL: databaseUrl,
    AUTH_SECRET: authSecret,
    AUTH_URL: appUrl,
    NEXTAUTH_URL: appUrl,
    AUTH_TRUST_HOST: "true",
    POS_STANDALONE_DIR: standaloneDir,
  }

  await runNodeScript(getBootstrapScriptPath(), standaloneDir, runtimeEnv)

  serverProcess = spawn(process.execPath, [serverPath], {
    cwd: standaloneDir,
    env: { ...runtimeEnv, ELECTRON_RUN_AS_NODE: "1" },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  })

  serverProcess.stdout.on("data", (d) => process.stdout.write(d))
  serverProcess.stderr.on("data", (d) => process.stderr.write(d))
  serverProcess.on("exit", (code) => {
    if (!isQuitting && code !== 0) {
      dialog.showErrorBox(
        "Modern POS Server Error",
        `Local server stopped unexpectedly (exit code ${code}).`
      )
      app.quit()
    }
  })

  await waitForServer(`${appUrl}/login`)

  mainWindow = new BrowserWindow({
    width: 1366,
    height: 820,
    minWidth: 1024,
    minHeight: 680,
    title: "Modern POS (Offline)",
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  // Allow isolated receipt print popup window
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (!url || url === "about:blank") {
      return {
        action: "allow",
        overrideBrowserWindowOptions: {
          width: 420,
          height: 680,
          autoHideMenuBar: true,
          parent: mainWindow ?? undefined,
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
          },
        },
      }
    }
    return { action: "deny" }
  })

  mainWindow.on("closed", () => {
    mainWindow = null
  })

  await mainWindow.loadURL(appUrl)
}

const gotSingleInstanceLock = app.requestSingleInstanceLock()
if (!gotSingleInstanceLock) {
  app.quit()
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })

  app.whenReady().then(async () => {
    // Allow webcam access for barcode scanner in offline desktop mode
    session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
      if (permission === "media" || permission === "mediaKeySystem") {
        callback(true)
        return
      }
      callback(false)
    })

    try {
      await createAppWindow()
    } catch (err) {
      dialog.showErrorBox(
        "Failed to start Modern POS",
        err instanceof Error ? err.message : String(err)
      )
      stopServer()
      app.quit()
    }
  })

  app.on("before-quit", () => {
    isQuitting = true
    stopServer()
  })

  app.on("window-all-closed", () => {
    stopServer()
    app.quit()
  })
}
