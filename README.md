# 📊 Excel Analytics Dashboard

A production-ready full-stack web application for uploading Excel/CSV files, exploring the data, and generating automatic statistics, charts, AI-style insights, business scores and exportable reports — with a Power BI / Looker-inspired UI.

## ✨ Features

- **Authentication** — register, login, logout, JWT, bcrypt password hashing, "remember me" (30-day token), protected routes. The first registered account automatically becomes **admin**.
- **File upload** — drag & drop `.xlsx` / `.xls` / `.csv` (up to 10MB). Files are stored on **Cloudinary** (raw storage); parsed rows and analytics are stored in MongoDB.
- **Analytics dashboard** — animated stat cards: total records, columns, files, missing values, average/highest/lowest values, recent uploads.
- **Data preview** — server-driven table with pagination, full-text search, column sorting, and per-column filters.
- **Visualization** — chart builder with selectable X axis, Y axis and chart type: bar, line, area, pie, scatter, radar, histogram, box plot, correlation heat map. Numeric columns are auto-detected. Colors come from a CVD-validated palette with full dark-mode variants.
- **AI insights** — mean/median/mode/variance/std-dev, min/max, growth rate, monthly & quarterly trends, top/bottom 10 records, frequent & rare values, missing-data analysis, duplicates, IQR outlier detection.
- **AI suggestions & conclusions** — business recommendations, risk factors, growth opportunities, executive summary, key findings and final conclusion.
- **Scores & predictions** — Business Health (0–100), Performance, Data Quality, plus linear-regression trend predictions with confidence levels.
- **Export** — PDF report (jsPDF), Excel workbook, CSV, and PNG chart snapshots.
- **User file management** — upload history, rename, delete, favorites.
- **Admin panel** — view/delete users, view/delete any file, storage usage, platform analytics (uploads per day).
- **UI** — dark/light mode, responsive layout, loading skeletons, toast notifications, framer-motion animations.
- **Security** — Helmet, rate limiting, express-validator input validation, mongo-sanitize, CORS allowlist, JWT, bcrypt.

## 🧱 Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, shadcn-style UI, Recharts, React Router 7, Axios, framer-motion, sonner |
| Backend | Node.js, Express 4 |
| Database | MongoDB (Mongoose 8) |
| File storage | Cloudinary (raw assets) |
| Auth | JWT + bcrypt |
| Parsing | Multer (memory) + SheetJS (xlsx) |
| Export | jsPDF + autotable, SheetJS, file-saver |
| Deploy | Docker + docker-compose, Nginx |

## 📁 Folder Structure

```
e-comerse/
├── backend/
│   ├── server.js                 # entrypoint
│   ├── src/
│   │   ├── app.js                # express app + middleware + routes
│   │   ├── config/               # db.js, cloudinary.js
│   │   ├── models/               # User.js, Dataset.js
│   │   ├── controllers/          # auth, file, analytics, admin
│   │   ├── routes/               # route definitions + validation
│   │   ├── middleware/           # auth, admin, upload, rate limit, errors
│   │   └── utils/                # excelParser, statistics, analyticsEngine,
│   │                             # insightGenerator, generateToken
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/           # ui/ (shadcn-style), layout/, charts/,
│   │   │                         # dashboard/, data/, insights/, upload/
│   │   ├── pages/                # Login, Register, Dashboard, Upload,
│   │   │                         # Files, FileDetail, Admin, NotFound
│   │   ├── context/              # AuthContext, ThemeContext
│   │   ├── hooks/                # useAuth, useTheme, useDebounce, useFetch
│   │   ├── services/             # axios API layer
│   │   └── lib/                  # utils, chartColors, chartData, exportUtils
│   ├── Dockerfile + nginx.conf
│   └── .env.example
└── docker-compose.yml
```

## 🚀 Getting Started

### Prerequisites

- Node.js ≥ 18
- MongoDB (local install or [Atlas](https://www.mongodb.com/atlas))
- A free [Cloudinary](https://cloudinary.com) account (cloud name + API key/secret from the dashboard)

### 1. Environment variables

**backend/.env** (copy from `backend/.env.example`):

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://localhost:27017/excel_analytics
JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
MAX_FILE_SIZE_MB=10
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

**frontend/.env** (copy from `frontend/.env.example`):

```env
VITE_API_URL=http://localhost:5000/api
```

### 2. MongoDB setup

- **Local:** install MongoDB Community Server and it runs on `mongodb://localhost:27017`. The `excel_analytics` database and collections are created automatically on first write.
- **Atlas:** create a free cluster → Database Access (user + password) → Network Access (allow your IP) → copy the connection string into `MONGO_URI`.

### 3. Run the backend

```bash
cd backend
npm install
npm run dev        # nodemon, http://localhost:5000
# or: npm start    # production
```

### 4. Run the frontend

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Register an account — **the first account becomes admin**.

## 🐳 Docker Deployment

One command runs MongoDB + backend + frontend:

```bash
# provide secrets via environment or a .env file next to docker-compose.yml
JWT_SECRET=supersecret \
CLOUDINARY_CLOUD_NAME=xxx CLOUDINARY_API_KEY=xxx CLOUDINARY_API_SECRET=xxx \
docker compose up --build
```

- Frontend → http://localhost:3000
- API → http://localhost:5000/api
- MongoDB → localhost:27017 (volume-persisted)

For a real deployment, set `CLIENT_URL` on the backend to your public frontend origin and build the frontend with `VITE_API_URL` pointing at your public API URL (see the `args:` block in `docker-compose.yml`).

## 🔌 API Overview

| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login (`remember` for 30-day token) |
| GET | `/api/auth/me` | Current user |
| POST | `/api/files/upload` | Upload + parse + analyze (multipart `file`) |
| GET | `/api/files` | List my files |
| GET | `/api/files/:id` | File meta + analytics + insights |
| GET | `/api/files/:id/data` | Rows (page, limit, search, sortBy, sortDir, filterColumn, filterValue) |
| PATCH | `/api/files/:id` | Rename / favorite |
| DELETE | `/api/files/:id` | Delete file (DB + Cloudinary) |
| GET | `/api/analytics/dashboard` | Aggregated dashboard stats |
| GET | `/api/analytics/:id` | Full analytics for one file |
| GET | `/api/admin/users` | All users (admin) |
| DELETE | `/api/admin/users/:id` | Delete user + their files (admin) |
| GET | `/api/admin/files` | All files (admin) |
| DELETE | `/api/admin/files/:id` | Delete any file (admin) |
| GET | `/api/admin/analytics` | Platform usage (admin) |

## 📝 Notes

- Parsed rows are capped at **20,000 per file** to keep MongoDB documents comfortably under the 16MB limit; the original file on Cloudinary always retains everything.
- "AI" insights are generated by a deterministic statistical rules engine (no external LLM calls), so they are instant, free and reproducible.
- Charts use a colorblind-validated categorical palette with separate light/dark steps; categories beyond 8 fold into "Other".

## 📄 License

MIT
