import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import db from '../db.js'
import { requireAdminAuth } from '../middleware/auth.js'

const router = express.Router()

router.post('/login', (req, res) => {
  const { username, password } = req.body

  if (!username || !password) {
    return res.status(400).json({
      error: 'Username and password are required',
    })
  }

  const admin = db
    .prepare('SELECT * FROM admins WHERE username = ?')
    .get(username.trim())

  if (!admin) {
    return res.status(401).json({
      error: 'Invalid administrator credentials',
    })
  }

  const isPasswordValid = bcrypt.compareSync(password, admin.password_hash)
  if (!isPasswordValid) {
    return res.status(401).json({
      error: 'Invalid administrator credentials',
    })
  }

  const secret = process.env.JWT_SECRET || 'heritage_antiques_jwt_secret_key_2026_xyz'
  const token = jwt.sign(
    {
      id: admin.id,
      username: admin.username,
      role: 'admin',
    },
    secret,
    { expiresIn: '24h' }
  )

  return res.json({
    token,
    admin: {
      id: admin.id,
      username: admin.username,
    },
    message: 'Authentication successful',
  })
})

router.get('/me', requireAdminAuth, (req, res) => {
  const admin = db
    .prepare('SELECT id, username, created_at FROM admins WHERE id = ?')
    .get(req.admin.id)

  if (!admin) {
    return res.status(404).json({ error: 'Admin account not found' })
  }

  return res.json({
    admin,
  })
})

export default router
