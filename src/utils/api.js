const TOKEN_KEY = 'heritage_admin_token'
const ADMIN_USER_KEY = 'heritage_admin_user'

export const authStorage = {
  getToken() {
    return localStorage.getItem(TOKEN_KEY)
  },
  setToken(token) {
    localStorage.setItem(TOKEN_KEY, token)
  },
  getUser() {
    try {
      const user = localStorage.getItem(ADMIN_USER_KEY)
      return user ? JSON.parse(user) : null
    } catch {
      return null
    }
  },
  setUser(user) {
    localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user))
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(ADMIN_USER_KEY)
  },
  isAuthenticated() {
    const token = this.getToken()
    if (!token) return false
    try {
      // Decode JWT payload to check expiry
      const parts = token.split('.')
      if (parts.length !== 3) return false
      const payload = JSON.parse(atob(parts[1]))
      if (payload.exp && Date.now() >= payload.exp * 1000) {
        this.clear()
        return false
      }
      return true
    } catch {
      return false
    }
  },
}

export async function loginAdmin(username, password) {
  const response = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error || 'Failed to authenticate')
  }

  authStorage.setToken(data.token)
  authStorage.setUser(data.admin)
  return data
}

export async function getAdminProfile() {
  const token = authStorage.getToken()
  if (!token) throw new Error('Not authenticated')

  const response = await fetch('/api/admin/me', {
    headers: { Authorization: `Bearer ${token}` },
  })

  const data = await response.json()
  if (!response.ok) {
    if (response.status === 401) {
      authStorage.clear()
    }
    throw new Error(data.error || 'Failed to retrieve admin profile')
  }

  return data
}

export async function createAntique(formData) {
  const token = authStorage.getToken()
  if (!token) throw new Error('Admin authentication required')

  const response = await fetch('/api/antiques', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      // Note: Do not set Content-Type header when sending FormData; browser sets it with boundary automatically
    },
    body: formData,
  })

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error || 'Failed to create antique')
  }

  return data
}

export async function updateAntique(id, formData) {
  const token = authStorage.getToken()
  if (!token) throw new Error('Admin authentication required')

  const response = await fetch(`/api/antiques/${id}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  })

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error || 'Failed to update antique')
  }

  return data
}

export async function deleteAntique(id) {
  const token = authStorage.getToken()
  if (!token) throw new Error('Admin authentication required')

  const response = await fetch(`/api/antiques/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error || 'Failed to delete antique')
  }

  return data
}
