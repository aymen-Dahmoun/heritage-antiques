import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import multer from 'multer'

import { initDatabase } from './db.js'
import authRoutes from './routes/auth.js'
import antiquesRoutes from './routes/antiques.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Initialize database schema and initial data
initDatabase()

const app = express()
const PORT = process.env.PORT || 5000

// Middleware
app.use(
  cors({
    origin: '*',
    credentials: true,
  })
)
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Serve static images directly from server/files/images
const imagesDirectory = path.join(__dirname, 'files/images')
app.use('/files/images', express.static(imagesDirectory))
app.use('/files', express.static(path.join(__dirname, 'files')))

// API routes
app.use('/api/admin', authRoutes)
app.use('/api/antiques', antiquesRoutes)

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Heritage & Co. Antique Catalog API',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  })
})

// Error handling middleware (specifically for Multer file size / type limits)
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'File size exceeds the 5MB limit. Please upload an image under 5MB.',
      })
    }
    return res.status(400).json({ error: `Upload error: ${err.message}` })
  } else if (err) {
    return res.status(400).json({ error: err.message || 'An error occurred during request processing' })
  }
  next()
})

app.listen(PORT, () => {
  console.log(`[Heritage & Co. API] Server running on http://localhost:${PORT}`)
  console.log(`[Heritage & Co. API] Image assets served at http://localhost:${PORT}/files/images/`)
})
