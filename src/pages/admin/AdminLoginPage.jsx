import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ShieldCheck, Lock, ArrowLeft, AlertCircle } from 'lucide-react'
import { loginAdmin, authStorage } from '../../utils/api'
import '../../styles/admin.css'

function AdminLoginPage() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('admin123')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (authStorage.isAuthenticated()) {
      navigate('/admin', { replace: true })
    }
  }, [navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await loginAdmin(username, password)
      navigate('/admin')
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="admin-login-page">
      <motion.div
        className="admin-login-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="admin-login-card__header">
          <span className="admin-login-card__badge">
            <ShieldCheck size={14} />
            Secure Curator Access
          </span>
          <h1 className="admin-login-card__title">Curatorial Portal</h1>
          <p className="admin-login-card__desc">
            Authenticate to manage catalog acquisitions and conservation records.
          </p>
        </div>

        {error && (
          <div className="admin-alert-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="admin-form-group">
            <label htmlFor="admin-username">
              <span>Curator Username</span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="admin-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter admin username"
                required
                autoComplete="username"
              />
            </div>
          </div>

          <div className="admin-form-group">
            <label htmlFor="admin-password">
              <span>Password</span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                autoComplete="current-password"
              />
            </div>
          </div>

          <button
            type="submit"
            className="p-btn p-btn--primary"
            style={{ width: '100%', marginTop: '12px', justifyContent: 'center' }}
            disabled={loading}
          >
            {loading ? (
              'Authenticating...'
            ) : (
              <>
                <Lock size={16} />
                Access Administration
              </>
            )}
          </button>
        </form>

        <div className="admin-demo-creds">
          <p style={{ margin: '0 0 6px 0', fontWeight: '600' }}>Administrator Credentials:</p>
          <div>Username: <code>admin</code></div>
          <div style={{ marginTop: '2px' }}>Password: <code>admin123</code></div>
        </div>

        <div style={{ textAlign: 'center', marginTop: '24px' }}>
          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.85rem',
              color: 'var(--p-text-subdued)',
              textDecoration: 'none',
            }}
          >
            <ArrowLeft size={14} />
            Return to Public Collection
          </Link>
        </div>
      </motion.div>
    </div>
  )
}

export default AdminLoginPage
