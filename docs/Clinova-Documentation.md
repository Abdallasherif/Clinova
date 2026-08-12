# Clinova

Clinical work, beautifully organized.

## Project Information

**Project Name:** Clinova
**Project Type:** MERN stack pharmacy and clinic management system
**Team Members:**

- Abdalla Sherif - ID 248853
- Anan Khaled - ID 243893
- Farah Amr - ID 246677
- Hussien Mohamed - ID 242539
- Mennatallah Mohamed - ID 240222

### Team Tasks

| Member              | ID     | Assigned Tasks                                                                                                   |
| ------------------- | ------ | ---------------------------------------------------------------------------------------------------------------- |
| Abdalla Sherif      | 248853 | Project lead, backend setup, authentication, role-based access control, API integration, deployment coordination |
| Anan Khaled         | 243893 | Frontend layout, dashboard UI, navigation, responsive design, reusable components                                |
| Farah Amr           | 246677 | Patients module, patient search and filtering, receptionist workflow, form validation                            |
| Hussien Mohamed     | 242539 | Doctors module, appointments module, doctor assignment logic, CRUD testing                                       |
| Mennatallah Mohamed | 240222 | Medicines and prescriptions modules, inventory tracking, documentation support, final testing                    |

---

## 1. Introduction

Clinova is a modern clinic management system designed to organize everyday clinical workflows in one place. It supports clinic staff with patient management, doctor records, appointments, prescriptions, medicines, authentication, and role-based access control.

The application was built to replace manual workflows and scattered records with a clean digital system that is easier to use, easier to search, and safer to manage.

---

## 2. Problem Definition

Many small and medium clinics still depend on paper files, spreadsheets, or disconnected tools to manage their operations. This creates several problems:

- Patient data can be duplicated or lost.
- Appointments are hard to track and reschedule.
- Doctors and receptionists do not always share the same record.
- Prescriptions and medicines are not connected to the same workflow.
- Unauthorized users may access actions they should not perform.

Clinova solves these issues by combining the main clinic operations into one role-based web application.

---

## 3. Scope

### In Scope

- User authentication and login
- Role-based access control
- Admin account management
- Doctor management
- Patient management
- Appointment management
- Medicine inventory management
- Prescription management
- Dashboard statistics
- Search and filtering on major modules

### Out of Scope

- Online payments
- Insurance processing
- SMS or email notifications
- Lab test integration
- Mobile application
- Third-party hospital integrations

---

## 4. System Architecture

Clinova follows a standard MERN architecture:

```text
User Browser
   |
   v
React + Vite Frontend
   |
   v
Axios REST Requests
   |
   v
Express.js API Backend
   |
   +--> JWT Authentication
   +--> Role-Based Access Control
   +--> Validation and Error Handling
   |
   v
MongoDB Atlas
```

### Architecture Breakdown

- **Frontend:** A React single-page application built with Vite.
- **Backend:** Node.js and Express REST API.
- **Database:** MongoDB with Mongoose models.
- **Authentication:** JWT-based login sessions.
- **Authorization:** Role-based middleware for Admin, Doctor, Receptionist, and Pharmacist.
- **Deployment:** Frontend deployed on Vercel; backend can be deployed separately and linked through `VITE_API_URL`.

### Main Roles

- **Admin:** Full access, manages users, doctors, patients, appointments, medicines, and prescriptions.
- **Doctor:** Views assigned patients, manages appointments and prescriptions tied to their profile.
- **Receptionist:** Registers patients and creates appointments for doctors.
- **Pharmacist:** Manages medicines and prescription-related inventory workflows.

---

## 5. Tools and Technologies

| Category           | Technology    |
| ------------------ | ------------- |
| Frontend Framework | React         |
| Build Tool         | Vite          |
| Routing            | React Router  |
| HTTP Client        | Axios         |
| Backend Framework  | Express.js    |
| Runtime            | Node.js       |
| Database           | MongoDB Atlas |
| ODM                | Mongoose      |
| Authentication     | JWT           |
| Password Security  | bcryptjs      |
| CORS Handling      | cors          |
| API Testing        | Postman       |
| Deployment         | Vercel        |
| Code Quality       | ESLint        |

---

## 6. API URLs

> The application uses a base API path of `/api`.

### Local Development

- Frontend: `http://localhost:5173`
- Backend API base: `http://localhost:5000/api`

### Production

- Frontend: `https://clinova-six.vercel.app`
- Backend API base: `https://<your-backend-domain>/api`

### Main API Endpoints

| Module        | Method | Endpoint                   | Description                |
| ------------- | ------ | -------------------------- | -------------------------- |
| Auth          | POST   | `/api/auth/register`     | Register a user            |
| Auth          | POST   | `/api/auth/login`        | Login a user               |
| Auth          | GET    | `/api/auth/me`           | Get current logged-in user |
| Users         | GET    | `/api/users`             | Get all users              |
| Users         | POST   | `/api/users`             | Create a user              |
| Users         | GET    | `/api/users/:id`         | Get one user               |
| Users         | PUT    | `/api/users/:id`         | Update a user              |
| Users         | DELETE | `/api/users/:id`         | Delete a user              |
| Doctors       | GET    | `/api/doctors`           | Get all doctors            |
| Doctors       | POST   | `/api/doctors`           | Create a doctor            |
| Doctors       | GET    | `/api/doctors/:id`       | Get one doctor             |
| Doctors       | PUT    | `/api/doctors/:id`       | Update a doctor            |
| Doctors       | DELETE | `/api/doctors/:id`       | Delete a doctor            |
| Patients      | GET    | `/api/patients`          | Get all patients           |
| Patients      | POST   | `/api/patients`          | Create a patient           |
| Patients      | GET    | `/api/patients/:id`      | Get one patient            |
| Patients      | PUT    | `/api/patients/:id`      | Update a patient           |
| Patients      | DELETE | `/api/patients/:id`      | Delete a patient           |
| Appointments  | GET    | `/api/appointments`      | Get all appointments       |
| Appointments  | POST   | `/api/appointments`      | Create an appointment      |
| Appointments  | GET    | `/api/appointments/:id`  | Get one appointment        |
| Appointments  | PUT    | `/api/appointments/:id`  | Update an appointment      |
| Appointments  | DELETE | `/api/appointments/:id`  | Delete an appointment      |
| Medicines     | GET    | `/api/medicines`         | Get all medicines          |
| Medicines     | POST   | `/api/medicines`         | Create a medicine          |
| Medicines     | GET    | `/api/medicines/:id`     | Get one medicine           |
| Medicines     | PUT    | `/api/medicines/:id`     | Update a medicine          |
| Medicines     | DELETE | `/api/medicines/:id`     | Delete a medicine          |
| Prescriptions | GET    | `/api/prescriptions`     | Get all prescriptions      |
| Prescriptions | POST   | `/api/prescriptions`     | Create a prescription      |
| Prescriptions | GET    | `/api/prescriptions/:id` | Get one prescription       |
| Prescriptions | PUT    | `/api/prescriptions/:id` | Update a prescription      |
| Prescriptions | DELETE | `/api/prescriptions/:id` | Delete a prescription      |
| Dashboard     | GET    | `/api/dashboard/stats`   | Get dashboard statistics   |

---

## 7. GUI Screenshots

![1786563365508](image/Clinova-Documentation/1786563365508.png)


![1786563396423](image/Clinova-Documentation/1786563396423.png)


![1786563416559](image/Clinova-Documentation/1786563416559.png)

---

## 8. Summary

Clinova is a complete clinic management system that helps staff manage patients, doctors, appointments, medicines, and prescriptions in one place. It uses a modern MERN architecture, secure authentication, and role-based access control to keep the workflow simple, organized, and safe.
