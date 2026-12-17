# EventSync Architecture & Data Flow

## Overview
EventSync follows a decoupled full-stack MERN + Socket.IO architecture:

- **Frontend (`frontend/`)**: React 18 + Vite + Tailwind CSS + Recharts + `html5-qrcode` + `socket.io-client`.
- **Backend (`backend/`)**: Node.js + Express + Mongoose (MongoDB) + JWT + `bcryptjs` + `qrcode` + Socket.IO.

## 5-Step Real-Time Workflow
1. **Student Registration**: Student registers via `POST /api/auth/register` and enrolls in a workshop (`POST /api/registrations`), creating a `pending` Registration document.
2. **Registration Approval**: Admin reviews pending requests and calls `PATCH /api/registrations/:id/approve`. The backend checks workshop capacity, generates a unique `checkInId`, cryptographically random `qrToken`, and base64 QR pass PNG (`qrcode`), then emits `registration:updated` and `dashboard:stats`.
3. **Live Check-in**: Admin scans the QR pass or enters `checkInId` (`POST /api/attendance/checkin`), or a student self-checks in using their pass and the session's `checkInCode`. Duplicate check-ins and unapproved entries are rejected at both controller and MongoDB unique index levels.
4. **Live Attendance Dashboard**: `attendance:checkin` and `dashboard:stats` Socket.IO events update KPI cards, Recharts graphs, and recent check-in feeds in real time.
5. **Report Generation**: `GET /api/reports/attendance` and `GET /api/reports/attendance/csv` compile registration + attendance datasets into downloadable CSV reports.
