import { useEffect, useState } from "react";
import { apiRequest, getSessionRole } from "../lib/api";

const emptyForm = {
  patient: "",
  doctor: "",
  appointmentDate: "",
  appointmentTime: "",
  reason: "",
  status: "Scheduled",
  notes: ""
};

function AppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const isEditing = Boolean(editingId);
  const role = getSessionRole();
  const canManageAppointments = role === "Admin" || role === "Receptionist";

  const loadDropdownData = async () => {
    const [patientsData, doctorsData] = await Promise.all([
      apiRequest("/patients"),
      apiRequest("/doctors")
    ]);

    setPatients(patientsData);
    setDoctors(doctorsData);
  };

  const loadAppointments = async (query = search, selectedStatus = statusFilter, selectedDate = dateFilter) => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (query) params.set("q", query);
      if (selectedStatus) params.set("status", selectedStatus);
      if (selectedDate) params.set("date", selectedDate);

      const data = await apiRequest(`/appointments${params.toString() ? `?${params.toString()}` : ""}`);
      setAppointments(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    async function loadAll() {
      setLoading(true);
      setError("");

      try {
        await loadDropdownData();
        await loadAppointments("", "", "");
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    }

    loadAll();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    if (!canManageAppointments) {
      return;
    }

    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const payload = {
        ...form,
        appointmentDate: new Date(form.appointmentDate).toISOString()
      };

      if (editingId) {
        await apiRequest(`/appointments/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest("/appointments", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }

      resetForm();
      await loadAppointments();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (appointment) => {
    if (!canManageAppointments) {
      return;
    }

    setEditingId(appointment.id);
    setForm({
      patient: appointment.patient?.id || "",
      doctor: appointment.doctor?.id || "",
      appointmentDate: appointment.appointmentDate ? appointment.appointmentDate.slice(0, 10) : "",
      appointmentTime: appointment.appointmentTime || "",
      reason: appointment.reason || "",
      status: appointment.status || "Scheduled",
      notes: appointment.notes || ""
    });
  };

  const handleDelete = async (id) => {
    if (!canManageAppointments) {
      return;
    }

    const confirmed = window.confirm("Delete this appointment?");
    if (!confirmed) return;

    setError("");

    try {
      await apiRequest(`/appointments/${id}`, {
        method: "DELETE"
      });

      await loadAppointments();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSearch = async (event) => {
    event.preventDefault();
    await loadAppointments(search, statusFilter, dateFilter);
  };

  const handleFilters = async (nextStatus, nextDate) => {
    setStatusFilter(nextStatus);
    setDateFilter(nextDate);
    await loadAppointments(search, nextStatus, nextDate);
  };

  return (
    <div className="crud-page">
      <section className="page-header">
        <div>
          <p className="eyebrow">Module 04</p>
          <h1>Appointments</h1>
          <p className="dashboard-copy">
            Book and manage appointments between patients and doctors.
          </p>
        </div>
      </section>

      <section className="toolbar">
        <form className="search-bar" onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="Search by patient, doctor, reason, or status"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button type="submit" className="ghost-button">
            Search
          </button>
        </form>

        <div className="filter-row">
          <select
            value={statusFilter}
            onChange={(event) => handleFilters(event.target.value, dateFilter)}
          >
            <option value="">All Status</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(event) => handleFilters(statusFilter, event.target.value)}
          />
        </div>

        {editingId ? (
          <button type="button" className="ghost-button" onClick={resetForm}>
            Cancel edit
          </button>
        ) : null}
      </section>

      {error ? <p className="error-message">{error}</p> : null}

      <section className="crud-grid">
        <article className="panel">
          <h2>{canManageAppointments ? (isEditing ? "Edit Appointment" : "Add Appointment") : "Appointments"}</h2>

          {canManageAppointments ? (
            <form className="crud-form" onSubmit={handleSubmit}>
              <label>
                Patient
                <select name="patient" value={form.patient} onChange={handleChange} required>
                  <option value="">Select patient</option>
                  {patients.map((patient) => (
                    <option key={patient._id} value={patient._id}>
                      {patient.name} ({patient.phone})
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Doctor
                <select name="doctor" value={form.doctor} onChange={handleChange} required>
                  <option value="">Select doctor</option>
                  {doctors.map((doctor) => (
                    <option key={doctor._id} value={doctor._id}>
                      {doctor.name} - {doctor.specialization}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Date
                <input
                  type="date"
                  name="appointmentDate"
                  value={form.appointmentDate}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Time
                <input
                  type="text"
                  name="appointmentTime"
                  value={form.appointmentTime}
                  onChange={handleChange}
                  placeholder="10:30 AM"
                  required
                />
              </label>

              <label>
                Reason
                <input
                  type="text"
                  name="reason"
                  value={form.reason}
                  onChange={handleChange}
                  placeholder="Checkup"
                />
              </label>

              <label>
                Status
                <select name="status" value={form.status} onChange={handleChange}>
                  <option value="Scheduled">Scheduled</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </label>

              <label>
                Notes
                <textarea name="notes" value={form.notes} onChange={handleChange} rows="4" />
              </label>

              <button type="submit" className="primary-button" disabled={saving}>
                {saving ? "Saving..." : isEditing ? "Update Appointment" : "Add Appointment"}
              </button>
            </form>
          ) : (
            <p className="muted">
              Reception creates and assigns appointments. Doctors can only view the schedule assigned to them.
            </p>
          )}
        </article>

        <article className="panel">
          <h2>Appointment List</h2>

          {loading ? (
            <p className="muted">Loading appointments...</p>
          ) : appointments.length > 0 ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Status</th>
                    {canManageAppointments ? <th>Actions</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((appointment) => (
                    <tr key={appointment.id}>
                      <td>
                        <strong>{appointment.patient?.name || "-"}</strong>
                        <span>{appointment.patient?.phone || "-"}</span>
                      </td>
                      <td>
                        <strong>{appointment.doctor?.name || "-"}</strong>
                        <span>{appointment.doctor?.specialization || "-"}</span>
                      </td>
                      <td>{appointment.appointmentDate ? new Date(appointment.appointmentDate).toLocaleDateString() : "-"}</td>
                      <td>{appointment.appointmentTime}</td>
                      <td>{appointment.status}</td>
                      {canManageAppointments ? (
                        <td>
                          <div className="action-group">
                            <button
                              type="button"
                              className="ghost-button"
                              onClick={() => handleEdit(appointment)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="ghost-button danger"
                              onClick={() => handleDelete(appointment.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="muted">No appointments found.</p>
          )}
        </article>
      </section>
    </div>
  );
}

export default AppointmentsPage;
