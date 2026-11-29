import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import bcrypt from 'bcryptjs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const dbPath = path.join(__dirname, 'database.sqlite')
const db = new Database(dbPath)

// Enable WAL mode for better concurrency and foreign keys
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

export function initDatabase() {
  // Create admins table
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `)

  // Create antiques table
  db.exec(`
    CREATE TABLE IF NOT EXISTS antiques (
      id TEXT PRIMARY KEY,
      reference TEXT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      epoch TEXT,
      yearCreated INTEGER,
      price REAL NOT NULL,
      inventory INTEGER DEFAULT 1,
      featured INTEGER DEFAULT 0,
      maker TEXT,
      origin TEXT,
      materials TEXT,
      dimensions TEXT,
      condition TEXT,
      certificate TEXT,
      image TEXT NOT NULL,
      imageAlt TEXT,
      summary TEXT,
      description TEXT,
      provenance TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `)

  // Seed default admin if none exists
  const adminCount = db.prepare('SELECT COUNT(*) as count FROM admins').get()
  if (adminCount.count === 0) {
    const defaultUsername = process.env.ADMIN_USERNAME || 'admin'
    const defaultPassword = process.env.ADMIN_PASSWORD || 'admin123'
    const salt = bcrypt.genSaltSync(10)
    const hash = bcrypt.hashSync(defaultPassword, salt)
    
    db.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)').run(
      defaultUsername,
      hash
    )
    console.log(`[DB] Default admin seeded: "${defaultUsername}" / "${defaultPassword}"`)
  }

  // Seed initial antiques from seed-data.json if table is empty
  const antiquesCount = db.prepare('SELECT COUNT(*) as count FROM antiques').get()
  if (antiquesCount.count === 0) {
    const seedFilePath = path.join(__dirname, 'seed-data.json')
    if (fs.existsSync(seedFilePath)) {
      const rawData = fs.readFileSync(seedFilePath, 'utf-8')
      const items = JSON.parse(rawData)

      const insertStmt = db.prepare(`
        INSERT INTO antiques (
          id, reference, name, category, epoch, yearCreated, price, inventory,
          featured, maker, origin, materials, dimensions, condition, certificate,
          image, imageAlt, summary, description, provenance
        ) VALUES (
          @id, @reference, @name, @category, @epoch, @yearCreated, @price, @inventory,
          @featured, @maker, @origin, @materials, @dimensions, @condition, @certificate,
          @image, @imageAlt, @summary, @description, @provenance
        )
      `)

      const insertMany = db.transaction((products) => {
        for (const item of products) {
          insertStmt.run({
            id: item.id,
            reference: item.reference || '',
            name: item.name || '',
            category: item.category || 'General',
            epoch: item.epoch || '',
            yearCreated: Number(item.yearCreated) || 0,
            price: Number(item.price) || 0,
            inventory: item.inventory !== undefined ? Number(item.inventory) : 1,
            featured: item.featured ? 1 : 0,
            maker: item.maker || '',
            origin: item.origin || '',
            materials: item.materials || '',
            dimensions: item.dimensions || '',
            condition: item.condition || '',
            certificate: item.certificate || '',
            image: item.image || '',
            imageAlt: item.imageAlt || item.name || '',
            summary: item.summary || '',
            description: item.description || '',
            provenance: item.provenance || '',
          })
        }
      })

      insertMany(items)
      console.log(`[DB] Successfully seeded ${items.length} initial antiques!`)
    }
  }
}

export function formatAntiqueRow(row) {
  if (!row) return null
  return {
    ...row,
    featured: Boolean(row.featured),
    price: Number(row.price),
    inventory: Number(row.inventory),
    yearCreated: Number(row.yearCreated),
  }
}

export default db
