# MediSlot — Multi-Speciality Clinic Appointment Booking System

MediSlot is a full-stack MERN (`MongoDB` + `Express.js` + `React (Vite)` + `Node.js`) web application that replaces manual phone-and-register appointment scheduling with a role-based digital workflow. It prevents double-booked doctor time slots, computes consultation fees server-side, caches doctor listings in memory, triggers non-blocking asynchronous booking reminders, and separates **Patient**, **Doctor**, and **Admin** capabilities.

---

## Tech Stack

- **Frontend**: React 18 (Vite 6), React Router v6 (`Link`, `Navigate`, `React.lazy`, `Suspense`), Axios, Tailwind CSS v4, Lucide React icons
- **Backend**: Node.js, Express.js, Mongoose (MongoDB ODM), `jsonwebtoken`, `bcrypt`, `node-cache`, Node.js built-in `events` (`EventEmitter`), `dotenv`, `cors`
- **Database**: MongoDB (Local or MongoDB Atlas via `MONGO_URI`)

---

## What Is Included

### Key Features
- **3-Role Access Control (`patient`, `doctor`, `admin`)**:
  - **Patients** register/log in, browse available doctors with live fee calculation (20% discount on `video` visits), book conflict-free slots, filter their appointments client-side by status and visit type, and cancel `booked` appointments.
  - **Doctors** log in to `/doctor` (`DoctorPanel`), view and toggle **only their own** availability (`My Availability`), and view/progress **only their own** assigned appointments (`booked` → `checked-in` → `in-consultation` → `completed`).
  - **Admins** log in to `/admin` (`AdminPanel`), add new doctors (automatically creating a linked doctor login account), remove doctors (removing both the `Doctor` record and linked `User` account), and oversee/progress all clinic appointments.
- **Double-Booking Prevention**: Enforces slot uniqueness per `(doctorId, date, timeSlot)` for active (`status !== 'cancelled'`) bookings; dates are normalized to `00:00:00 UTC` midnight so same-day comparisons are exact. Cancelled slots immediately become available for rebooking.
- **In-Memory Caching (`node-cache`)**: `GET /api/v1/doctors` caches results under key `'doctors:all'` for `60s` and returns `X-Cache: HIT` or `X-Cache: MISS`. Cache is invalidated automatically when a doctor is created, removed, or has availability toggled.
- **Non-Blocking Event-Driven Reminders**: Booking an appointment emits `'appointment-booked'` on a shared `EventEmitter` instance. `reminderListener.js` simulates a 2-second async SMS reminder (`[REMINDER] start` → `[REMINDER] done`) inside `try/catch` without delaying the `201 Created` HTTP response.
- **Utilitarian Zero-Animation UI**: High-contrast sharp-bordered interface with CSS transitions disabled, `<LoadingSpinner />` feedback during API calls, duplicate-submit button disabling, and lazy-loaded `/doctor` and `/admin` routes (`React.lazy` + `Suspense`).

### Project Structure

```text
medislot-clinic/
├── README.md
├── backend/
│   ├── .env.example                 # Template for MONGO_URI, JWT_SECRET, PORT
│   ├── package.json                 # Scripts: start ("node server.js"), seed ("node seed.js")
│   ├── server.js                    # Express app bootstrap, middleware, routes, listener registration
│   ├── seed.js                      # Idempotent database seeder (doctors, doctor/admin/patient users)
│   ├── config/
│   │   └── db.js                    # Mongoose MongoDB connection helper
│   ├── events/
│   │   └── appointmentEvents.js     # Shared EventEmitter singleton
│   ├── listeners/
│   │   └── reminderListener.js      # Async 2s simulated SMS reminder listener for 'appointment-booked'
│   ├── middleware/
│   │   ├── requestLogger.js         # Logs [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms] on res finish
│   │   ├── authGuard.js             # Verifies Bearer JWT and sets req.user = { id, role }
│   │   ├── authorize.js             # Role guard returning 403 when role is not permitted
│   │   ├── validateAppointment.js   # Pre-DB validation for doctorId, non-past date, timeSlot, visitType
│   │   └── errorHandler.js          # 404 handler + clean JSON error mapper (400/401/409/500, no stack traces)
│   ├── models/
│   │   ├── User.js                  # Users (patient, doctor, admin); phone required for patients
│   │   ├── Doctor.js                # Doctors with consultationFee (100-5000), isAvailable, sparse userId link
│   │   └── Appointment.js           # Appointments with UTC date normalization, slots enum, compound indexes
│   ├── controllers/
│   │   ├── authController.js        # Registration (forced patient role) and JWT login (1h expiry)
│   │   ├── doctorController.js      # List (cached), /me profile, create, remove, toggle availability
│   │   └── appointmentController.js # Create (fee calc + clash check + event), my, all/doctor-scoped, cancel, status
│   └── routes/
│       ├── authRoutes.js
│       ├── doctorRoutes.js
│       └── appointmentRoutes.js
└── frontend/
    ├── .env.example                 # Template for VITE_API_URL
    ├── index.html
    ├── package.json                 # Scripts: dev, build, preview
    ├── vite.config.js               # Vite + React + Tailwind CSS v4 plugin
    └── src/
        ├── main.jsx                 # BrowserRouter + AuthProvider mount
        ├── index.css                # Tailwind import + zero-transition CSS + spinner keyframes
        ├── App.jsx                  # Routes (/, /book, /my-appointments, lazy /doctor, lazy /admin)
        ├── api/
        │   └── axiosInstance.js     # Axios client configured from VITE_API_URL + Bearer token interceptor
        ├── context/
        │   └── AuthContext.jsx      # Global { user, token, role, login, logout } persisted in localStorage
        ├── components/
        │   ├── LoadingSpinner.jsx   # Reusable circular loading indicator
        │   ├── NavBar.jsx           # Role-aware React Router navigation bar + logout
        │   ├── ProtectedRoute.jsx   # Token & role route guard
        │   └── AppointmentCard.jsx  # Presentational card (DD/MM/YYYY date, status pill, VIDEO tag, Cancel)
        └── pages/
            ├── LoginPage.jsx        # Portal login (patient/doctor/admin) + patient registration toggle
            ├── BookAppointmentPage.jsx  # Doctor selection, slot/visitType form, render-time payable fee
            ├── MyAppointmentsPage.jsx   # Patient appointment list, 401 redirect, client-side filters, cancel
            ├── DoctorPanel.jsx      # Lazy-loaded doctor view: own availability toggle + own appointments
            └── AdminPanel.jsx       # Lazy-loaded admin view: add/remove doctors + all clinic appointments
```

---

## Setup & Running Locally

### Prerequisites
- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/medislot`) or a **MongoDB Atlas** connection string

### 1. Backend Setup

```bash
cd backend
```

Create `backend/.env` from `backend/.env.example`:

- **PowerShell**:
  ```powershell
  Copy-Item .env.example .env
  ```
- **Bash / macOS / Linux**:
  ```bash
  cp .env.example .env
  ```

Edit `backend/.env`:
```env
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=replace_with_a_strong_random_secret
PORT=5000
```

Install dependencies, seed the database, and start the API server:
```bash
npm install
npm run seed
npm start
```
The API server starts on `http://localhost:5000` (or your configured `PORT`).

### 2. Frontend Setup

Open a second terminal:
```bash
cd frontend
```

Create `frontend/.env` from `frontend/.env.example`:
- **PowerShell**:
  ```powershell
  Copy-Item .env.example .env
  ```
- **Bash / macOS / Linux**:
  ```bash
  cp .env.example .env
  ```

Edit `frontend/.env` if your backend runs on a non-default URL:
```env
VITE_API_URL=http://localhost:5000/api/v1
```

Install dependencies and run the dev server (or production build/preview):
```bash
npm install
npm run dev
```

Useful frontend commands:
- `npm run dev` — Start Vite development server (`http://localhost:5173`)
- `npm run build` — Build production bundle into `frontend/dist/` (with separate chunks for `DoctorPanel` and `AdminPanel`)
- `npm run preview` — Preview the production build locally (`http://localhost:4173`)

### Seeded Test Accounts (`backend/seed.js`)

Running `npm run seed` in `backend/` inserts 4 specialists (3 available, 1 unavailable: `Dr. Rajesh Kulkarni`) and the following accounts (default password `MediSlot123!`, configurable via `SEED_DEFAULT_PASSWORD`):

| Role | Email | Password | Notes |
| :--- | :--- | :--- | :--- |
| **Patient** | `patient@medislot.com` | `MediSlot123!` | Books, views, filters, and cancels own appointments |
| **Doctor 1** | `doctor@medislot.com` | `MediSlot123!` | Linked to `Dr. Ananya Sharma` (Cardiology) |
| **Doctor 2** | `vikram@medislot.com` | `MediSlot123!` | Linked to `Dr. Vikram Mehta` (Dermatology) |
| **Admin** | `admin@medislot.com` | `MediSlot123!` | Adds/removes doctors and oversees all appointments |

---

## Frontend Routes

| Route | Component | Access | Description |
| :--- | :--- | :--- | :--- |
| `/` | `LoginPage` | Public | Portal login (Patient / Doctor / Admin) & Patient Registration |
| `/book` | `BookAppointmentPage` | Authenticated | Book an appointment with live payable fee calculation |
| `/my-appointments` | `MyAppointmentsPage` | Authenticated | View, filter (`status`, `visitType`), and cancel `booked` appointments |
| `/doctor` | `DoctorPanel` *(lazy)* | `role === 'doctor'` | Toggle own availability and advance own appointment statuses |
| `/admin` | `AdminPanel` *(lazy)* | `role === 'admin'` | Add/remove clinic doctors and advance any appointment status |

---

## REST API Endpoints Reference (`/api/v1`)

All protected endpoints require the header:
```http
Authorization: Bearer <jwt_token>
```

Error responses follow a consistent JSON format with no stack traces:
```json
{
  "success": false,
  "message": "Error description"
}
```
Common status mappings: `400` (validation / invalid `ObjectId` / invalid transition), `401` (missing, invalid, or expired JWT), `403` (insufficient role or ownership), `404` (resource or route not found), `409` (duplicate email or double-booked slot), `500` (internal server error).

---

### Health Check

#### `GET /api/v1/health`
- **Access**: Public
- **Response (`200 OK`)**:
  ```json
  { "success": true, "status": "ok" }
  ```

---

### Authentication (`/api/v1/auth`)

#### `POST /api/v1/auth/register`
- **Access**: Public
- **Behavior**: Validates required fields, hashes password with `bcrypt`, and forces `role: 'patient'` (any client-supplied role is ignored).
- **Request Body**:
  ```json
  {
    "name": "Rohan Verma",
    "email": "rohan@example.com",
    "phone": "9876543210",
    "password": "Password123!"
  }
  ```
  - `phone` must be exactly 10 digits (`/^\d{10}$/`).
  - `password` must be at least 6 characters.
- **Responses**:
  - `201 Created`: `{ "success": true, "user": { "id", "name", "email", "phone", "role": "patient" } }`
  - `400 Bad Request`: Missing/invalid fields or validation error
  - `409 Conflict`: Email already registered

#### `POST /api/v1/auth/login`
- **Access**: Public
- **Behavior**: Verifies email and password, then issues a signed JWT containing `{ id, role }` with `1h` expiration.
- **Request Body**:
  ```json
  {
    "email": "patient@medislot.com",
    "password": "MediSlot123!"
  }
  ```
- **Responses**:
  - `200 OK`: `{ "success": true, "token": "<jwt>", "user": { "id", "name", "email", "phone", "role" } }`
  - `400 Bad Request`: Missing email or password
  - `401 Unauthorized`: Invalid credentials

---

### Doctors (`/api/v1/doctors`)

#### `GET /api/v1/doctors`
- **Access**: Public
- **Behavior**: Returns all clinic doctors sorted by name. Uses `node-cache` with key `'doctors:all'` and `60s` TTL.
- **Response Headers**: `X-Cache: MISS` (fetched from MongoDB) or `X-Cache: HIT` (served from memory).
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "doctors": [
      {
        "_id": "...",
        "name": "Dr. Ananya Sharma",
        "specialization": "Cardiology",
        "consultationFee": 1200,
        "isAvailable": true,
        "userId": "..."
      }
    ]
  }
  ```

#### `GET /api/v1/doctors/me`
- **Access**: `doctor` (`authGuard`, `authorize('doctor')`)
- **Behavior**: Returns the `Doctor` profile linked (`userId`) to the authenticated doctor user.
- **Responses**:
  - `200 OK`: `{ "success": true, "doctor": { ... } }`
  - `403 Forbidden`: Non-doctor role
  - `404 Not Found`: No `Doctor` document linked to this user account

#### `POST /api/v1/doctors`
- **Access**: `admin` (`authGuard`, `authorize('admin')`)
- **Behavior**: Creates a new `User` (`role: 'doctor'`) and linked `Doctor` (`isAvailable: true`), then invalidates `'doctors:all'`.
- **Request Body**:
  ```json
  {
    "name": "Dr. Meera Iyer",
    "specialization": "Pediatrics",
    "consultationFee": 600,
    "email": "meera@medislot.com",
    "password": "Password123!"
  }
  ```
  - `consultationFee` must be between `100` and `5000`.
  - `password` must be at least 6 characters.
- **Responses**:
  - `201 Created`: `{ "success": true, "doctor": { ... } }`
  - `400 Bad Request`: Invalid/missing fields or fee out of range
  - `403 Forbidden`: Non-admin role
  - `409 Conflict`: Email already exists

#### `PATCH /api/v1/doctors/:id`
- **Access**: `doctor` (own profile only) or `admin` (`authGuard`, `authorize('doctor', 'admin')`)
- **Behavior**: Toggles `isAvailable` on the target doctor and deletes `'doctors:all'` from cache. A `doctor` attempting to modify another doctor's `:id` receives `403`.
- **Responses**:
  - `200 OK`: `{ "success": true, "doctor": { ... } }`
  - `400 Bad Request`: Invalid `:id`
  - `403 Forbidden`: Insufficient role or doctor trying to toggle another doctor
  - `404 Not Found`: Doctor not found

#### `DELETE /api/v1/doctors/:id`
- **Access**: `admin` (`authGuard`, `authorize('admin')`)
- **Behavior**: Deletes the `Doctor` document, deletes its linked `User` account (if present), and invalidates `'doctors:all'`.
- **Responses**:
  - `200 OK`: `{ "success": true, "message": "Doctor removed successfully", "deletedId": "..." }`
  - `400 Bad Request`: Invalid `:id`
  - `403 Forbidden`: Non-admin role
  - `404 Not Found`: Doctor not found

---

### Appointments (`/api/v1/appointments`)

#### `POST /api/v1/appointments`
- **Access**: `patient` (`authGuard`, `authorize('patient')`, `validateAppointment`)
- **Request Body**:
  ```json
  {
    "doctorId": "<doctor_object_id>",
    "date": "2026-12-12",
    "timeSlot": "10:00",
    "visitType": "video"
  }
  ```
  - **Allowed `timeSlot` values**: `'09:00'`, `'09:30'`, `'10:00'`, `'10:30'`, `'11:00'`, `'11:30'`, `'12:00'`, `'12:30'`
  - **Allowed `visitType` values**: `'in-person'`, `'video'`
  - **`date`**: Must be valid and not in the past (normalized to `00:00:00 UTC`).
- **Business Rules**:
  1. Returns `400` if the doctor does not exist or `isAvailable` is `false`.
  2. Returns `409` if a non-cancelled appointment already exists for `(doctorId, date, timeSlot)`.
  3. Computes `fee` server-side (ignores any client `fee`): `doctor.consultationFee` for `'in-person'`, or `Math.round(doctor.consultationFee * 0.8)` for `'video'`.
  4. Generates a unique `appointmentNo` (`MS` + timestamp + random digits), saves with `status: 'booked'`, emits `'appointment-booked'`, and immediately responds `201`.
- **Responses**:
  - `201 Created`: `{ "success": true, "appointment": { ... } }`
  - `400 Bad Request`: Validation failure or unavailable/missing doctor
  - `403 Forbidden`: Non-patient role
  - `409 Conflict`: Slot already booked

#### `GET /api/v1/appointments/my`
- **Access**: `patient` (`authGuard`, `authorize('patient')`)
- **Behavior**: Returns the authenticated patient's appointments sorted newest first (`date: -1`), populated with `doctorId` (`name`, `specialization`).
- **Responses**:
  - `200 OK`: `{ "success": true, "appointments": [ ... ] }`
  - `401 Unauthorized` / `403 Forbidden`

#### `GET /api/v1/appointments`
- **Access**: `doctor` (own appointments) or `admin` (all appointments) (`authGuard`, `authorize('doctor', 'admin')`)
- **Behavior**:
  - If `role === 'doctor'`, resolves the doctor profile from `userId` and returns only appointments where `doctorId` matches that doctor.
  - If `role === 'admin'`, returns all clinic appointments.
  - Sorted by `date: -1, timeSlot: 1, createdAt: -1`, populated with `patientId` (`name`, `email`, `phone`) and `doctorId` (`name`, `specialization`).
- **Responses**:
  - `200 OK`: `{ "success": true, "appointments": [ ... ] }`
  - `403 Forbidden`: Patient role
  - `404 Not Found`: Doctor user has no linked `Doctor` profile

#### `PATCH /api/v1/appointments/:id/cancel`
- **Access**: Appointment owner (`authGuard`)
- **Behavior**: Verifies `appointment.patientId === req.user.id` (`403` otherwise) and `status === 'booked'` (`400` otherwise). Sets `status = 'cancelled'`, freeing the slot for future bookings.
- **Responses**:
  - `200 OK`: `{ "success": true, "appointment": { ... } }`
  - `400 Bad Request`: Invalid `:id` or appointment is not in `'booked'` status
  - `403 Forbidden`: Not the appointment owner
  - `404 Not Found`: Appointment not found

#### `PATCH /api/v1/appointments/:id/status`
- **Access**: `doctor` (own appointments only) or `admin` (`authGuard`, `authorize('doctor', 'admin')`)
- **Request Body** (optional):
  ```json
  { "status": "checked-in" }
  ```
- **Behavior**: Advances status strictly one step forward in sequence:
  `booked` → `checked-in` → `in-consultation` → `completed`.
  Any backward, skipped, or invalid transition returns `400`. A `doctor` attempting to advance another doctor's appointment receives `403`.
- **Responses**:
  - `200 OK`: `{ "success": true, "appointment": { ... } }`
  - `400 Bad Request`: Invalid `:id` or invalid/terminal status transition
  - `403 Forbidden`: Insufficient role or doctor modifying another doctor's appointment
  - `404 Not Found`: Appointment not found
