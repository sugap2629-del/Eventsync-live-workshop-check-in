# EventSync REST API Documentation

Base URL: `http://localhost:5000/api`

## Authentication
- `POST /api/auth/register` – Register a new student (`name`, `email`, `password`, `studentId`, `department`, `year`, `phone`)
- `POST /api/auth/login` – Authenticate and receive JWT (`email`, `password`)
- `GET /api/auth/me` – Get authenticated user profile *(Bearer JWT)*
- `GET /api/auth/users` – List users *(Admin)*

## Workshops
- `GET /api/workshops` – List workshops with seat & attendance metrics
- `GET /api/workshops/:id` – Get workshop details
- `POST /api/workshops` – Create workshop *(Admin)*
- `PUT /api/workshops/:id` – Update workshop *(Admin)*
- `DELETE /api/workshops/:id` – Delete workshop *(Admin)*

## Registrations
- `POST /api/registrations` – Register student for a workshop *(Student)*
- `GET /api/registrations/my` – View logged-in student's registrations & QR passes *(Student)*
- `GET /api/registrations` – List all registrations with filters *(Admin, Mentor)*
- `PATCH /api/registrations/:id/approve` – Approve registration & generate QR pass *(Admin)*
- `PATCH /api/registrations/:id/reject` – Reject registration with reason *(Admin)*

## Attendance & Live Stats
- `POST /api/attendance/checkin` – Validate QR payload or Check-in ID and mark attendance *(Admin, Student with venue code)*
- `POST /api/attendance/manual` – Manually mark attendance for an approved registration *(Admin)*
- `GET /api/attendance/stats` – Get live KPIs, chart data, and recent check-ins *(Admin, Mentor)*
- `GET /api/attendance` – List attendance records *(Admin, Mentor)*
- `GET /api/attendance/my` – Get student's personal attendance history *(Student)*

## Reports
- `GET /api/reports/attendance` – Get JSON attendance report *(Admin, Mentor)*
- `GET /api/reports/attendance/csv` – Download CSV attendance report *(Admin, Mentor)*

## Mentors
- `GET /api/mentors` – List mentors *(Admin, Mentor)*
- `GET /api/mentors/dashboard` – Get assigned workshops, student progress & reviews *(Mentor, Admin)*
- `POST /api/mentors/reviews` – Create or update student project review *(Mentor, Admin)*
