const fs = require("node:fs")
const path = require("node:path")

const standaloneDir = process.env.POS_STANDALONE_DIR || process.cwd()
const migrationPath = path.join(standaloneDir, "migration.sql")

const { PrismaClient } = require(path.join(standaloneDir, "node_modules", "@prisma", "client"))
const bcrypt = require(path.join(standaloneDir, "node_modules", "bcryptjs"))

async function ensureSchema(db) {
  const tables = await db.$queryRawUnsafe(
    `SELECT name FROM sqlite_master WHERE type='table' AND name='User';`
  )
  if (Array.isArray(tables) && tables.length > 0) {
    return
  }

  console.log("[bootstrap] Initializing SQLite database schema...")
  const rawSql = fs.readFileSync(migrationPath, "utf8")
  const statements = rawSql
    .split(/;\s*(?:\r?\n|$)/)
    .map((chunk) =>
      chunk
        .split(/\r?\n/)
        .filter((line) => !line.trim().startsWith("--"))
        .join("\n")
        .trim()
    )
    .filter(Boolean)

  for (const stmt of statements) {
    await db.$executeRawUnsafe(stmt)
  }
}

async function seedIfEmpty(db) {
  const userCount = await db.user.count()
  if (userCount > 0) {
    return
  }

  console.log("[bootstrap] Seeding initial POS data...")
  const ownerRole = await db.role.upsert({
    where: { name: "OWNER" },
    update: {},
    create: { name: "OWNER", description: "Store owner with full access" },
  })
  const adminRole = await db.role.upsert({
    where: { name: "ADMIN" },
    update: {},
    create: { name: "ADMIN", description: "Store administrator" },
  })
  await db.role.upsert({
    where: { name: "SUPERVISOR" },
    update: {},
    create: { name: "SUPERVISOR", description: "Store supervisor" },
  })
  const cashierRole = await db.role.upsert({
    where: { name: "CASHIER" },
    update: {},
    create: { name: "CASHIER", description: "Cashier" },
  })

  const passwordHash = await bcrypt.hash("admin123", 12)
  await db.user.upsert({
    where: { email: "owner@modernpos.com" },
    update: {},
    create: {
      name: "Store Owner",
      email: "owner@modernpos.com",
      passwordHash,
      roleId: ownerRole.id,
      isActive: true,
    },
  })
  await db.user.upsert({
    where: { email: "admin@modernpos.com" },
    update: {},
    create: {
      name: "Store Admin",
      email: "admin@modernpos.com",
      passwordHash,
      roleId: adminRole.id,
      isActive: true,
    },
  })
  await db.user.upsert({
    where: { email: "cashier@modernpos.com" },
    update: {},
    create: {
      name: "Main Cashier",
      email: "cashier@modernpos.com",
      passwordHash,
      roleId: cashierRole.id,
      isActive: true,
    },
  })

  await db.storeSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      storeName: "Modern POS Store",
      storeAddress: "Jl. Sudirman No. 123, Jakarta",
      storePhone: "021-555-0199",
      currency: "IDR",
      taxEnabled: false,
      taxRate: 11,
      receiptFooter: "Thank you for shopping with us!",
      receiptPaperWidth: "80mm",
    },
  })

  const electronics = await db.category.upsert({
    where: { name: "Electronics" },
    update: {},
    create: { name: "Electronics", description: "Electronic accessories and gadgets" },
  })
  const food = await db.category.upsert({
    where: { name: "Food & Beverage" },
    update: {},
    create: { name: "Food & Beverage", description: "Snacks and drinks" },
  })
  const household = await db.category.upsert({
    where: { name: "Household" },
    update: {},
    create: { name: "Household", description: "Daily household essentials" },
  })

  const sampleProducts = [
    {
      sku: "ELEC-001",
      barcode: "8901234567890",
      name: "USB Cable Type-C",
      description: "High quality USB-C charging cable 1m",
      categoryId: electronics.id,
      purchasePrice: 15000,
      sellingPrice: 25000,
      stock: 50,
      minimumStock: 10,
      unit: "pcs",
    },
    {
      sku: "ELEC-002",
      barcode: "8901234567892",
      name: "Wireless Mouse",
      description: "2.4GHz ergonomic wireless mouse",
      categoryId: electronics.id,
      purchasePrice: 65000,
      sellingPrice: 95000,
      stock: 20,
      minimumStock: 5,
      unit: "pcs",
    },
    {
      sku: "FOOD-001",
      barcode: "8901234567891",
      name: "Mineral Water 600ml",
      description: "Bottled mineral water",
      categoryId: food.id,
      purchasePrice: 2000,
      sellingPrice: 3500,
      stock: 100,
      minimumStock: 20,
      unit: "bottle",
    },
    {
      sku: "FOOD-002",
      barcode: "8901234567893",
      name: "Arabica Coffee 250ml",
      description: "Ready-to-drink cold brew coffee",
      categoryId: food.id,
      purchasePrice: 8000,
      sellingPrice: 15000,
      stock: 8,
      minimumStock: 15,
      unit: "bottle",
    },
    {
      sku: "HOME-001",
      barcode: "8901234567894",
      name: "Facial Tissue 250s",
      description: "Soft 2-ply facial tissue box",
      categoryId: household.id,
      purchasePrice: 9000,
      sellingPrice: 14500,
      stock: 35,
      minimumStock: 10,
      unit: "box",
    },
  ]

  for (const p of sampleProducts) {
    await db.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: { ...p, isActive: true },
    })
  }
}

async function main() {
  const db = new PrismaClient()
  try {
    await db.$queryRawUnsafe("PRAGMA journal_mode = WAL;")
    await db.$queryRawUnsafe("PRAGMA busy_timeout = 5000;")
    await ensureSchema(db)
    await seedIfEmpty(db)
  } finally {
    await db.$disconnect()
  }
}

main().catch((err) => {
  console.error("[bootstrap] Failed:", err)
  process.exit(1)
})
