import fs from "node:fs"
import path from "node:path"

const rootDir = process.cwd()
const standaloneSrc = path.join(rootDir, ".next", "standalone")
const staticSrc = path.join(rootDir, ".next", "static")
const publicSrc = path.join(rootDir, "public")
const migrationSrc = path.join(rootDir, "prisma", "migrations", "0001_init", "migration.sql")

const outRoot = path.join(rootDir, "desktop-dist", "standalone")

if (!fs.existsSync(path.join(standaloneSrc, "server.js"))) {
  throw new Error(
    `Next.js standalone output not found at ${standaloneSrc}. Run "npm run build" first.`
  )
}

console.log("[desktop] Preparing standalone bundle...")
fs.rmSync(outRoot, { recursive: true, force: true })
fs.mkdirSync(outRoot, { recursive: true })

// Copy standalone server & traced dependencies (dereference symlinks for Windows compatibility)
fs.cpSync(standaloneSrc, outRoot, {
  recursive: true,
  dereference: true,
  filter: (src) => {
    const base = path.basename(src)
    return !base.endsWith(".db") && !base.endsWith(".db-wal") && !base.endsWith(".db-shm")
  },
})

// Copy static assets and public folder (required by Next.js standalone)
if (fs.existsSync(staticSrc)) {
  fs.cpSync(staticSrc, path.join(outRoot, ".next", "static"), { recursive: true, dereference: true })
}
if (fs.existsSync(publicSrc)) {
  fs.cpSync(publicSrc, path.join(outRoot, "public"), { recursive: true, dereference: true })
}

// Ensure Prisma Client, query engine, and bcryptjs are always present for bootstrap & runtime
for (const pkgPath of [
  [".prisma", "client"],
  ["@prisma", "client"],
  ["bcryptjs"],
]) {
  const src = path.join(rootDir, "node_modules", ...pkgPath)
  const dest = path.join(outRoot, "node_modules", ...pkgPath)
  if (fs.existsSync(src)) {
    fs.cpSync(src, dest, { recursive: true, dereference: true })
  }
}

// Remove any accidental .env file from standalone bundle
const bundledEnv = path.join(outRoot, ".env")
if (fs.existsSync(bundledEnv)) {
  fs.rmSync(bundledEnv, { force: true })
}

// Copy SQLite initial migration SQL
fs.copyFileSync(migrationSrc, path.join(outRoot, "migration.sql"))

console.log(`[desktop] Standalone bundle ready at ${outRoot}`)
