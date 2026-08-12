import { useEffect, useState } from "react";
import { apiRequest } from "../lib/api";

const emptyForm = {
  name: "",
  email: "",
  password: "",
  role: "Receptionist",
  status: "Active",
  specialization: "",
  phone: "",
  licenseNumber: "",
  yearsOfExperience: ""
};

const isDoctorRole = (role) => role === "Doctor";

function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const isEditing = Boolean(editingId);

  const loadUsers = async (query = search, selectedRole = roleFilter, selectedStatus = statusFilter) => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (query) params.set("q", query);
      if (selectedRole) params.set("role", selectedRole);
      if (selectedStatus) params.set("status", selectedStatus);

      const data = await apiRequest(`/users${params.toString() ? `?${params.toString()}` : ""}`);
      setUsers(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers("", "", "");
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const buildPayload = () => {
    const payload = { ...form };

    if (!payload.password) {
      delete payload.password;
    }

    if (!isDoctorRole(payload.role)) {
      delete payload.specialization;
      delete payload.phone;
      delete payload.licenseNumber;
      delete payload.yearsOfExperience;
    } else {
      payload.yearsOfExperience = payload.yearsOfExperience === "" ? "" : Number(payload.yearsOfExperience);
    }

    return payload;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const payload = buildPayload();

      if (editingId) {
        await apiRequest(`/users/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest("/users", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }

      resetForm();
      await loadUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (user) => {
    setEditingId(user._id);
    setForm({
      name: user.name || "",
      email: user.email || "",
      password: "",
      role: user.role || "Receptionist",
      status: user.status || "Active",
      specialization: user.doctorProfile?.specialization || "",
      phone: user.doctorProfile?.phone || "",
      licenseNumber: user.doctorProfile?.licenseNumber || "",
      yearsOfExperience: user.doctorProfile?.yearsOfExperience?.toString() || ""
    });
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm("Delete this user?");
    if (!confirmed) return;

    setError("");

    try {
      await apiRequest(`/users/${id}`, {
        method: "DELETE"
      });

      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSearch = async (event) => {
    event.preventDefault();
    await loadUsers(search, roleFilter, statusFilter);
  };

  const handleFilters = async (nextRole, nextStatus) => {
    setRoleFilter(nextRole);
    setStatusFilter(nextStatus);
    await loadUsers(search, nextRole, nextStatus);
  };

  return (
    <div className="crud-page">
      <section className="page-header">
        <div>
          <p className="eyebrow">Admin only</p>
          <h1>Users</h1>
          <p className="dashboard-copy">
            Create and manage clinic accounts and permissions.
          </p>
        </div>
      </section>

      <section className="toolbar">
        <form className="search-bar" onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="Search by name, email, role, or status"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button type="submit" className="ghost-button">
            Search
          </button>
        </form>

        <div className="filter-row">
          <select
            value={roleFilter}
            onChange={(event) => handleFilters(event.target.value, statusFilter)}
          >
            <option value="">All Roles</option>
            <option value="Admin">Admin</option>
            <option value="Doctor">Doctor</option>
            <option value="Pharmacist">Pharmacist</option>
            <option value="Receptionist">Receptionist</option>
          </select>
          <select
            value={statusFilter}
            onChange={(event) => handleFilters(roleFilter, event.target.value)}
          >
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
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
          <h2>{isEditing ? "Edit User" : "Create User"}</h2>
          <form className="crud-form" onSubmit={handleSubmit}>
            <label>
              Name
              <input type="text" name="name" value={form.name} onChange={handleChange} required />
            </label>

            <label>
              Email
              <input type="email" name="email" value={form.email} onChange={handleChange} required />
            </label>

            <label>
              Password
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder={isEditing ? "Leave blank to keep current password" : ""}
                required={!isEditing}
              />
            </label>

            <label>
              Role
              <select name="role" value={form.role} onChange={handleChange}>
                <option value="Admin">Admin</option>
                <option value="Doctor">Doctor</option>
                <option value="Pharmacist">Pharmacist</option>
                <option value="Receptionist">Receptionist</option>
              </select>
            </label>

            <label>
              Status
              <select name="status" value={form.status} onChange={handleChange}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </label>

            {isDoctorRole(form.role) ? (
              <>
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
                  <input
                    type="text"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    required
                  />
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
              </>
            ) : null}

            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? "Saving..." : isEditing ? "Update User" : "Create User"}
            </button>
          </form>
        </article>

        <article className="panel">
          <h2>User List</h2>

          {loading ? (
            <p className="muted">Loading users...</p>
          ) : users.length > 0 ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Doctor Info</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user._id}>
                      <td>
                        <strong>{user.name}</strong>
                      </td>
                      <td>{user.email}</td>
                      <td>{user.role}</td>
                      <td>
                        {user.doctorProfile ? (
                          <span>
                            {user.doctorProfile.specialization}
                            <br />
                            {user.doctorProfile.licenseNumber}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td>{user.status}</td>
                      <td>
                        <div className="action-group">
                          <button
                            type="button"
                            className="ghost-button"
                            onClick={() => handleEdit(user)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="ghost-button danger"
                            onClick={() => handleDelete(user._id)}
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
            <p className="muted">No users found.</p>
          )}
        </article>
      </section>
    </div>
  );
}

export default UsersPage;
