# TaskFlow – Smart Task Management System

TaskFlow is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) productivity and task management application designed to help individuals organize daily activities, prioritize work, track deadlines, and monitor completion analytics through a clean SaaS dashboard.

---

## 1. Problem Statement

Students, developers, and professionals frequently juggle competing deadlines across work, study, and personal projects using scattered notes or spreadsheets. Without centralized status tracking, priority filtering, and deadline visibility, high-priority tasks are easily missed and productivity trends remain unclear.

---

## 2. Objectives

- Build a secure, user-scoped full-stack task management system using the MERN stack.
- Enforce strict authentication and per-user data isolation using JWT (HTTP-only cookies) and `bcryptjs`.
- Provide full CRUD task management with categories, priorities, statuses, and due dates.
- Support backend-driven search, filtering, and sorting across tasks.
- Compute real-time dashboard analytics and Recharts visualizations directly from MongoDB records.
- Deliver a responsive, minimal SaaS UI inspired by Linear, Notion, and ClickUp.
- Validate core authentication, task management, isolation, and analytics workflows with automated Jest + Supertest integration tests.

---

## 3. Features

### Authentication & Security
- User registration with full name, email, password, and confirm-password validation
- Secure login with `bcryptjs` password hashing and JWT stored in HTTP-only cookies
- Persistent session verification (`GET /api/auth/me`) and protected React routes
- Profile name update and password change (`PUT /api/auth/me`)
- Strict user ownership checks preventing cross-user task access (`403 Forbidden`)

### Task Management (CRUD)
- Create, view, edit, and delete tasks with confirmation modal
- Categories: `Work`, `Personal`, `Study`, `Projects`, `Other`
- Priorities: `Low`, `Medium`, `High`
- Statuses: `Pending`, `In Progress`, `Completed`
- Quick status toggle in Table, Card, Dashboard, and Task Details views
- Dedicated Task Details page (`/tasks/:id`) with audit timestamps (`createdAt`, `updatedAt`, `completedAt`)

### Search, Filtering & Sorting (Backend Query Powered)
- Case-insensitive search across task `title` and `description`
- Filter by `status`, `priority`, `category`, and `overdue` state
- Sort by `Newest First`, `Oldest First`, `Due: Earliest`, `Due: Latest`, and `High Priority`
- Switch between Table view and Card grid view, plus one-click filter reset

### Dashboard Analytics
- Real-time KPI cards: Total Tasks, Pending, In Progress, Completed, Overdue, and Completion Percentage
- Overall completion progress bar
- Interactive **Recharts** visualizations driven by live MongoDB data:
  1. **Task Status Distribution** (Donut chart)
  2. **Weekly Productivity** (7-day Created vs. Completed bar chart)
  3. **Priority Breakdown** (High / Medium / Low bar chart)
- Recent Tasks panel, Upcoming Deadlines & Overdue alerts, and Navbar notification popover

---

## 4. Technologies Used

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React.js 18, JavaScript (ES6+), React Hooks, React Router DOM v6, Axios, Tailwind CSS v3, Lucide React, Recharts |
| **Backend** | Node.js, Express.js, REST APIs, JSON Web Token (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `dotenv`, `cors` |
| **Database** | MongoDB, Mongoose ODM |
| **Testing** | Jest, Supertest, `mongodb-memory-server` |
| **Tooling** | Visual Studio Code, Git, GitHub, Code0 VS Code Extension, Postman |

---

## 5. Application Architecture

TaskFlow follows a decoupled client-server **MVC architecture**:

- **Frontend (`frontend/`)**: React SPA organized into `pages/`, reusable `components/`, `context/AuthContext.jsx` for session and toast state, custom hooks (`useAuth`, `useTasks`), and `services/` wrapping Axios (`withCredentials: true`).
- **Backend (`backend/`)**: Express REST API split into:
  - `config/db.js` – MongoDB connection bootstrap (server aborts startup if DB connection fails)
  - `models/` – Mongoose schemas (`User`, `Task`) with validation, password hooks, and compound indexes
  - `middleware/` – JWT verification (`authMiddleware.js`) and centralized error normalization (`errorMiddleware.js`)
  - `controllers/` – Business logic (`authController.js`, `taskController.js`)
  - `routes/` – REST endpoint definitions (`authRoutes.js`, `taskRoutes.js`)

---

## 6. Folder Structure

```text
TaskFlow/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── taskController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── models/
│   │   ├── Task.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── taskRoutes.js
│   ├── tests/
│   │   ├── auth.test.js
│   │   ├── setup.js
│   │   └── task.test.js
│   ├── utils/
│   │   └── asyncHandler.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppLayout.jsx
│   │   │   ├── EmptyState.jsx
│   │   │   ├── Loading.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── StatCard.jsx
│   │   │   ├── TaskCard.jsx
│   │   │   ├── TaskForm.jsx
│   │   │   ├── TaskModal.jsx
│   │   │   └── TaskTable.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── hooks/
│   │   │   ├── useAuth.js
│   │   │   └── useTasks.js
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── NotFound.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Settings.jsx
│   │   │   ├── TaskDetails.jsx
│   │   │   └── Tasks.jsx
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   ├── authService.js
│   │   │   └── taskService.js
│   │   ├── utils/
│   │   │   ├── formatDate.js
│   │   │   └── validation.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── index.js
│   ├── package.json
│   ├── postcss.config.js
│   └── tailwind.config.js
├── .gitignore
├── DEVELOPMENT_LOG.md
├── package.json
└── README.md
```

---

## 7. Database Schema

### `User` Collection (`backend/models/User.js`)
| Field | Type | Constraints |
| :--- | :--- | :--- |
| `name` | String | Required, trimmed, 2–80 chars |
| `email` | String | Required, unique, lowercase, regex-validated |
| `password` | String | Required, min 6 chars, `select: false`, hashed via `bcryptjs` pre-save hook |
| `createdAt` / `updatedAt` | Date | Managed automatically via `timestamps: true` |

### `Task` Collection (`backend/models/Task.js`)
| Field | Type | Constraints |
| :--- | :--- | :--- |
| `title` | String | Required, trimmed, 1–140 chars |
| `description` | String | Trimmed, max 2000 chars, default `""` |
| `category` | String | Enum: `Work`, `Personal`, `Study`, `Projects`, `Other` (default `Work`) |
| `priority` | String | Enum: `Low`, `Medium`, `High` (default `Medium`) |
| `status` | String | Enum: `Pending`, `In Progress`, `Completed` (default `Pending`) |
| `dueDate` | Date | Optional (`null` by default) |
| `completedAt` | Date | Set automatically when status becomes `Completed` |
| `user` | ObjectId | Ref `User`, required, indexed |
| `createdAt` / `updatedAt` | Date | Managed automatically via `timestamps: true` |

Indexes: `{ user: 1, createdAt: -1 }`, `{ user: 1, status: 1, priority: 1 }`, `{ user: 1, dueDate: 1 }`.

---

## 8. API Endpoints

### System Health
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Returns API and MongoDB connection status |

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register user and set HTTP-only JWT cookie |
| `POST` | `/api/auth/login` | Public | Authenticate user and set HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/auth/me` | Private | Get currently authenticated user profile |
| `PUT` | `/api/auth/me` | Private | Update user name and/or password |

### Tasks & Analytics (`/api/tasks`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/tasks/stats` | Private | Return dashboard counts, distributions, 7-day series, and deadlines |
| `GET` | `/api/tasks` | Private | List user tasks (supports `search`, `status`, `priority`, `category`, `overdue`, `sort`) |
| `POST` | `/api/tasks` | Private | Create a new task |
| `GET` | `/api/tasks/:id` | Private | Get single task by ID (owner only) |
| `PUT` | `/api/tasks/:id` | Private | Update task fields (owner only) |
| `PATCH` | `/api/tasks/:id/status` | Private | Update task status only (owner only) |
| `DELETE` | `/api/tasks/:id` | Private | Delete a task (owner only) |

---

## 9. Installation & Environment Setup

### Prerequisites
- Node.js (v18+ recommended; tested on Node `v24.12.0`)
- npm (tested on npm `11.6.2`)
- MongoDB Atlas cluster (or local MongoDB server)

### Install Dependencies
From the `TaskFlow/` project root:

```bash
cd backend
npm install

cd ../frontend
npm install
```

### Configure Local MongoDB or MongoDB Atlas

TaskFlow supports two ways to run MongoDB locally:

#### Option A: Zero-Config Local Mode (No External Account Required)
Set `MONGO_URI=local` in `backend/.env` during development (`NODE_ENV=development`). On startup, `backend/config/db.js` launches a persistent local MongoDB instance storing data inside `backend/.local-db/` (gitignored).

#### Option B: MongoDB Atlas (Cloud Database)
1. Create a free cluster in [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, allow your current IP address (or `0.0.0.0/0` for local development).
4. Copy your connection string (`mongodb+srv://<username>:<password>@...`) and replace `<username>`, `<password>`, and database name (e.g., `/taskflow`).
5. Create `backend/.env` based on `backend/.env.example`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_random_secret
CLIENT_URL=http://localhost:3000
NODE_ENV=development
```

> **Security Note:** Never commit `backend/.env` or hardcode database credentials. `.gitignore` excludes all `.env` files.

---

## 10. Running the Application Locally

Open **two separate terminals** inside Visual Studio Code:

**Terminal 1 – Backend API (`TaskFlow/backend`):**
```bash
cd backend
npm run dev
```
The Express server connects to MongoDB first and then listens on `http://localhost:5000`.

**Terminal 2 – Frontend React App (`TaskFlow/frontend`):**
```bash
cd frontend
npm start
```
The React development server launches at `http://localhost:3000` and proxies `/api/*` requests to `http://localhost:5000`.

---

## 11. Testing Instructions

Backend integration tests use **Jest**, **Supertest**, and **mongodb-memory-server** (no external database credentials required to run the test suite):

```bash
cd backend
npm test
```

The test suites (`tests/auth.test.js` and `tests/task.test.js`) cover:
- Health endpoint check (`GET /api/health`)
- Registration, duplicate email rejection, login, invalid credentials, missing fields, unauthorized access, invalid JWT, and logout
- Task creation, retrieval, single-task lookup, invalid ObjectId handling, updates, status patches, deletion
- Search, status/priority filtering, user-specific task isolation (`403 Forbidden`), and live dashboard statistics

To verify a production frontend build:
```bash
cd frontend
npm run build
```

---

## 12. Screenshots

### Login Page (`http://localhost:3000/login`)
![TaskFlow Login Page](./docs/screenshots/login.png)

### Dashboard Overview (`http://localhost:3000/dashboard`)
![TaskFlow Dashboard Overview](./docs/screenshots/dashboard.png)

### Dashboard Analytics Charts (`http://localhost:3000/dashboard`)
![TaskFlow Analytics Charts](./docs/screenshots/analytics.png)

### My Tasks Table & Filters (`http://localhost:3000/tasks`)
![TaskFlow My Tasks Table](./docs/screenshots/tasks.png)

---

## 13. AI Development Experience (Code0 VS Code Extension)

During development and review in Visual Studio Code, I used the **CodeZero (`frigga.code0`)** extension across **4 structured activities** (full logs in [DEVELOPMENT_LOG.md](./DEVELOPMENT_LOG.md)):

- **How Code0 Was Used:** Used CodeZero inside the `TaskFlow` VS Code workspace to trace backend request flows, run a multi-file JWT/authentication security audit, inspect MongoDB schema indexing and analytics queries, and plan integration test improvements.
- **Specific Tasks Assisted by Code0:**
  1. **MVC Request Flow Tracing (`taskRoutes.js` → `taskController.js` → `Task.js`):** Traced `/api/tasks` mounting in `app.js`, `router.use(protect)` middleware ordering, and controller-to-Mongoose execution; independently verified route ordering (`/stats` before `/:id`).
  2. **Authentication & Error-Handling Security Audit:** Audited `authMiddleware.js`, `authController.js`, and `errorMiddleware.js`. CodeZero confirmed bcrypt hashing (cost 10) and password exclusion, and surfaced recommendations around logout token revocation, `SameSite=Lax`/CSRF protection, login throttling, and error status normalization.
  3. **MongoDB Indexing & `/api/tasks/stats` Inspection:** Verified user-scoped compound indexes in `Task.js` and live computation of `weeklyCompletion`, `overdueList`, and `upcomingDeadlines` in `taskController.js`.
  4. **UTC Boundary Test Planning (`backend/tests/task.test.js`):** Generated a focused regression test plan (*"Cover task stats UTC boundary"*) to validate how due dates falling on the current UTC day are classified between overdue and upcoming deadlines.

---

## 14. Known Limitations

- Password reset via email (SMTP / forgot-password flow) is not implemented in this version.
- Tasks support a single assignee (the authenticated owner) rather than multi-user workspace sharing.
- Pagination is not yet added to `GET /api/tasks` (suitable for individual task lists; recommended for very large datasets).

---

## 15. Future Improvements

- Add pagination and infinite scroll on the My Tasks table.
- Add drag-and-drop Kanban board view alongside Table and Card views.
- Add recurring tasks, subtasks, and email/browser deadline reminders.
- Add frontend React Testing Library unit/component tests and GitHub Actions CI workflow.
