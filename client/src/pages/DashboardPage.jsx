import { useEffect, useState } from "react";
import { apiRequest, getSessionUser } from "../lib/api";

function StatCard({ label, value, note }) {
  return (
    <article className="stat-card">
      <p>{label}</p>
      <h3>{value}</h3>
      {note ? <span>{note}</span> : null}
    </article>
  );
}

function DashboardPage() {
  const user = getSessionUser();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadStats() {
      try {
        const data = await apiRequest("/dashboard/stats");
        if (active) {
          setStats(data);
        }
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      }
    }

    loadStats();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="dashboard">
      <section className="dashboard-header">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>Good to see you, {user?.name || "there"}.</h1>
          <p className="dashboard-copy">
            Clinova keeps the day readable across appointments, patient flow,
            prescriptions, stock, and team access.
          </p>
        </div>
      </section>

      {error ? <p className="error-message">{error}</p> : null}

      <section className="stats-grid">
        <StatCard label="Patients" value={stats?.totals?.patients ?? "--"} />
        <StatCard label="Doctors" value={stats?.totals?.doctors ?? "--"} />
        <StatCard
          label="Appointments"
          value={stats?.totals?.appointments ?? "--"}
        />
        <StatCard
          label="Medicines"
          value={stats?.totals?.medicines ?? "--"}
        />
        <StatCard
          label="Prescriptions"
          value={stats?.totals?.prescriptions ?? "--"}
        />
        <StatCard
          label="Active Users"
          value={stats?.totals?.activeUsers ?? "--"}
        />
      </section>

      <section className="dashboard-panels">
        <article className="panel">
          <h2>Appointments by Status</h2>
          <div className="panel-list">
            <span>
              Scheduled <strong>{stats?.appointmentsByStatus?.scheduled ?? "--"}</strong>
            </span>
            <span>
              Completed <strong>{stats?.appointmentsByStatus?.completed ?? "--"}</strong>
            </span>
            <span>
              Cancelled <strong>{stats?.appointmentsByStatus?.cancelled ?? "--"}</strong>
            </span>
          </div>
        </article>

        <article className="panel">
          <h2>Medicine Alerts</h2>
          <div className="panel-list">
            <span>
              Low stock <strong>{stats?.medicineAlerts?.lowStock ?? "--"}</strong>
            </span>
            <span>
              Expired <strong>{stats?.medicineAlerts?.expired ?? "--"}</strong>
            </span>
          </div>
        </article>
      </section>

      <section className="panel">
        <h2>Recent Appointments</h2>
        <div className="recent-list">
          {(stats?.recentAppointments || []).length > 0 ? (
            stats.recentAppointments.map((appointment) => (
              <div key={appointment.id} className="recent-item">
                <div>
                  <strong>{appointment.patient || "Unknown patient"}</strong>
                  <p>
                    {appointment.doctor || "Unknown doctor"} - {appointment.status}
                  </p>
                </div>
                <span>
                  {new Date(appointment.appointmentDate).toLocaleDateString()}
                </span>
              </div>
            ))
          ) : (
            <p className="muted">
              No recent appointments yet. Create a few in Postman and refresh.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

export default DashboardPage;
