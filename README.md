# EventSync – Live Workshop Check-in System

EventSync is a full-stack, real-time college workshop and event check-in management system built with **React, Vite, Tailwind CSS, Node.js, Express, MongoDB, Socket.IO, JWT, Recharts, and QR Code generation & scanning**.

## Features
- **3 Role-Based Portals**: Student, Admin / Organizer, and Mentor.
- **Approval-Gated QR Passes**: Students register for workshops; organizers approve registrations to generate unique `EVT-XXXXXX` Check-in IDs and QR codes.
- **QR Scanning & Duplicate Guard**: Scan student QR codes via camera or image upload, verify via Check-in ID, or mark attendance manually—while strictly preventing unapproved or duplicate check-ins.
- **Real-Time Live Attendance Dashboard**: Socket.IO pushes instant updates to KPI cards, Recharts graphs, and live check-in activity feeds.
- **Mentor Progress & Project Reviews**: Mentors track assigned workshops, attendance percentages, and review student project implementation progress.
- **CSV Attendance Reports**: Filter and download attendance reports in CSV format.

## Project Structure
```text
EventSync/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── seed/
│   ├── socket/
│   ├── utils/
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   └── App.jsx
│   └── package.json
├── docs/
├── .env.example
├── render.yaml
├── package.json
└── README.md
```

## Prerequisites
- **Node.js** v18+ and **npm**
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/eventsync`) or a MongoDB Atlas URI

## Installation & Running Locally

1. **Install dependencies** (from `EventSync/`):
   ```bash
   npm install
   npm run install:all
   ```

2. **Configure environment variables**:
   - Copy `backend/.env.example` to `backend/.env` and update `MONGO_URI` and `JWT_SECRET` if needed.
   - Optionally copy `frontend/.env.example` to `frontend/.env` (Vite already proxies `/api` and `/socket.io` to `http://localhost:5000` in development).

3. **Seed sample demo data** (optional—also auto-seeds on first boot when `AUTO_SEED=true`):
   ```bash
   npm run seed
   ```

4. **Start both Backend and Frontend in development mode**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`

5. **Run End-to-End API Verification Tests** (with backend server running):
   ```bash
   npm test
   ```

## Demo Credentials (Password: `Password@123`)
- **Admin / Organizer**: `admin@eventsync.edu`
- **Mentor**: `mentor.ananya@eventsync.edu`
- **Student**: `arjun@student.edu`, `priya@student.edu`, `karthik@student.edu`

## Deploying on Render
This repository includes `render.yaml` for Render Blueprint deployment:
1. Push `EventSync/` to GitHub.
2. Create a new **Blueprint** in Render pointing to the repository.
3. Set `MONGO_URI` (MongoDB Atlas), `CLIENT_URL` (your Render static site URL), and frontend `VITE_API_URL` / `VITE_SOCKET_URL` (your Render backend URL).
