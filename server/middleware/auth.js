import jwt from 'jsonwebtoken'

export function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Authentication required. Please log in as an administrator.',
    })
  }

  const token = authHeader.split(' ')[1]
  const secret = process.env.JWT_SECRET || 'heritage_antiques_jwt_secret_key_2026_xyz'

  try {
    const decoded = jwt.verify(token, secret)
    req.admin = decoded
    next()
  } catch (err) {
    return res.status(401).json({
      error: 'Invalid or expired session token. Please log in again.',
      details: err.message,
    })
  }
}
