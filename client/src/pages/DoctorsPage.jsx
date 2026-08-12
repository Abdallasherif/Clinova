import { useEffect, useState } from "react";
import { apiRequest } from "../lib/api";

const emptyForm = {
  name: "",
  specialization: "",
  phone: "",
  email: "",
  licenseNumber: "",
  yearsOfExperience: "",
  status: "Active"
};

function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [specializationFilter, setSpecializationFilter] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const isEditing = Boolean(editingId);

  const loadDoctors = async (query = search, selectedStatus = statusFilter, selectedSpecialization = specializationFilter) => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (query) params.set("q", query);
      if (selectedStatus) params.set("status", selectedStatus);
      if (selectedSpecialization) params.set("specialization", selectedSpecialization);

      const data = await apiRequest(`/doctors${params.toString() ? `?${params.toString()}` : ""}`);
      setDoctors(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDoctors("", "", "");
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
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const payload = {
        ...form,
        yearsOfExperience: Number(form.yearsOfExperience)
      };

      if (editingId) {
        await apiRequest(`/doctors/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest("/doctors", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }

      resetForm();
      await loadDoctors();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (doctor) => {
    setEditingId(doctor._id);
    setForm({
      name: doctor.name || "",
      specialization: doctor.specialization || "",
      phone: doctor.phone || "",
      email: doctor.email || "",
      licenseNumber: doctor.licenseNumber || "",
      yearsOfExperience: doctor.yearsOfExperience?.toString() || "",
      status: doctor.status || "Active"
    });
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm("Delete this doctor?");
    if (!confirmed) return;

    setError("");

    try {
      await apiRequest(`/doctors/${id}`, {
        method: "DELETE"
      });

      await loadDoctors();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSearch = async (event) => {
    event.preventDefault();
    await loadDoctors(search, statusFilter, specializationFilter);
  };

  const handleFilters = async (nextStatus, nextSpecialization) => {
    setStatusFilter(nextStatus);
    setSpecializationFilter(nextSpecialization);
    await loadDoctors(search, nextStatus, nextSpecialization);
  };

  return (
    <div className="crud-page">
      <section className="page-header">
        <div>
          <p className="eyebrow">Module 02</p>
          <h1>Doctors</h1>
          <p className="dashboard-copy">
            Manage doctors, their specialties, and active status.
          </p>
        </div>
      </section>

      <section className="toolbar">
        <form className="search-bar" onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="Search by name, phone, email, or specialty"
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
            onChange={(event) => handleFilters(event.target.value, specializationFilter)}
          >
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
          <input
            type="text"
            placeholder="Filter by specialization"
            value={specializationFilter}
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
          <h2>{isEditing ? "Edit Doctor" : "Add Doctor"}</h2>
          <form className="crud-form" onSubmit={handleSubmit}>
            <label>
              Name
              <input type="text" name="name" value={form.name} onChange={handleChange} required />
            </label>

            <label>
              Specialization
              <input
                type="text"
                name="specialization"
                value={form.specialization}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Phone
              <input type="text" name="phone" value={form.phone} onChange={handleChange} required />
            </label>

            <label>
              Email
              <input type="email" name="email" value={form.email} onChange={handleChange} required />
            </label>

            <label>
              License Number
              <input
                type="text"
                name="licenseNumber"
                value={form.licenseNumber}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Years of Experience
              <input
                type="number"
                min="0"
                name="yearsOfExperience"
                value={form.yearsOfExperience}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Status
              <select name="status" value={form.status} onChange={handleChange}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </label>

            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? "Saving..." : isEditing ? "Update Doctor" : "Add Doctor"}
            </button>
          </form>
        </article>

        <article className="panel">
          <h2>Doctor List</h2>

          {loading ? (
            <p className="muted">Loading doctors...</p>
          ) : doctors.length > 0 ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Specialization</th>
                    <th>Phone</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.map((doctor) => (
                    <tr key={doctor._id}>
                      <td>
                        <strong>{doctor.name}</strong>
                        <span>{doctor.email}</span>
                      </td>
                      <td>{doctor.specialization}</td>
                      <td>{doctor.phone}</td>
                      <td>{doctor.status}</td>
                      <td>
                        <div className="action-group">
                          <button
                            type="button"
                            className="ghost-button"
                            onClick={() => handleEdit(doctor)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="ghost-button danger"
                            onClick={() => handleDelete(doctor._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="muted">No doctors found.</p>
          )}
        </article>
      </section>
    </div>
  );
}

export default DoctorsPage;
