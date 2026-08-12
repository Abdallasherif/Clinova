import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import DoctorsPage from "./pages/DoctorsPage";
import AppointmentsPage from "./pages/AppointmentsPage";
import PatientsPage from "./pages/PatientsPage";
import MedicinesPage from "./pages/MedicinesPage";
import PrescriptionsPage from "./pages/PrescriptionsPage";
import UsersPage from "./pages/UsersPage";
import { hasSession, getSessionRole } from "./lib/api";
import { canAccessSection } from "./lib/access";
import "./App.css";

function App() {
  const role = getSessionRole();

  return (
    <Routes>
      <Route
        path="/login"
        element={hasSession() ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        {canAccessSection(role, "users") ? <Route path="users" element={<UsersPage />} /> : null}
        {canAccessSection(role, "patients") ? <Route path="patients" element={<PatientsPage />} /> : null}
        {canAccessSection(role, "doctors") ? <Route path="doctors" element={<DoctorsPage />} /> : null}
        {canAccessSection(role, "medicines") ? <Route path="medicines" element={<MedicinesPage />} /> : null}
        {canAccessSection(role, "appointments") ? <Route path="appointments" element={<AppointmentsPage />} /> : null}
        {canAccessSection(role, "prescriptions") ? <Route path="prescriptions" element={<PrescriptionsPage />} /> : null}
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
