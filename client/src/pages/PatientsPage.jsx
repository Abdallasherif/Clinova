import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../lib/api";

const emptyForm = {
  name: "",
  dateOfBirth: "",
  gender: "Male",
  phone: "",
  email: "",
  address: "",
  medicalHistory: ""
};

function PatientsPage() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const isEditing = Boolean(editingId);

  const pageTitle = useMemo(
    () => (isEditing ? "Edit Patient" : "Add Patient"),
    [isEditing]
  );

  const loadPatients = async (query = "") => {
    setLoading(true);
    setError("");

    try {
      const params = query ? `?q=${encodeURIComponent(query)}` : "";
      const data = await apiRequest(`/patients${params}`);
      setPatients(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatients();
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
        dateOfBirth: new Date(form.dateOfBirth).toISOString()
      };

      if (editingId) {
        await apiRequest(`/patients/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest("/patients", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }

      resetForm();
      await loadPatients(search);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (patient) => {
    setEditingId(patient._id);
    setForm({
      name: patient.name || "",
      dateOfBirth: patient.dateOfBirth ? patient.dateOfBirth.slice(0, 10) : "",
      gender: patient.gender || "Male",
      phone: patient.phone || "",
      email: patient.email || "",
      address: patient.address || "",
      medicalHistory: patient.medicalHistory || ""
    });
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm("Delete this patient?");
    if (!confirmed) {
      return;
    }

    setError("");

    try {
      await apiRequest(`/patients/${id}`, {
        method: "DELETE"
      });

      await loadPatients(search);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSearch = async (event) => {
    event.preventDefault();
    await loadPatients(search);
  };

  return (
    <div className="crud-page">
      <section className="page-header">
        <div>
          <p className="eyebrow">Module 01</p>
          <h1>Patients</h1>
          <p className="dashboard-copy">
            Search, add, update, and delete patient records.
          </p>
        </div>
      </section>

      <section className="toolbar">
        <form className="search-bar" onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="Search by name, phone, or email"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button type="submit" className="ghost-button">
            Search
          </button>
        </form>

        {editingId ? (
          <button type="button" className="ghost-button" onClick={resetForm}>
            Cancel edit
          </button>
        ) : null}
      </section>

      {error ? <p className="error-message">{error}</p> : null}

      <section className="crud-grid">
        <article className="panel">
          <h2>{pageTitle}</h2>
          <form className="crud-form" onSubmit={handleSubmit}>
            <label>
              Name
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Date of Birth
              <input
                type="date"
                name="dateOfBirth"
                value={form.dateOfBirth}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Gender
              <select name="gender" value={form.gender} onChange={handleChange}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </label>

            <label>
              Phone
              <input
                type="text"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Email
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
              />
            </label>

            <label>
              Address
              <input
                type="text"
                name="address"
                value={form.address}
                onChange={handleChange}
              />
            </label>

            <label>
              Medical History
              <textarea
                name="medicalHistory"
                value={form.medicalHistory}
                onChange={handleChange}
                rows="4"
              />
            </label>

            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? "Saving..." : isEditing ? "Update Patient" : "Add Patient"}
            </button>
          </form>
        </article>

        <article className="panel">
          <h2>Patient List</h2>

          {loading ? (
            <p className="muted">Loading patients...</p>
          ) : patients.length > 0 ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Gender</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((patient) => (
                    <tr key={patient._id}>
                      <td>
                        <strong>{patient.name}</strong>
                        <span>{patient.address || "No address"}</span>
                      </td>
                      <td>{patient.gender}</td>
                      <td>{patient.phone}</td>
                      <td>{patient.email || "-"}</td>
                      <td>
                        <div className="action-group">
                          <button
                            type="button"
                            className="ghost-button"
                            onClick={() => handleEdit(patient)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="ghost-button danger"
                            onClick={() => handleDelete(patient._id)}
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
            <p className="muted">No patients found.</p>
          )}
        </article>
      </section>
    </div>
  );
}

export default PatientsPage;
