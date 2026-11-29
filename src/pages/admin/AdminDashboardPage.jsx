import { useState, useEffect, useMemo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import PropTypes from 'prop-types'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  Search,
  LogOut,
  Edit2,
  Trash2,
  Eye,
  ShieldCheck,
  Package,
  DollarSign,
  Layers,
  Sparkles,
  AlertTriangle,
  ArrowLeft,
} from 'lucide-react'
import { authStorage, deleteAntique } from '../../utils/api'
import {
  selectCatalog,
  productAdded,
  productUpdated,
  productRemoved,
  fetchProducts,
} from '../../redux/slices/productSlice'
import { showToast } from '../../redux/slices/uiSlice'
import { formatCurrency } from '../../utils/currency'
import AntiqueFormModal from '../../components/admin/AntiqueFormModal'
import '../../styles/admin.css'

function AdminDashboardPage({ onSelectProduct }) {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const catalog = useSelector(selectCatalog)

  const [currentUser] = useState(() => authStorage.getUser() || { username: 'Curator' })
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')

  // Modal states
  const [modalOpen, setModalOpen] = useState(false)
  const [editingAntique, setEditingAntique] = useState(null)
  const [deletingAntique, setDeletingAntique] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Auth protection
  useEffect(() => {
    if (!authStorage.isAuthenticated()) {
      navigate('/admin/login', { replace: true })
    }
  }, [navigate])

  const handleLogout = () => {
    authStorage.clear()
    dispatch(showToast('Logged out of curatorial administration.'))
    navigate('/admin/login')
  }

  // Filtered antiques for the table
  const filteredAntiques = useMemo(() => {
    return catalog.filter((item) => {
      const matchesCategory =
        selectedCategory === 'All' || item.category === selectedCategory
      const query = searchTerm.toLowerCase().trim()
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        (item.reference && item.reference.toLowerCase().includes(query)) ||
        (item.maker && item.maker.toLowerCase().includes(query)) ||
        (item.origin && item.origin.toLowerCase().includes(query)) ||
        (item.category && item.category.toLowerCase().includes(query))
      return matchesCategory && matchesSearch
    })
  }, [catalog, selectedCategory, searchTerm])

  // Aggregate statistics
  const stats = useMemo(() => {
    const totalCount = catalog.length
    const totalValuation = catalog.reduce(
      (sum, item) => sum + (Number(item.price) || 0) * (Number(item.inventory) || 1),
      0
    )
    const categoriesCount = new Set(catalog.map((i) => i.category)).size
    const featuredCount = catalog.filter((i) => i.featured).length

    return { totalCount, totalValuation, categoriesCount, featuredCount }
  }, [catalog])

  const handleOpenCreate = () => {
    setEditingAntique(null)
    setModalOpen(true)
  }

  const handleOpenEdit = (antique) => {
    setEditingAntique(antique)
    setModalOpen(true)
  }

  const handleModalSuccess = (savedAntique, isEdit) => {
    setModalOpen(false)
    if (isEdit) {
      dispatch(productUpdated(savedAntique))
      dispatch(showToast(`Antiquity "${savedAntique.name}" record updated.`))
    } else {
      dispatch(productAdded(savedAntique))
      dispatch(showToast(`"${savedAntique.name}" successfully cataloged.`))
    }
    // Re-fetch in background to ensure total sync with backend
    dispatch(fetchProducts())
  }

  const confirmDelete = async () => {
    if (!deletingAntique) return
    setIsDeleting(true)

    try {
      await deleteAntique(deletingAntique.id)
      dispatch(productRemoved(deletingAntique.id))
      dispatch(showToast(`"${deletingAntique.name}" removed from collection.`))
      setDeletingAntique(null)
      dispatch(fetchProducts())
    } catch (err) {
      dispatch(showToast(err.message || 'Failed to remove antiquity'))
    } finally {
      setIsDeleting(false)
    }
  }

  const categoriesList = useMemo(() => {
    return ['All', ...new Set(catalog.map((i) => i.category))]
  }, [catalog])

  return (
    <div className="admin-dashboard">
      {/* Topbar */}
      <div className="admin-topbar">
        <div className="admin-topbar__title-wrap">
          <h1>
            <ShieldCheck size={28} style={{ color: 'var(--p-vintage-green)' }} />
            Curatorial Cabinet Administration
          </h1>
          <p>
            Authenticate, catalog, and manage museum-grade antiquities and provenance dossiers.
          </p>
        </div>

        <div className="admin-topbar__actions">
          {currentUser && (
            <div className="admin-user-pill">
              <span>Curator:</span>
              <strong>{currentUser.username}</strong>
            </div>
          )}

          <Link
            to="/catalog"
            className="p-btn p-btn--secondary"
            style={{ padding: '8px 14px' }}
          >
            <ArrowLeft size={15} />
            Public View
          </Link>

          <button
            type="button"
            className="p-btn p-btn--primary"
            onClick={handleOpenCreate}
          >
            <Plus size={16} />
            Acquire Antiquity
          </button>

          <button
            type="button"
            className="p-btn p-btn--secondary"
            onClick={handleLogout}
            title="Log out"
            style={{ padding: '8px 12px' }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div>
            <span className="admin-stat-card__label">Total Artifacts</span>
            <div className="admin-stat-card__number">{stats.totalCount}</div>
            <span style={{ fontSize: '0.8rem', color: 'var(--p-text-subdued)' }}>
              In active collection
            </span>
          </div>
          <div className="admin-stat-card__icon">
            <Package size={22} />
          </div>
        </div>

        <div className="admin-stat-card">
          <div>
            <span className="admin-stat-card__label">Cabinet Valuation</span>
            <div className="admin-stat-card__number">
              {formatCurrency(stats.totalValuation)}
            </div>
            <span style={{ fontSize: '0.8rem', color: 'var(--p-text-subdued)' }}>
              Total authenticated value
            </span>
          </div>
          <div className="admin-stat-card__icon">
            <DollarSign size={22} />
          </div>
        </div>

        <div className="admin-stat-card">
          <div>
            <span className="admin-stat-card__label">Curated Eras &amp; Genres</span>
            <div className="admin-stat-card__number">{stats.categoriesCount}</div>
            <span style={{ fontSize: '0.8rem', color: 'var(--p-text-subdued)' }}>
              Distinct specialties
            </span>
          </div>
          <div className="admin-stat-card__icon">
            <Layers size={22} />
          </div>
        </div>

        <div className="admin-stat-card">
          <div>
            <span className="admin-stat-card__label">Cabinet Crown Jewels</span>
            <div className="admin-stat-card__number">{stats.featuredCount}</div>
            <span style={{ fontSize: '0.8rem', color: 'var(--p-text-subdued)' }}>
              Featured on salon showcase
            </span>
          </div>
          <div className="admin-stat-card__icon">
            <Sparkles size={22} />
          </div>
        </div>
      </div>

      {/* Table Filter Controls */}
      <div className="admin-table-controls">
        <div className="admin-search-box">
          <Search size={16} style={{ color: 'var(--p-text-subdued)' }} />
          <input
            type="text"
            placeholder="Search title, reference, maker, origin..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--p-text-subdued)' }}>Category:</span>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: 'var(--p-border-radius-base)',
              border: '1px solid var(--p-border-subdued)',
              background: 'var(--p-surface)',
              fontSize: '0.9rem',
            }}
          >
            {categoriesList.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <span style={{ fontSize: '0.85rem', color: 'var(--p-text-subdued)', marginLeft: '8px' }}>
            Showing {filteredAntiques.length} of {catalog.length}
          </span>
        </div>
      </div>

      {/* Catalog Table */}
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th style={{ width: '60px' }}>Image</th>
              <th>Ref / Title</th>
              <th>Category</th>
              <th>Epoch</th>
              <th>Price</th>
              <th>Inventory</th>
              <th>Featured</th>
              <th style={{ textAlign: 'right', width: '130px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredAntiques.length > 0 ? (
              filteredAntiques.map((antique) => (
                <tr key={antique.id}>
                  <td>
                    <img
                      src={antique.image}
                      alt={antique.name}
                      className="admin-table__thumb"
                      onError={(e) => {
                        e.target.src =
                          'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="%23ccc"><rect width="48" height="48"/></svg>'
                      }}
                    />
                  </td>
                  <td>
                    <div style={{ fontWeight: '600', color: 'var(--p-text-primary)' }}>
                      {antique.name}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--p-text-subdued)', marginTop: '2px' }}>
                      <code>{antique.reference || antique.id}</code> · {antique.origin}
                    </div>
                  </td>
                  <td>
                    <span className="p-badge">{antique.category}</span>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.85rem', color: 'var(--p-text-subdued)' }}>
                      {antique.epoch || antique.yearCreated}
                    </span>
                  </td>
                  <td>
                    <strong style={{ fontFamily: 'var(--p-font-serif)', color: 'var(--p-vintage-green)' }}>
                      {formatCurrency(antique.price)}
                    </strong>
                  </td>
                  <td>
                    <span
                      style={{
                        fontSize: '0.85rem',
                        fontWeight: antique.inventory === 0 ? 'bold' : 'normal',
                        color: antique.inventory === 0 ? '#b91c1c' : 'inherit',
                      }}
                    >
                      {antique.inventory} {antique.inventory === 1 ? 'pc' : 'pcs'}
                    </span>
                  </td>
                  <td>
                    {antique.featured ? (
                      <span className="p-badge p-badge--success" style={{ fontSize: '0.75rem' }}>
                        Crown Jewel
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.8rem', color: 'var(--p-text-subdued)' }}>Standard</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div className="admin-action-btn-group" style={{ justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="admin-btn-icon"
                        onClick={() => onSelectProduct(antique)}
                        title="Preview Details"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        type="button"
                        className="admin-btn-icon"
                        onClick={() => handleOpenEdit(antique)}
                        title="Edit Record"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        type="button"
                        className="admin-btn-icon admin-btn-icon--danger"
                        onClick={() => setDeletingAntique(antique)}
                        title="Delete Antiquity"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '40px 20px' }}>
                  <p style={{ margin: 0, color: 'var(--p-text-subdued)' }}>
                    No antiquities found matching the filter criteria.
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Antique Modal */}
      {modalOpen && (
        <AntiqueFormModal
          antique={editingAntique}
          onClose={() => setModalOpen(false)}
          onSuccess={handleModalSuccess}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AnimatePresence>
        {deletingAntique && (
          <div
            className="admin-modal-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget && !isDeleting) {
                setDeletingAntique(null)
              }
            }}
          >
            <motion.div
              className="admin-modal admin-confirm-modal"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <div className="admin-modal__header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#b91c1c' }}>
                  <AlertTriangle size={20} />
                  <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Remove Antiquity</h3>
                </div>
              </div>

              <div className="admin-modal__body">
                <p style={{ margin: '0 0 12px 0' }}>
                  Are you certain you wish to deaccession and remove this artifact from the collection?
                </p>
                <div
                  style={{
                    background: 'var(--p-surface-parchment)',
                    padding: '12px',
                    borderRadius: 'var(--p-border-radius-base)',
                    border: '1px solid var(--p-border-subdued)',
                  }}
                >
                  <strong style={{ display: 'block', color: 'var(--p-text-primary)' }}>
                    {deletingAntique.name}
                  </strong>
                  <span style={{ fontSize: '0.85rem', color: 'var(--p-text-subdued)' }}>
                    {deletingAntique.reference || deletingAntique.id} · {formatCurrency(deletingAntique.price)}
                  </span>
                </div>
                <p style={{ margin: '12px 0 0 0', fontSize: '0.8rem', color: '#b91c1c' }}>
                  This action is permanent and removes the database record.
                </p>
              </div>

              <div className="admin-modal__footer">
                <button
                  type="button"
                  className="p-btn p-btn--secondary"
                  onClick={() => setDeletingAntique(null)}
                  disabled={isDeleting}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="p-btn p-btn--primary"
                  style={{ background: '#b91c1c', borderColor: '#991b1b' }}
                  onClick={confirmDelete}
                  disabled={isDeleting}
                >
                  {isDeleting ? 'Removing...' : 'Confirm Deaccession'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

AdminDashboardPage.propTypes = {
  onSelectProduct: PropTypes.func.isRequired,
}

export default AdminDashboardPage
