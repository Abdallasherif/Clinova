import { useEffect, useState } from "react";
import { apiRequest } from "../lib/api";

const emptyForm = {
  name: "",
  brand: "",
  category: "",
  stockQuantity: "",
  unitPrice: "",
  expirationDate: "",
  description: "",
  status: "Available"
};

function MedicinesPage() {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const isEditing = Boolean(editingId);

  const loadMedicines = async (query = search, selectedStatus = statusFilter, selectedCategory = categoryFilter) => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (query) params.set("q", query);
      if (selectedStatus) params.set("status", selectedStatus);
      if (selectedCategory) params.set("category", selectedCategory);

      const data = await apiRequest(`/medicines${params.toString() ? `?${params.toString()}` : ""}`);
      setMedicines(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMedicines("", "", "");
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
        stockQuantity: Number(form.stockQuantity),
        unitPrice: Number(form.unitPrice),
        expirationDate: new Date(form.expirationDate).toISOString()
      };

      if (editingId) {
        await apiRequest(`/medicines/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest("/medicines", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }

      resetForm();
      await loadMedicines();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (medicine) => {
    setEditingId(medicine._id);
    setForm({
      name: medicine.name || "",
      brand: medicine.brand || "",
      category: medicine.category || "",
      stockQuantity: medicine.stockQuantity?.toString() || "",
      unitPrice: medicine.unitPrice?.toString() || "",
      expirationDate: medicine.expirationDate ? medicine.expirationDate.slice(0, 10) : "",
      description: medicine.description || "",
      status: medicine.status || "Available"
    });
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm("Delete this medicine?");
    if (!confirmed) return;

    setError("");

    try {
      await apiRequest(`/medicines/${id}`, {
        method: "DELETE"
      });

      await loadMedicines();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSearch = async (event) => {
    event.preventDefault();
    await loadMedicines(search, statusFilter, categoryFilter);
  };

  const handleFilters = async (nextStatus, nextCategory) => {
    setStatusFilter(nextStatus);
    setCategoryFilter(nextCategory);
    await loadMedicines(search, nextStatus, nextCategory);
  };

  return (
    <div className="crud-page">
      <section className="page-header">
        <div>
          <p className="eyebrow">Module 03</p>
          <h1>Medicines</h1>
          <p className="dashboard-copy">
            Manage pharmacy stock, pricing, and expiry dates.
          </p>
        </div>
      </section>

      <section className="toolbar">
        <form className="search-bar" onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="Search by name, brand, category, or status"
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
            onChange={(event) => handleFilters(event.target.value, categoryFilter)}
          >
            <option value="">All Status</option>
            <option value="Available">Available</option>
            <option value="Out of Stock">Out of Stock</option>
            <option value="Expired">Expired</option>
          </select>
          <input
            type="text"
            placeholder="Filter by category"
            value={categoryFilter}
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
          <h2>{isEditing ? "Edit Medicine" : "Add Medicine"}</h2>
          <form className="crud-form" onSubmit={handleSubmit}>
            <label>
              Name
              <input type="text" name="name" value={form.name} onChange={handleChange} required />
            </label>

            <label>
              Brand
              <input type="text" name="brand" value={form.brand} onChange={handleChange} />
            </label>

            <label>
              Category
              <input type="text" name="category" value={form.category} onChange={handleChange} required />
            </label>

            <label>
              Stock Quantity
              <input
                type="number"
                min="0"
                name="stockQuantity"
                value={form.stockQuantity}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Unit Price
              <input
                type="number"
                min="0"
                step="0.01"
                name="unitPrice"
                value={form.unitPrice}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Expiration Date
              <input
                type="date"
                name="expirationDate"
                value={form.expirationDate}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Status
              <select name="status" value={form.status} onChange={handleChange}>
                <option value="Available">Available</option>
                <option value="Out of Stock">Out of Stock</option>
                <option value="Expired">Expired</option>
              </select>
            </label>

            <label>
              Description
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows="4"
              />
            </label>

            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? "Saving..." : isEditing ? "Update Medicine" : "Add Medicine"}
            </button>
          </form>
        </article>

        <article className="panel">
          <h2>Medicine List</h2>

          {loading ? (
            <p className="muted">Loading medicines...</p>
          ) : medicines.length > 0 ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Stock</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {medicines.map((medicine) => (
                    <tr key={medicine._id}>
                      <td>
                        <strong>{medicine.name}</strong>
                        <span>{medicine.brand || "No brand"}</span>
                      </td>
                      <td>{medicine.category}</td>
                      <td>{medicine.stockQuantity}</td>
                      <td>{medicine.unitPrice}</td>
                      <td>{medicine.status}</td>
                      <td>
                        <div className="action-group">
                          <button
                            type="button"
                            className="ghost-button"
                            onClick={() => handleEdit(medicine)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="ghost-button danger"
                            onClick={() => handleDelete(medicine._id)}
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
            <p className="muted">No medicines found.</p>
          )}
        </article>
      </section>
    </div>
  );
}

export default MedicinesPage;
