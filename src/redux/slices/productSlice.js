import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit'
import { normalizeText } from '../../utils/search'

export const fetchProducts = createAsyncThunk(
  'products/fetchProducts',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch('/api/antiques')
      if (!response.ok) {
        throw new Error(`Failed to fetch catalog: ${response.statusText}`)
      }
      const data = await response.json()
      return data
    } catch (err) {
      return rejectWithValue(err.message || 'Unable to connect to antique catalog')
    }
  }
)

const initialState = {
  items: [],
  loading: false,
  error: null,
  searchTerm: '',
  category: 'All',
  sortOrder: 'featured',
}

const productSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {
    setSearchTerm(state, action) {
      state.searchTerm = action.payload
    },
    setCategory(state, action) {
      state.category = action.payload
    },
    setSortOrder(state, action) {
      state.sortOrder = action.payload
    },
    resetFilters(state) {
      state.searchTerm = initialState.searchTerm
      state.category = initialState.category
      state.sortOrder = initialState.sortOrder
    },
    productAdded(state, action) {
      state.items.unshift(action.payload)
    },
    productUpdated(state, action) {
      const index = state.items.findIndex((item) => item.id === action.payload.id)
      if (index !== -1) {
        state.items[index] = action.payload
      }
    },
    productRemoved(state, action) {
      state.items = state.items.filter((item) => item.id !== action.payload)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload || action.error.message
      })
  },
})

export const {
  setSearchTerm,
  setCategory,
  setSortOrder,
  resetFilters,
  productAdded,
  productUpdated,
  productRemoved,
} = productSlice.actions

export const selectCatalog = (state) => state.products.items
export const selectProductsLoading = (state) => state.products.loading
export const selectProductsError = (state) => state.products.error
export const selectSearchTerm = (state) => state.products.searchTerm
export const selectCategory = (state) => state.products.category
export const selectSortOrder = (state) => state.products.sortOrder
export const selectCatalogSize = (state) => state.products.items.length

export const selectCategories = createSelector([selectCatalog], (items) => [
  'All',
  ...new Set(items.map((item) => item.category)),
])

export const selectVisibleProducts = createSelector(
  [selectCatalog, selectSearchTerm, selectCategory, selectSortOrder],
  (items, searchTerm, category, sortOrder) => {
    const query = normalizeText(searchTerm)

    const filtered = items.filter((item) => {
      const matchesCategory =
        category === 'All' || item.category === category
      const searchableValues = [
        item.name,
        item.category,
        item.epoch,
        item.origin,
        item.maker,
        item.summary,
      ]

      return (
        matchesCategory &&
        (!query ||
          searchableValues.some((value) =>
            normalizeText(value).includes(query)
          ))
      )
    })

    const sorted = [...filtered]

    if (sortOrder === 'price-asc') {
      sorted.sort((first, second) => first.price - second.price)
    }

    if (sortOrder === 'price-desc') {
      sorted.sort((first, second) => second.price - first.price)
    }

    if (sortOrder === 'oldest') {
      sorted.sort((first, second) => first.yearCreated - second.yearCreated)
    }

    if (sortOrder === 'newest') {
      sorted.sort((first, second) => second.yearCreated - first.yearCreated)
    }

    return sorted
  }
)

export const selectHasActiveFilters = createSelector(
  [selectSearchTerm, selectCategory, selectSortOrder],
  (searchTerm, category, sortOrder) =>
    searchTerm.trim() !== '' ||
    category !== initialState.category ||
    sortOrder !== initialState.sortOrder
)

export default productSlice.reducer
