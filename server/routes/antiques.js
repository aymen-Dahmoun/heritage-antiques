import express from 'express'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import db, { formatAntiqueRow } from '../db.js'
import { requireAdminAuth } from '../middleware/auth.js'
import { upload } from '../middleware/upload.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const router = express.Router()

// Helper to determine next HC number
function getNextReference() {
  const rows = db.prepare("SELECT id FROM antiques WHERE id LIKE 'hc-%'").all()
  let maxNum = 0
  for (const r of rows) {
    const parts = r.id.split('-')
    const num = parseInt(parts[1], 10)
    if (!isNaN(num) && num > maxNum) {
      maxNum = num
    }
  }
  const nextNum = maxNum + 1
  const padded = String(nextNum).padStart(3, '0')
  return {
    id: `hc-${padded}`,
    reference: `HC ${padded}`,
  }
}

// GET /api/antiques - Public catalog retrieval
router.get('/', (req, res) => {
  try {
    const { category, search, sort } = req.query
    let query = 'SELECT * FROM antiques WHERE 1=1'
    const params = []

    if (category && category !== 'All') {
      query += ' AND category = ?'
      params.push(category)
    }

    if (search && search.trim() !== '') {
      const term = `%${search.trim().toLowerCase()}%`
      query += ` AND (
        LOWER(name) LIKE ? OR
        LOWER(category) LIKE ? OR
        LOWER(origin) LIKE ? OR
        LOWER(maker) LIKE ? OR
        LOWER(epoch) LIKE ? OR
        LOWER(summary) LIKE ?
      )`
      params.push(term, term, term, term, term, term)
    }

    if (sort === 'price-asc') {
      query += ' ORDER BY price ASC'
    } else if (sort === 'price-desc') {
      query += ' ORDER BY price DESC'
    } else if (sort === 'oldest') {
      query += ' ORDER BY yearCreated ASC'
    } else if (sort === 'newest') {
      query += ' ORDER BY yearCreated DESC'
    } else {
      query += ' ORDER BY rowid ASC'
    }

    const rows = db.prepare(query).all(...params)
    const items = rows.map(formatAntiqueRow)
    return res.json(items)
  } catch (err) {
    console.error('[API] Error fetching antiques:', err)
    return res.status(500).json({ error: 'Failed to fetch antiques collection' })
  }
})

// GET /api/antiques/:id - Public single item retrieval
router.get('/:id', (req, res) => {
  try {
    const row = db
      .prepare('SELECT * FROM antiques WHERE id = ?')
      .get(req.params.id)

    if (!row) {
      return res.status(404).json({ error: 'Antique not found in collection' })
    }

    return res.json(formatAntiqueRow(row))
  } catch (err) {
    console.error('[API] Error fetching antique:', err)
    return res.status(500).json({ error: 'Failed to fetch antique details' })
  }
})

// POST /api/antiques - Admin ONLY: Create new antique with local image upload
router.post(
  '/',
  requireAdminAuth,
  upload.single('image'),
  (req, res) => {
    try {
      const {
        name,
        category,
        epoch,
        yearCreated,
        price,
        inventory,
        featured,
        maker,
        origin,
        materials,
        dimensions,
        condition,
        certificate,
        summary,
        description,
        provenance,
        imageAlt,
      } = req.body

      if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Artifact name is required' })
      }
      if (!price || isNaN(Number(price))) {
        return res.status(400).json({ error: 'Valid price is required' })
      }
      if (!category || !category.trim()) {
        return res.status(400).json({ error: 'Category is required' })
      }

      // Handle image: uploaded file or direct image path
      let imagePath = ''
      if (req.file) {
        imagePath = `/files/images/${req.file.filename}`
      } else if (req.body.image && req.body.image.trim()) {
        imagePath = req.body.image.trim()
      } else {
        return res.status(400).json({
          error:
            'An image file (<= 5MB) or image URL is required for the antique',
        })
      }

      const generated = getNextReference()
      const id = req.body.id?.trim() || generated.id
      const reference = req.body.reference?.trim() || generated.reference

      // Check if id already exists
      const existing = db.prepare('SELECT id FROM antiques WHERE id = ?').get(id)
      if (existing) {
        return res.status(409).json({ error: `Antique with ID "${id}" already exists` })
      }

      const stmt = db.prepare(`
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

      stmt.run({
        id,
        reference,
        name: name.trim(),
        category: category.trim(),
        epoch: epoch?.trim() || '',
        yearCreated: parseInt(yearCreated, 10) || 0,
        price: parseFloat(price),
        inventory: inventory !== undefined ? parseInt(inventory, 10) : 1,
        featured: featured === 'true' || featured === true || featured === 1 ? 1 : 0,
        maker: maker?.trim() || '',
        origin: origin?.trim() || '',
        materials: materials?.trim() || '',
        dimensions: dimensions?.trim() || '',
        condition: condition?.trim() || '',
        certificate: certificate?.trim() || '',
        image: imagePath,
        imageAlt: imageAlt?.trim() || name.trim(),
        summary: summary?.trim() || '',
        description: description?.trim() || '',
        provenance: provenance?.trim() || '',
      })

      const created = db.prepare('SELECT * FROM antiques WHERE id = ?').get(id)
      return res.status(201).json(formatAntiqueRow(created))
    } catch (err) {
      console.error('[API] Error creating antique:', err)
      return res.status(500).json({ error: 'Failed to create antique' })
    }
  }
)

// PUT /api/antiques/:id - Admin ONLY: Update antique
router.put(
  '/:id',
  requireAdminAuth,
  upload.single('image'),
  (req, res) => {
    try {
      const { id } = req.params
      const existing = db.prepare('SELECT * FROM antiques WHERE id = ?').get(id)
      if (!existing) {
        return res.status(404).json({ error: 'Antique not found in collection' })
      }

      const {
        name,
        category,
        epoch,
        yearCreated,
        price,
        inventory,
        featured,
        maker,
        origin,
        materials,
        dimensions,
        condition,
        certificate,
        summary,
        description,
        provenance,
        imageAlt,
        reference,
      } = req.body

      let imagePath = existing.image
      if (req.file) {
        imagePath = `/files/images/${req.file.filename}`
      } else if (req.body.image && req.body.image.trim()) {
        imagePath = req.body.image.trim()
      }

      const stmt = db.prepare(`
        UPDATE antiques SET
          reference = @reference,
          name = @name,
          category = @category,
          epoch = @epoch,
          yearCreated = @yearCreated,
          price = @price,
          inventory = @inventory,
          featured = @featured,
          maker = @maker,
          origin = @origin,
          materials = @materials,
          dimensions = @dimensions,
          condition = @condition,
          certificate = @certificate,
          image = @image,
          imageAlt = @imageAlt,
          summary = @summary,
          description = @description,
          provenance = @provenance,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = @id
      `)

      stmt.run({
        id,
        reference: reference !== undefined ? reference.trim() : existing.reference,
        name: name !== undefined ? name.trim() : existing.name,
        category: category !== undefined ? category.trim() : existing.category,
        epoch: epoch !== undefined ? epoch.trim() : existing.epoch,
        yearCreated:
          yearCreated !== undefined
            ? parseInt(yearCreated, 10) || 0
            : existing.yearCreated,
        price:
          price !== undefined ? parseFloat(price) || 0 : existing.price,
        inventory:
          inventory !== undefined
            ? parseInt(inventory, 10)
            : existing.inventory,
        featured:
          featured !== undefined
            ? featured === 'true' || featured === true || featured === 1
              ? 1
              : 0
            : existing.featured,
        maker: maker !== undefined ? maker.trim() : existing.maker,
        origin: origin !== undefined ? origin.trim() : existing.origin,
        materials:
          materials !== undefined ? materials.trim() : existing.materials,
        dimensions:
          dimensions !== undefined ? dimensions.trim() : existing.dimensions,
        condition:
          condition !== undefined ? condition.trim() : existing.condition,
        certificate:
          certificate !== undefined ? certificate.trim() : existing.certificate,
        image: imagePath,
        imageAlt:
          imageAlt !== undefined ? imageAlt.trim() : existing.imageAlt,
        summary: summary !== undefined ? summary.trim() : existing.summary,
        description:
          description !== undefined ? description.trim() : existing.description,
        provenance:
          provenance !== undefined ? provenance.trim() : existing.provenance,
      })

      const updated = db.prepare('SELECT * FROM antiques WHERE id = ?').get(id)
      return res.json(formatAntiqueRow(updated))
    } catch (err) {
      console.error('[API] Error updating antique:', err)
      return res.status(500).json({ error: 'Failed to update antique' })
    }
  }
)

// DELETE /api/antiques/:id - Admin ONLY: Delete antique
router.delete('/:id', requireAdminAuth, (req, res) => {
  try {
    const { id } = req.params
    const existing = db.prepare('SELECT * FROM antiques WHERE id = ?').get(id)
    if (!existing) {
      return res.status(404).json({ error: 'Antique not found in collection' })
    }

    db.prepare('DELETE FROM antiques WHERE id = ?').run(id)

    // Optional: If the image was uploaded (contains a timestamp suffix) and not a seed image, clean up file
    if (existing.image && existing.image.startsWith('/files/images/')) {
      const filename = path.basename(existing.image)
      // Check if it's an uploaded file (has timestamp pattern like -17...)
      if (/-\d{10,}-\d+\./.test(filename)) {
        const filePath = path.join(__dirname, '../files/images', filename)
        if (fs.existsSync(filePath)) {
          try {
            fs.unlinkSync(filePath)
          } catch (e) {
            console.warn('[API] Could not remove uploaded file:', filePath, e.message)
          }
        }
      }
    }

    return res.json({
      success: true,
      message: `Antique "${existing.name}" removed from collection`,
    })
  } catch (err) {
    console.error('[API] Error deleting antique:', err)
    return res.status(500).json({ error: 'Failed to delete antique' })
  }
})

export default router
