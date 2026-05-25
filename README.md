# Online Course Enrollment & Learning Progress Tracking System

A production-ready full-stack learning platform built with ReactJS, plain CSS, Node.js, Express.js, JWT authentication, and SQLite.

## Tech Stack

- Frontend: ReactJS, React Router DOM, Axios, plain CSS
- Backend: Node.js, Express.js, REST APIs
- Database: SQLite
- Authentication: JWT with bcrypt password hashing (`bcryptjs`)
- UI: Responsive dashboard, sidebar navigation, forms, tables, modals, loaders, empty states, and toast notifications

## Features

- JWT register, login, profile, and local storage session persistence
- Protected routes and role-based UI for Student, Instructor, Course Coordinator, and Admin
- Course CRUD for instructors/coordinators/admins
- Course search, category/difficulty/status/progress filters, and pagination
- Student enrollment with duplicate enrollment prevention
- Lesson creation and lesson completion tracking
- Assignment creation and student assignment submission
- Duplicate submission updates allowed before deadline, blocked after deadline
- Automatic progress percentage calculation
- Certificate generation after course completion
- Certificate download as an HTML document
- Notifications for enrollment, assignment, and certificate events
- Analytics dashboard with totals, completion rates, top students, recent enrollments, assignment stats, and CSV export
- Responsive glassmorphism/light admin UI with CSS Grid and Flexbox

## Folder Structure

```text
.
├── backend
│   ├── src
│   │   ├── controllers
│   │   ├── database
│   │   ├── middleware
│   │   ├── models
│   │   ├── routes
│   │   ├── services
│   │   ├── utils
│   │   ├── app.js
│   │   ├── schema.sql
│   │   ├── seed.js
│   │   └── server.js
│   └── package.json
├── frontend
│   ├── src
│   │   ├── api
│   │   ├── components
│   │   ├── context
│   │   ├── pages
│   │   ├── App.jsx
│   │   └── styles.css
│   └── package.json
└── package.json
```

## Setup

Use Node.js 24 or newer.

```bash
npm run install:all
```

Create environment files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Seed the SQLite database:

```bash
npm run seed
```

Run backend and frontend in separate terminals:

```bash
npm run dev:backend
npm run dev:frontend
```

Open `http://localhost:5173`.

## Demo Credentials

All seeded demo users use:

```text
Password123!
```

| Email | Role |
| --- | --- |
| ada@student.demo | Student |
| marcus@student.demo | Student |
| priya@student.demo | Student |
| noah@academy.demo | Instructor |
| lena@academy.demo | Instructor |
| omar@academy.demo | Course Coordinator |
| iris@academy.demo | Admin |

## Environment Variables

Backend:

- `PORT=4000`
- `CLIENT_ORIGIN=http://localhost:5173`
- `DB_FILE=./data/learning_platform.sqlite`
- `JWT_SECRET=change-this-before-deployment`
- `JWT_EXPIRES_IN=7d`

Frontend:

- `VITE_API_URL=http://localhost:4000/api`

## API Documentation

### Authentication

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register and receive JWT |
| `POST` | `/api/auth/login` | Login and receive JWT |
| `GET` | `/api/auth/profile` | Get authenticated profile |

### Courses

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/courses` | Create course |
| `GET` | `/api/courses` | List courses with filters |
| `GET` | `/api/courses/:id` | Course details |
| `PUT` | `/api/courses/:id` | Update course |
| `DELETE` | `/api/courses/:id` | Delete course |

### Enrollments, Lessons, Assignments

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/enrollments` | Enroll student |
| `GET` | `/api/enrollments/:studentId/progress` | Student progress |
| `POST` | `/api/lessons` | Create lesson |
| `GET` | `/api/lessons/:courseId` | Course lessons |
| `POST` | `/api/lessons/:lessonId/complete` | Mark lesson complete |
| `POST` | `/api/assignments` | Create assignment |
| `POST` | `/api/assignment-submissions` | Submit assignment |

### Dashboard, Certificates, Notifications

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/dashboard/summary` | Platform summary |
| `GET` | `/api/dashboard/top-students` | Leaderboard |
| `GET` | `/api/dashboard/course-completion` | Course completion analytics |
| `GET` | `/api/certificates/:studentId` | Student certificates |
| `GET` | `/api/certificates/:studentId/download?courseId=1` | Download certificate |
| `GET` | `/api/notifications` | Current user notifications |
| `PUT` | `/api/notifications/:id/read` | Mark notification read |
| `GET` | `/api/reports/progress.csv` | Export CSV progress report |

All protected APIs require:

```text
Authorization: Bearer <jwt-token>
```

## Deployment

Build the frontend:

```bash
npm run build
```

Start the backend:

```bash
npm run start
```

The Express app serves `frontend/dist` after the frontend build. For split deployment, host `frontend` on Vercel/Netlify and `backend` on Render/Railway, then set `VITE_API_URL` to the deployed API URL and `CLIENT_ORIGIN` to the frontend URL.

## Submission Checklist

- GitHub repository link: `TODO`
- Deployed/published app link: `TODO`
- Video walkthrough link: `TODO`
