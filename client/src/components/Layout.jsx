import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { clearSession, getSessionRole, getSessionUser } from "../lib/api";
import { canAccessSection } from "../lib/access";

function Layout() {
  const navigate = useNavigate();
  const user = getSessionUser();
  const role = getSessionRole();

  const handleLogout = () => {
    clearSession();
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <div className="brand">
            <span className="brand-mark">C</span>
            <div>
              <p className="brand-label">Clinova</p>
              <h1>Clinic OS</h1>
            </div>
          </div>

          <nav className="nav">
            <NavLink to="/" end>
              Dashboard
            </NavLink>
            {canAccessSection(role, "users") ? <NavLink to="/users">Users</NavLink> : null}
            {canAccessSection(role, "patients") ? <NavLink to="/patients">Patients</NavLink> : null}
            {canAccessSection(role, "doctors") ? <NavLink to="/doctors">Doctors</NavLink> : null}
            {canAccessSection(role, "medicines") ? <NavLink to="/medicines">Medicines</NavLink> : null}
            {canAccessSection(role, "appointments") ? <NavLink to="/appointments">Appointments</NavLink> : null}
            {canAccessSection(role, "prescriptions") ? <NavLink to="/prescriptions">Prescriptions</NavLink> : null}
          </nav>
        </div>

        <div className="user-card">
          <p className="user-kicker">Signed in as</p>
          <strong>{user?.name || "User"}</strong>
          <span>{user?.role || "Member"}</span>
          <button type="button" className="ghost-button" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
