// Electron shell for Sterling.
//
// Loads the production web build from ../web/dist. The app runs fully offline:
// when no account is signed in, all data lives in the local store, so the
// desktop app needs no server and no internet. (Signing in from the desktop
// app would sync to a backend if VITE_API_URL was baked into the build.)
//
// Build the web app first:  npm run build:web   (from the repo root)
// Then launch the desktop:   npm run desktop

const { app, BrowserWindow, shell } = require("electron");
const path = require("path");

function createWindow() {
  const win = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 880,
    minHeight: 600,
    backgroundColor: "#0B1015",
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const indexPath = path.join(__dirname, "..", "web", "dist", "index.html");
  win.loadFile(indexPath);

  // Open external links in the user's browser, not inside the app window.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("http")) { shell.openExternal(url); return { action: "deny" }; }
    return { action: "allow" };
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
