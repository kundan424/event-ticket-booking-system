# Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (TDD)** using **NestJS**, **PostgreSQL + Prisma**, **React**, **TypeScript**, and **Tailwind CSS**.

Users can register, log in, browse and filter upcoming events, book tickets with atomic seat locking, and cancel upcoming bookings. Administrators can create, update, delete events, and allocate additional seats.

---

## Tech Stack

- **Backend**: Node.js, TypeScript, NestJS, Prisma ORM, PostgreSQL, JWT (`@nestjs/jwt`), `bcryptjs`, `class-validator`
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Axios
- **Testing & Quality**: Jest, Supertest (backend unit & E2E), Vitest, React Testing Library (frontend), `oxlint`, ESLint

---

## Key Features & API Endpoints

| Area | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register` | Public | Register a `USER` account and return JWT |
| **Auth** | `POST /api/auth/login` | Public | Authenticate user and return JWT |
| **Events** | `GET /api/events` | Protected | List upcoming events sorted by date |
| **Events** | `GET /api/events/search` | Protected | Filter by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| **Events** | `POST /api/events` | Admin | Create an event with a unique `eventCode` |
| **Events** | `PUT /api/events/:id` | Admin | Update event details (rejects duplicate `eventCode`) |
| **Events** | `DELETE /api/events/:id` | Admin | Delete an event |
| **Seats** | `POST /api/events/:id/add-seats` | Admin | Increment `seatsAvailable` atomically |
| **Bookings** | `POST /api/events/:id/book` | Protected | Atomically book tickets (`>= 1`, `<= seatsAvailable`, future events only) |
| **Bookings** | `GET /api/bookings/me` | Protected | List logged-in user's bookings with price snapshot & status |
| **Bookings** | `POST /api/bookings/:id/cancel` | Owner | Cancel once before event start and restore seats atomically |

---

## Local Setup (Step-by-Step)

### Prerequisites

- **Node.js** (v20+ recommended) and **npm**
- **Docker** & **Docker Compose** (or a local PostgreSQL 16 instance)

### 1. Clone the repository & start PostgreSQL

From the project root:

```bash
git clone https://github.com/kundan424/event-ticket-booking-system.git
cd event-ticket-booking-system
docker compose up -d
```

> Wait until the `event-booking_db` container is healthy before running migrations.  
> *(If using an existing local PostgreSQL instance instead of Docker, create a database named `event_booking` and update `DATABASE_URL` in `backend/.env`.)*

### 2. Configure, migrate, seed, and start the Backend

Open a terminal in `backend/` and run these commands **in order**:

```bash
cd backend
npm install
```

Create `.env` from `.env.example`:

- **macOS / Linux / Git Bash**:
  ```bash
  cp .env.example .env
  ```
- **Windows PowerShell**:
  ```powershell
  Copy-Item .env.example .env
  ```

Generate the Prisma client (required before building or starting), apply migrations, seed demo data, and start the API server:

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run start:dev
```

The backend API will run at `http://localhost:3000/api`.

### 3. Start the Frontend

Open a **second terminal** in `frontend/` and run:

```bash
cd frontend
npm install
npm run dev
```

The frontend SPA will run at `http://localhost:5173` (Vite proxies `/api` requests to `http://localhost:3000`).

### Demo Accounts (created by `npm run prisma:seed`)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@example.com` | `adminpass123` |
| **User** | `user@example.com` | `password123` |

*(You can also click **Demo User** or **Demo Admin** on the `/login` page.)*

---

## Running Tests & Verification

> **Note:** Backend E2E tests (`test:e2e`) connect to PostgreSQL via `backend/.env`. Ensure PostgreSQL is running and `npm run prisma:generate` + `npm run prisma:migrate` have been executed first.

### Backend (`backend/`)

```bash
npm run test          # Unit tests
npm run test:cov      # Unit tests with coverage report
npm run test:e2e      # End-to-end API & concurrency tests (PostgreSQL required)
npm run lint          # Oxlint type-aware check
npm run build         # Production build
```

### Frontend (`frontend/`)

```bash
npm test              # Vitest + React Testing Library suite
npm run lint          # ESLint check
npm run build         # TypeScript check + Vite production build
```

### Test Report

| Suite | Scope | Command | Result |
| :--- | :--- | :--- | :--- |
| Backend Unit | Auth, Guards, Events, Bookings services | `npm run test:cov` | **6/6 suites, 36/36 tests passed** |
| Backend E2E | Auth, Guards, Events CRUD/Search, Atomic Booking & Concurrent Cancel | `npm run test:e2e` | **5/5 suites, 33/33 tests passed** |
| Frontend Unit/UI | API client, AuthContext, ProtectedRoute, Landing, Events, BookingModal, MyBookings, Admin | `npm test` | **10/10 files, 32/32 tests passed** |

---

## Screenshots

### Landing Page
![Landing Page](./screenshots/landing%20page.png)

### User Registration & Login
![Register Page](./screenshots/registerpage.png)

![Login Page](./screenshots/login%20page.png)

### Upcoming Events & Search Filters
![Events Dashboard](./screenshots/events.png)

![Event Search and Filters](./screenshots/event-search.png)

### My Bookings
![My Bookings](./screenshots/my-bookings%20.png)

### Admin Dashboard
![Admin Dashboard](./screenshots/admin-dashboard.png)

---

## My AI Usage

### AI Tools Used
- **Antigravity (AI Coding Assistant)** — Used throughout backend and frontend development alongside manual review, verification, and UI refinements.

### How I Used AI
- **Architecture & Planning**: Designed the modular NestJS structure (`auth`, `users`, `events`, `bookings`, `prisma`), Prisma schema, and React page/route hierarchy.
- **TDD Workflow (Red-Green-Refactor)**: Generated initial failing unit and E2E test suites (`test(...)` commits) before implementing each feature (`feat(...)` commits), including edge cases like duplicate `eventCode`, past-event checks, and concurrent double-cancellation tests.
- **Boilerplate & UI Implementation**: Accelerated DTO validation setup, Prisma repository queries, React components, Tailwind styling, and seed scripting, while manually reviewing business rules, transaction boundaries, and UI states.
- **Verification & Documentation**: Verified test suites, linters, production builds, and documented local setup steps.

### Reflection on Impact
Using AI under a strict Red-Green-Refactor workflow helped maintain clear separation of concerns (controller → service → repository) and high test discipline without skipping edge cases. Reviewing every generated query and transaction block—especially atomic `updateMany` checks for seat deduction and cancellation—reinforced why AI works best as a pair programmer paired with deterministic E2E tests against a real PostgreSQL database. Raw AI chat logs are stored in the [`prompts/`](./prompts) directory.
