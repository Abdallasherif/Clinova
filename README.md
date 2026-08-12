# Clinova

Clinical work, beautifully organized.

Clinova is a MERN stack clinic and pharmacy management system built to help a medical center manage users, patients, doctors, appointments, medicines, and prescriptions in one place.

## Project Overview

Clinova was designed to solve the problems of paper-based and disconnected clinic workflows. It gives each role a clean interface and access only to the actions they are allowed to perform.

### What the system does

- Handles login and role-based access
- Lets the admin create and manage users
- Lets receptionists register patients and assign appointments
- Lets doctors view assigned patients and write prescriptions
- Lets pharmacists manage medicine inventory
- Shows dashboard statistics for fast clinic overview

## Team Members

- Abdalla Sherif - 248853
- Anan Khaled - 243893
- Farah Amr - 246677
- Hussien Mohamed - 242539
- Mennatallah Mohamed - 240222

### Team Task Split

- Abdalla Sherif: project lead, backend setup, authentication, role-based access control, API integration, deployment coordination
- Anan Khaled: frontend layout, dashboard UI, navigation, responsive design, reusable components
- Farah Amr: patients module, patient search and filtering, receptionist workflow, form validation
- Hussien Mohamed: doctors module, appointments module, doctor assignment logic, CRUD testing
- Mennatallah Mohamed: medicines and prescriptions modules, inventory tracking, documentation support, final testing

## Problem Definition

Many small clinics still rely on manual records, spreadsheet files, or separate tools for daily work. This causes:

- Lost or duplicated patient records
- Hard-to-track appointments
- Weak coordination between staff members
- Unclear prescription and medicine workflow
- Security risks when every user sees everything

Clinova solves this by centralizing the clinic workflow and applying role-based permissions.

## Scope

### Included

- Authentication and login
- Role-based authorization
- User management
- Doctor management
- Patient management
- Appointment management
- Medicine management
- Prescription management
- Dashboard statistics
- Search and filtering

### Not Included

- Online payments
- Insurance management
- SMS or email notifications
- Lab integrations
- Mobile app

## System Architecture

Clinova follows the MERN architecture:

```text
Browser
  -> React + Vite frontend
  -> Axios REST requests
  -> Express.js backend
  -> JWT authentication and role checks
  -> MongoDB Atlas database
```

### Backend flow

1. The user logs in through the React UI.
2. The frontend sends the request to the Express API.
3. The backend validates the request, checks the password, and issues a JWT.
4. The JWT is sent back to the frontend and stored locally.
5. Protected routes check the token and the user role before allowing access.

### Role model

- Admin: full access to all modules
- Doctor: sees assigned patients, appointments, and prescriptions
- Receptionist: manages patients and creates appointments
- Pharmacist: manages medicines and prescription-related work

## Main Modules

### Authentication

- Register and login
- JWT-based sessions
- Protected routes
- Current user session loading

### Users

- Admin can create users
- Role is assigned during user creation
- Doctor users automatically get linked doctor profiles when relevant

### Patients

- Create, update, delete, and search patient records
- Doctors only see assigned patients
- Receptionists can register patients

### Doctors

- Create, update, delete, and search doctors
- Doctor profiles are linked to users
- Admin and receptionist can manage doctor records depending on permissions

### Appointments

- Receptionists can create appointments and assign them to doctors
- Doctors can view their own appointments
- Search and filters help staff find records quickly

### Medicines

- Stock and inventory management
- Search by name, brand, category, and status
- Pharmacist/admin access

### Prescriptions

- Doctors can write prescriptions for assigned patients
- Medicines are linked inside prescriptions
- Pharmacists can review prescription-related data

### Dashboard

- Total patients
- Total doctors
- Total appointments
- Total medicines
- Total prescriptions
- Recent appointments
- Status summaries

## Tools and Technologies

- React
- Vite
- React Router
- Axios
- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- JWT
- bcryptjs
- cors
- dotenv
- Postman
- ESLint
- Vercel

## Project Structure

```text
server/
  config/
  middleware/
  models/
  routes/
  utils/
  server.js
  .env

client/
  public/
  src/
    components/
    lib/
    pages/
    App.jsx
    App.css
    index.css
  vercel.json

docs/
  Clinova-Documentation.md
  screenshots/
output/
  pdf/
```

## Environment Variables

### Backend `server/.env`

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
CLIENT_URL=http://localhost:5173
FRONTEND_URL=http://localhost:5173
```

### Frontend production `.env`

```env
VITE_API_URL=https://your-backend-domain
```

## API URLs

### Local

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000/api`

### Production

- Frontend: `https://clinova-six.vercel.app`
- Backend: your deployed backend domain with `/api`

### Main endpoints

| Module | Method | Endpoint | Purpose |
| --- | --- | --- | --- |
| Auth | POST | `/api/auth/register` | Register user |
| Auth | POST | `/api/auth/login` | Login user |
| Auth | GET | `/api/auth/me` | Get current user |
| Users | GET/POST/PUT/DELETE | `/api/users` | Manage users |
| Doctors | GET/POST/PUT/DELETE | `/api/doctors` | Manage doctors |
| Patients | GET/POST/PUT/DELETE | `/api/patients` | Manage patients |
| Appointments | GET/POST/PUT/DELETE | `/api/appointments` | Manage appointments |
| Medicines | GET/POST/PUT/DELETE | `/api/medicines` | Manage medicines |
| Prescriptions | GET/POST/PUT/DELETE | `/api/prescriptions` | Manage prescriptions |
| Dashboard | GET | `/api/dashboard/stats` | Get statistics |

## How To Run Locally

### 1. Install backend dependencies

```bash
cd server
npm install
```

### 2. Start backend

```bash
npm run dev
```

### 3. Install frontend dependencies

```bash
cd client
npm install
```

### 4. Start frontend

```bash
npm run dev
```

## Deployment Notes

- Frontend is configured for Vercel SPA routing
- Backend uses CORS rules that allow local development and Vercel domains
- In production, the frontend must point to the deployed backend using `VITE_API_URL`

## Documentation Files

- `docs/Clinova-Documentation.md`
- `output/pdf/Clinova-Documentation.pdf`

## Discussion Guide

If you need to explain the project tomorrow, this is the easiest way to present it:

1. Start with the problem: clinics need one place to manage daily work.
2. Explain the solution: Clinova centralizes users, patients, doctors, appointments, medicines, and prescriptions.
3. Describe the architecture: React frontend, Express backend, MongoDB database.
4. Explain roles: admin, doctor, receptionist, pharmacist.
5. Mention security: JWT authentication and role-based access control.
6. Show the API structure and main modules.
7. End with the deployment and the documentation/screenshots.

## Key Talking Points

- Clinova is not just CRUD, it is role-aware CRUD.
- Receptionists create appointments for doctors.
- Doctors work with assigned patients instead of all patients.
- Prescription creation is tied to doctor permissions.
- The dashboard gives a quick clinic overview.
- The frontend and backend are separated and can be deployed independently.

## Screenshot Section

Add GUI screenshots in `docs/screenshots/` for:

- Login page
- Dashboard page
- Users page
- Patients page
- Doctors page
- Appointments page
- Prescriptions page
- Medicines page

## Notes

- The project uses `package.json` for dependencies, not `requirements.txt`.
- `dotenv` is the package that loads environment variables from `server/.env`.
- Do not commit real secret values from `.env` or `atlas-credentials.env`.

## License

This project was created for academic and demonstration purposes.

