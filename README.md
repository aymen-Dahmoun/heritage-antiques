# Heritage & Co. — Vintage Antiques Platform

A bespoke eCommerce platform and curatorial salon for museum-grade antiquities, historical scientific instruments, imperial numismatics, and authenticated classical artifacts.

---

## 🏛️ Overview & Architecture

Heritage & Co. is a full-stack web application designed with a museum-grade aesthetic. The platform features an unauthenticated public gallery for collectors and an authenticated administrative salon for curatorial staff.

```
┌────────────────────────────────────────────────────────┐
│                   React 19 Frontend                    │
│   (Redux Toolkit · Framer Motion · GSAP · Lucide)      │
└───────────────────────────┬────────────────────────────┘
                            │ /api/* & /files/* (Vite Proxy)
┌───────────────────────────▼────────────────────────────┐
│                  Express.js Backend                    │
│         (JWT Auth · Multer Uploads · CORS)             │
└─────────────┬────────────────────────────┬─────────────┘
              │                            │
┌─────────────▼──────────────┐ ┌───────────▼─────────────┐
│    SQLite Database (WAL)   │ │  Local Disk Image Store │
│ (better-sqlite3: 20 items) │ │   server/files/images/  │
└────────────────────────────┘ └─────────────────────────┘
```

- **Frontend**: React 19, Redux Toolkit, Framer Motion, GSAP, Lucide Icons, Vite
- **Backend**: Express.js (Node.js ES Modules)
- **Database**: SQLite via `better-sqlite3` with Write-Ahead Logging (WAL)
- **Authentication**: Minimal JWT authentication for Administrator/Curator access
- **Image Storage**: Local disk storage (`server/files/images/`) served statically at `/files/images/`, with strict validation ($\le$ 5MB per upload)

---

## ✨ Key Features

### 1. Public Collector Experience (No Authentication Required)
- **Curated Catalog**: Browse 20 authenticated historical artifacts spanning horology, numismatics, scientific instruments, manuscripts, and classical antiquities.
- **Dynamic Search & Filtering**: Multi-field search (title, maker, origin, epoch) and category filtering.
- **Sorting**: Order by price (ascending/descending), antiquity date (oldest/newest), or featured status.
- **Detailed Artifact Dossiers**: Modal view with historical context, materials, provenance, dimensions, and conservation notes.
- **Collector's Cabinet (Cart)**: Reserve pieces directly with inventory limits and real-time state persistence.

### 2. Curatorial Administration (`/admin`)
- **Secure Access**: Protected routes guarded by JWT authentication.
- **Cabinet Metrics**: Real-time overview of total inventory count, cumulative valuation, represented genres, and featured pieces.
- **Catalog Management**: Live table with search, category filtering, quick preview, edit, and deletion.
- **Acquire Antiquity Form**:
  - Full metadata creation (title, category, epoch, year created, price, maker, provenance, etc.).
  - Local disk image upload with live drag-and-drop/file selector and preview.
  - Client-side and server-side **5MB file size limit enforcement**.
- **Real-Time Synchronisation**: Changes made in the admin panel propagate instantly to the public catalog via Redux.

---

## 🚀 Getting Started

### Prerequisites
- Node.js $\ge$ 18 (Node 20+ or 22+ recommended)
- npm $\ge$ 9

### 1. Install Dependencies
```bash
# Install frontend root dependencies
npm install

# Install backend dependencies
cd server && npm install && cd ..
```

### 2. Run in Development Mode
To start both the backend API (`http://localhost:5000`) and the Vite frontend (`http://localhost:5173`) concurrently:
```bash
npm run dev
```

### Alternatively, run services independently:
```bash
# Run backend only (port 5000)
npm run server

# Run backend with auto-reload (watch mode)
npm run dev:server

# Run frontend only (port 5173)
npm run dev:client
```

---

## 🔐 Administrator Access & Credentials

Customers explore and reserve items without requiring an account. Only curatorial administrators can register, update, or deaccession artifacts.

- **Admin Login Route**: [`/admin/login`](http://localhost:5173/admin/login)
- **Admin Dashboard Route**: [`/admin`](http://localhost:5173/admin)
- **Default Username**: `admin`
- **Default Password**: `admin123`

### Environment Configuration (`server/.env`)
| Variable | Default Value | Description |
|---|---|---|
| `PORT` | `5000` | Port for the Express backend server |
| `JWT_SECRET` | `heritage_antiques_jwt_secret_key_2026_xyz` | Secret key for signing admin JWT session tokens |
| `ADMIN_USERNAME` | `admin` | Default admin username (seeded on first database run) |
| `ADMIN_PASSWORD` | `admin123` | Default admin password (hashed with bcrypt) |

---

## 📡 REST API Reference

### Public Endpoints
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service health check and uptime |
| `GET` | `/api/antiques` | List all antiques (supports `?category=...&search=...&sort=...`) |
| `GET` | `/api/antiques/:id` | Get dossier for a specific antiquity |
| `GET` | `/files/images/:filename` | Statically served local disk artifact photograph |

### Administrator Endpoints (Requires `Authorization: Bearer <token>`)
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/admin/login` | Authenticate curator credentials and receive JWT token |
| `GET` | `/api/admin/me` | Retrieve active curator profile |
| `POST` | `/api/antiques` | Catalog new antiquity (`multipart/form-data` with `image` $\le$ 5MB) |
| `PUT` | `/api/antiques/:id` | Update antiquity dossier and/or replace photograph |
| `DELETE` | `/api/antiques/:id` | Deaccession antiquity from database and clean disk |

---

## 🧪 Automated Verification

The test suite validates database initialization, product seeding, public access, JWT token enforcement, image uploads, 5MB upload rejection, and CRUD workflows:

```bash
node server/test-api.js
```

---

## 📂 Project Structure

```
heritage-antiques/
├── server/
│   ├── files/
│   │   └── images/          # Local disk image storage (max 5MB per upload)
│   ├── middleware/
│   │   ├── auth.js          # JWT authentication middleware
│   │   └── upload.js        # Multer disk storage and 5MB filter
│   ├── routes/
│   │   ├── antiques.js      # CRUD routes for catalog items
│   │   └── auth.js          # Admin login and session routes
│   ├── db.js                # SQLite database connection and auto-seeding
│   ├── seed-data.json       # Initial 20 historical items
│   ├── server.js            # Express server entrypoint
│   ├── test-api.js          # 12 automated verification tests
│   ├── .env.example
│   └── package.json
├── src/
│   ├── components/
│   │   ├── admin/           # Admin modals (AntiqueFormModal)
│   │   ├── cart/            # Drawer, CartItem, CartSummary
│   │   ├── layout/          # Navbar, Footer, Banner
│   │   ├── products/        # ProductCard, ProductCatalog, ProductModal
│   │   └── ui/              # Toast notifications
│   ├── pages/
│   │   ├── admin/           # AdminLoginPage, AdminDashboardPage
│   │   ├── AboutPage.jsx
│   │   ├── CatalogPage.jsx
│   │   ├── InquirePage.jsx
│   │   └── LandingPage.jsx
│   ├── redux/
│   │   ├── slices/          # productSlice (asyncThunk), cartSlice, uiSlice
│   │   └── store.js
│   ├── styles/              # Design system tokens and styles
│   ├── utils/
│   │   ├── api.js           # API client and auth storage helper
│   │   └── currency.js
│   ├── App.jsx
│   └── main.jsx
├── eslint.config.js
├── vite.config.js
└── package.json
```

---

## 📜 License & Curatorial Note

All item descriptions, provenance records, and images are for demonstrative museum portfolio purposes.
