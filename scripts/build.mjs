import { spawnSync } from "node:child_process"

function run(command) {
  const result = spawnSync(command, {
    stdio: "inherit",
    shell: true,
  })

  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

console.log("[build] Generating Prisma Client...")
run("npx prisma generate")

if (process.env.VERCEL_ENV === "production") {
  console.log("[build] Production environment detected: applying Prisma migrations...")
  run("npx prisma migrate deploy")

  console.log("[build] Ensuring initial database seed...")
  run("npm run seed")
} else {
  console.log(
    `[build] Skipping automatic DB migration/seed (VERCEL_ENV=${process.env.VERCEL_ENV ?? "local"}).`
  )
}

console.log("[build] Building Next.js application...")
run("npx next build")
