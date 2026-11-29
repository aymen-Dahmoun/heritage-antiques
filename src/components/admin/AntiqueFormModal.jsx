import { useState, useRef, useEffect } from 'react'
import PropTypes from 'prop-types'
import { X, AlertCircle, Image as ImageIcon, Check } from 'lucide-react'
import { createAntique, updateAntique } from '../../utils/api'

const CATEGORIES = [
  'Horology',
  'Numismatics',
  'Scientific Instruments',
  'Manuscript',
  'Ceramics',
  'Sculpture',
  'Jewelry',
  'Cartography',
  'Arms & Armor',
  'Decorative Arts',
  'Textiles',
  'Other',
]

function AntiqueFormModal({ antique, onClose, onSuccess }) {
  const isEditing = Boolean(antique && antique.id)
  const fileInputRef = useRef(null)

  const [formData, setFormData] = useState({
    name: antique?.name || '',
    category: antique?.category || 'Horology',
    epoch: antique?.epoch || '',
    yearCreated: antique?.yearCreated !== undefined ? antique?.yearCreated : '',
    price: antique?.price !== undefined ? antique?.price : '',
    inventory: antique?.inventory !== undefined ? antique?.inventory : 1,
    featured: Boolean(antique?.featured),
    maker: antique?.maker || '',
    origin: antique?.origin || '',
    materials: antique?.materials || '',
    dimensions: antique?.dimensions || '',
    condition: antique?.condition || '',
    certificate: antique?.certificate || '',
    summary: antique?.summary || '',
    description: antique?.description || '',
    provenance: antique?.provenance || '',
    imageAlt: antique?.imageAlt || '',
  })

  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(antique?.image || '')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    // 5MB limit check (5 * 1024 * 1024 bytes)
    if (file.size > 5 * 1024 * 1024) {
      setError(`Image "${file.name}" is ${(file.size / (1024 * 1024)).toFixed(2)}MB. Maximum allowed image size is 5MB.`)
      return
    }

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPEG, PNG, WebP, GIF, AVIF).')
      return
    }

    setError('')
    setImageFile(file)
    const previewUrl = URL.createObjectURL(file)
    setImagePreview(previewUrl)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!formData.name.trim()) {
      setError('Artifact name is required.')
      return
    }
    if (!formData.price || isNaN(Number(formData.price)) || Number(formData.price) <= 0) {
      setError('Please provide a valid price greater than 0.')
      return
    }

    if (!isEditing && !imageFile && !imagePreview) {
      setError('An antique photograph (up to 5MB) is required.')
      return
    }

    setSubmitting(true)

    try {
      const data = new FormData()
      data.append('name', formData.name.trim())
      data.append('category', formData.category)
      data.append('epoch', formData.epoch)
      data.append('yearCreated', formData.yearCreated || 0)
      data.append('price', formData.price)
      data.append('inventory', formData.inventory)
      data.append('featured', formData.featured ? 'true' : 'false')
      data.append('maker', formData.maker)
      data.append('origin', formData.origin)
      data.append('materials', formData.materials)
      data.append('dimensions', formData.dimensions)
      data.append('condition', formData.condition)
      data.append('certificate', formData.certificate)
      data.append('summary', formData.summary)
      data.append('description', formData.description)
      data.append('provenance', formData.provenance)
      data.append('imageAlt', formData.imageAlt || formData.name)

      if (imageFile) {
        data.append('image', imageFile)
      } else if (isEditing && antique?.image) {
        data.append('image', antique.image)
      }

      let result
      if (isEditing) {
        result = await updateAntique(antique.id, data)
      } else {
        result = await createAntique(data)
      }

      onSuccess(result, isEditing)
    } catch (err) {
      setError(err.message || 'Failed to preserve antiquity record')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="admin-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="admin-modal" role="dialog" aria-modal="true">
        <div className="admin-modal__header">
          <div>
            <h2>{isEditing ? `Edit Antiquity · ${antique.reference || antique.id}` : 'Register New Antiquity'}</h2>
            <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: 'var(--p-text-subdued)' }}>
              {isEditing
                ? 'Update curatorial details and provenance notes.'
                : 'Catalog a newly acquired artifact with authenticated documentation.'}
            </p>
          </div>
          <button
            type="button"
            className="admin-btn-icon"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <div className="admin-modal__body">
            {error && (
              <div className="admin-alert-error" role="alert">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            <div className="admin-form-grid">
              {/* Image Upload Zone */}
              <div className="admin-form-grid--full admin-form-group">
                <label>
                  <span>Artifact Photograph (Local Disk Storage, &le; 5MB)</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--p-text-subdued)' }}>
                    Saved to server/files/images
                  </span>
                </label>

                <div
                  className="admin-image-upload-zone"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    style={{ display: 'none' }}
                    onChange={handleFileChange}
                  />

                  {imagePreview ? (
                    <div className="admin-image-preview-wrap">
                      <img
                        src={imagePreview}
                        alt="Antique preview"
                        className="admin-image-preview"
                      />
                      <div className="admin-image-details">
                        <p style={{ margin: '0 0 4px 0', fontWeight: '600', fontSize: '0.9rem' }}>
                          {imageFile ? imageFile.name : 'Current catalog image'}
                        </p>
                        <span className="admin-image-size-badge">
                          {imageFile
                            ? `${(imageFile.size / 1024).toFixed(1)} KB`
                            : 'On Server'}
                        </span>
                        <p style={{ margin: '6px 0 0 0', fontSize: '0.8rem', color: 'var(--p-vintage-green)' }}>
                          Click to select a different image (&le; 5MB)
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div style={{ padding: '16px 0' }}>
                      <ImageIcon
                        size={36}
                        style={{ color: 'var(--p-vintage-green)', margin: '0 auto 8px auto', display: 'block' }}
                      />
                      <p style={{ margin: 0, fontWeight: '600', fontSize: '0.95rem' }}>
                        Click to upload artifact photograph
                      </p>
                      <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: 'var(--p-text-subdued)' }}>
                        JPEG, PNG, WebP up to 5MB
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Title & Category */}
              <div className="admin-form-group">
                <label htmlFor="modal-name">Artifact Title *</label>
                <input
                  id="modal-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g., Persian Brass Astrolabe"
                  required
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="modal-category">Category *</label>
                <select
                  id="modal-category"
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  required
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Epoch & Year */}
              <div className="admin-form-group">
                <label htmlFor="modal-epoch">Epoch / Century Label</label>
                <input
                  id="modal-epoch"
                  type="text"
                  name="epoch"
                  value={formData.epoch}
                  onChange={handleInputChange}
                  placeholder="e.g., 18th century, c. 450–400 BCE"
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="modal-year">Year Created (Numerical)</label>
                <input
                  id="modal-year"
                  type="number"
                  name="yearCreated"
                  value={formData.yearCreated}
                  onChange={handleInputChange}
                  placeholder="e.g., 1750 or -450 for BCE"
                />
              </div>

              {/* Price & Inventory */}
              <div className="admin-form-group">
                <label htmlFor="modal-price">Price (USD) *</label>
                <input
                  id="modal-price"
                  type="number"
                  name="price"
                  step="0.01"
                  min="0"
                  value={formData.price}
                  onChange={handleInputChange}
                  placeholder="e.g., 21000"
                  required
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="modal-inventory">Inventory Available</label>
                <input
                  id="modal-inventory"
                  type="number"
                  name="inventory"
                  min="0"
                  value={formData.inventory}
                  onChange={handleInputChange}
                />
              </div>

              {/* Maker & Origin */}
              <div className="admin-form-group">
                <label htmlFor="modal-maker">Maker / Mint / Workshop</label>
                <input
                  id="modal-maker"
                  type="text"
                  name="maker"
                  value={formData.maker}
                  onChange={handleInputChange}
                  placeholder="e.g., John Harrison, Athens Mint"
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="modal-origin">Origin / Provenance Geography</label>
                <input
                  id="modal-origin"
                  type="text"
                  name="origin"
                  value={formData.origin}
                  onChange={handleInputChange}
                  placeholder="e.g., London, England"
                />
              </div>

              {/* Materials & Dimensions */}
              <div className="admin-form-group">
                <label htmlFor="modal-materials">Materials & Construction</label>
                <input
                  id="modal-materials"
                  type="text"
                  name="materials"
                  value={formData.materials}
                  onChange={handleInputChange}
                  placeholder="e.g., Gilt brass, steel, and mahogany"
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="modal-dimensions">Dimensions & Weight</label>
                <input
                  id="modal-dimensions"
                  type="text"
                  name="dimensions"
                  value={formData.dimensions}
                  onChange={handleInputChange}
                  placeholder="e.g., 13.2 cm diameter; 4.1 kg"
                />
              </div>

              {/* Condition & Certificate */}
              <div className="admin-form-group">
                <label htmlFor="modal-condition">Condition Statement</label>
                <input
                  id="modal-condition"
                  type="text"
                  name="condition"
                  value={formData.condition}
                  onChange={handleInputChange}
                  placeholder="e.g., Excellent; original movement, conserved"
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="modal-certificate">Certification / Analysis</label>
                <input
                  id="modal-certificate"
                  type="text"
                  name="certificate"
                  value={formData.certificate}
                  onChange={handleInputChange}
                  placeholder="e.g., Certificate of authenticity & TL dating"
                />
              </div>

              {/* Featured Checkbox */}
              <div className="admin-form-grid--full" style={{ margin: '8px 0' }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                  }}
                >
                  <input
                    type="checkbox"
                    name="featured"
                    checked={formData.featured}
                    onChange={handleInputChange}
                    style={{ width: 'auto', accentColor: 'var(--p-vintage-green)' }}
                  />
                  <span>Feature on Cabinet Showcase (Homepage crown jewels)</span>
                </label>
              </div>

              {/* Summary */}
              <div className="admin-form-grid--full admin-form-group">
                <label htmlFor="modal-summary">Summary (One-line curatorial hook)</label>
                <input
                  id="modal-summary"
                  type="text"
                  name="summary"
                  value={formData.summary}
                  onChange={handleInputChange}
                  placeholder="e.g., The precision timekeeper that changed how the world measured longitude at sea."
                />
              </div>

              {/* Full Description */}
              <div className="admin-form-grid--full admin-form-group">
                <label htmlFor="modal-desc">Detailed Historical Narrative</label>
                <textarea
                  id="modal-desc"
                  name="description"
                  rows={3}
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Historical context, craftsmanship, significance..."
                />
              </div>

              {/* Provenance */}
              <div className="admin-form-grid--full admin-form-group">
                <label htmlFor="modal-provenance">Documented Provenance History</label>
                <textarea
                  id="modal-provenance"
                  name="provenance"
                  rows={2}
                  value={formData.provenance}
                  onChange={handleInputChange}
                  placeholder="e.g., Royal Observatory collections, Greenwich; private collection, London."
                />
              </div>
            </div>
          </div>

          <div className="admin-modal__footer">
            <button
              type="button"
              className="p-btn p-btn--secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="p-btn p-btn--primary"
              disabled={submitting}
            >
              {submitting ? (
                'Preserving Record...'
              ) : (
                <>
                  <Check size={16} />
                  {isEditing ? 'Save Changes' : 'Catalog Antiquity'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

AntiqueFormModal.propTypes = {
  antique: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onSuccess: PropTypes.func.isRequired,
}

export default AntiqueFormModal
