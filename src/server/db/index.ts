import { PrismaClient } from "@prisma/client"

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  sqliteConfigured?: boolean
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  })

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db

// Configure SQLite WAL & busy timeout once per process to prevent lock contention
if (!globalForPrisma.sqliteConfigured && process.env.DATABASE_URL?.startsWith("file:")) {
  globalForPrisma.sqliteConfigured = true
  void db
    .$queryRawUnsafe("PRAGMA journal_mode = WAL;")
    .then(() => db.$queryRawUnsafe("PRAGMA busy_timeout = 5000;"))
    .catch(() => {
      // Ignore during build-time or pre-initialization phases
    })
}
