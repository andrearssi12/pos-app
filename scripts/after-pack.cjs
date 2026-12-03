const fs = require("node:fs")
const path = require("node:path")

exports.default = async function afterPack(context) {
  const src = path.resolve(__dirname, "..", "desktop-dist", "standalone")
  const dest = path.join(context.appOutDir, "resources", "standalone")
  if (!fs.existsSync(src)) {
    throw new Error(`Standalone bundle missing at ${src}. Run "npm run desktop:prepare" first.`)
  }
  console.log(`[afterPack] Copying standalone runtime to ${dest}...`)
  fs.rmSync(dest, { recursive: true, force: true })
  fs.cpSync(src, dest, { recursive: true, dereference: true })
}
