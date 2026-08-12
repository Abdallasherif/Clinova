import { useEffect, useState } from "react";
import { apiRequest, getSessionRole, getSessionUser } from "../lib/api";

const emptyMedicineItem = {
  medicine: "",
  dosage: "",
  frequency: "",
  duration: "",
  instructions: ""
};

const emptyForm = {
  patient: "",
  doctor: "",
  issueDate: "",
  status: "Active",
  notes: ""
};

function PrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [currentDoctorId, setCurrentDoctorId] = useState("");
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [medicineItems, setMedicineItems] = useState([emptyMedicineItem]);
  const [editingId, setEditingId] = useState(null);

  const isEditing = Boolean(editingId);
  const role = getSessionRole();
  const sessionUser = getSessionUser();

  const loadAssignedPatients = async (doctorId) => {
    const appointmentsData = await apiRequest(`/appointments?doctorId=${encodeURIComponent(doctorId)}`);
    const patientMap = new Map();

    appointmentsData.forEach((appointment) => {
      if (appointment.patient?.id) {
        patientMap.set(appointment.patient.id, appointment.patient);
      }
    });

    setPatients(Array.from(patientMap.values()));
  };

  const loadDropdownData = async () => {
    if (role === "Doctor") {
      const doctorProfile = sessionUser?.doctorProfile || (await apiRequest("/auth/me")).user?.doctorProfile;
      const doctorId = doctorProfile?._id || "";

      setCurrentDoctorId(doctorId);
      setDoctors(doctorProfile ? [doctorProfile] : []);

      const medicinesData = await apiRequest("/medicines");
      setMedicines(medicinesData);

      if (doctorId) {
        await loadAssignedPatients(doctorId);
      } else {
        setPatients([]);
      }

      return;
    }

    const [patientsData, doctorsData, medicinesData] = await Promise.all([
      apiRequest("/patients"),
      apiRequest("/doctors"),
      apiRequest("/medicines")
    ]);

    setPatients(patientsData);
    setDoctors(doctorsData);
    setMedicines(medicinesData);
  };

  const loadPrescriptions = async (query = search, selectedStatus = statusFilter) => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (query) params.set("q", query);
      if (selectedStatus) params.set("status", selectedStatus);

      const data = await apiRequest(`/prescriptions${params.toString() ? `?${params.toString()}` : ""}`);
      setPrescriptions(data);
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
        await loadPrescriptions("", "");
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    }

    loadAll();
  }, []);

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleMedicineChange = (index, field, value) => {
    setMedicineItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      )
    );
  };

  const addMedicineItem = () => {
    setMedicineItems((current) => [...current, { ...emptyMedicineItem }]);
  };

  const removeMedicineItem = (index) => {
    setMedicineItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setMedicineItems([emptyMedicineItem]);
    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const cleanedMedicines = medicineItems
        .filter((item) => item.medicine)
        .map((item) => ({
          ...item
        }));

      const payload = {
        ...form,
        medicines: cleanedMedicines,
        issueDate: form.issueDate ? new Date(form.issueDate).toISOString() : undefined
      };

      if (role === "Doctor") {
        payload.doctor = currentDoctorId || doctors[0]?._id || "";
      }

      if (editingId) {
        await apiRequest(`/prescriptions/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest("/prescriptions", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }

      resetForm();
      await loadPrescriptions();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (prescription) => {
    setEditingId(prescription.id);
    setForm({
      patient: prescription.patient?.id || "",
      doctor: role === "Doctor" ? currentDoctorId || prescription.doctor?.id || "" : prescription.doctor?.id || "",
      issueDate: prescription.issueDate ? prescription.issueDate.slice(0, 10) : "",
      status: prescription.status || "Active",
      notes: prescription.notes || ""
    });

    setMedicineItems(
      prescription.medicines?.length
        ? prescription.medicines.map((item) => ({
            medicine: item.medicine?.id || "",
            dosage: item.dosage || "",
            frequency: item.frequency || "",
            duration: item.duration || "",
            instructions: item.instructions || ""
          }))
        : [{ ...emptyMedicineItem }]
    );
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm("Delete this prescription?");
    if (!confirmed) return;

    setError("");

    try {
      await apiRequest(`/prescriptions/${id}`, {
        method: "DELETE"
      });

      await loadPrescriptions();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSearch = async (event) => {
    event.preventDefault();
    await loadPrescriptions(search, statusFilter);
  };

  const handleFilter = async (nextStatus) => {
    setStatusFilter(nextStatus);
    await loadPrescriptions(search, nextStatus);
  };

  return (
    <div className="crud-page">
      <section className="page-header">
        <div>
          <p className="eyebrow">Module 05</p>
          <h1>Prescriptions</h1>
          <p className="dashboard-copy">
            Link patients, doctors, and medicines into prescription records.
          </p>
        </div>
      </section>

      <section className="toolbar">
        <form className="search-bar" onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="Search by patient, doctor, medicine, or status"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button type="submit" className="ghost-button">
            Search
          </button>
        </form>

        <div className="filter-row">
          <select value={statusFilter} onChange={(event) => handleFilter(event.target.value)}>
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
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
          <h2>{isEditing ? "Edit Prescription" : "Add Prescription"}</h2>
          <form className="crud-form" onSubmit={handleSubmit}>
            <label>
              Patient
              <select
                name="patient"
                value={form.patient}
                onChange={handleFormChange}
                required
                disabled={role === "Doctor" && patients.length === 0}
              >
                <option value="">
                  {role === "Doctor" ? "Select assigned patient" : "Select patient"}
                </option>
                {patients.map((patient) => (
                  <option key={patient._id} value={patient._id}>
                    {patient.name}
                  </option>
                ))}
              </select>
              {role === "Doctor" && patients.length === 0 ? (
                <small className="muted">
                  No assigned patients yet. Reception must create an appointment first.
                </small>
              ) : null}
            </label>

            <label>
              Doctor
              {role === "Doctor" ? (
                <input
                  type="text"
                  value={doctors[0] ? `${doctors[0].name} - ${doctors[0].specialization}` : "Your doctor profile is missing"}
                  readOnly
                />
              ) : (
                <select name="doctor" value={form.doctor} onChange={handleFormChange} required>
                  <option value="">Select doctor</option>
                  {doctors.map((doctor) => (
                    <option key={doctor._id} value={doctor._id}>
                      {doctor.name} - {doctor.specialization}
                    </option>
                  ))}
                </select>
              )}
            </label>

            <label>
              Issue Date
              <input
                type="date"
                name="issueDate"
                value={form.issueDate}
                onChange={handleFormChange}
              />
            </label>

            <label>
              Status
              <select name="status" value={form.status} onChange={handleFormChange}>
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </label>

            <label>
              Notes
              <textarea name="notes" value={form.notes} onChange={handleFormChange} rows="3" />
            </label>

            <div className="panel nested-panel">
              <div className="panel-header-row">
                <h3>Medicines</h3>
                <button type="button" className="ghost-button" onClick={addMedicineItem}>
                  Add medicine
                </button>
              </div>

              <div className="medicine-builder">
                {medicineItems.map((item, index) => (
                  <div key={index} className="medicine-item">
                    <label>
                      Medicine
                      <select
                        value={item.medicine}
                        onChange={(event) => handleMedicineChange(index, "medicine", event.target.value)}
                      >
                        <option value="">Select medicine</option>
                        {medicines.map((medicine) => (
                          <option key={medicine._id} value={medicine._id}>
                            {medicine.name} ({medicine.category})
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Dosage
                      <input
                        type="text"
                        value={item.dosage}
                        onChange={(event) => handleMedicineChange(index, "dosage", event.target.value)}
                        placeholder="500 mg"
                      />
                    </label>

                    <label>
                      Frequency
                      <input
                        type="text"
                        value={item.frequency}
                        onChange={(event) => handleMedicineChange(index, "frequency", event.target.value)}
                        placeholder="Twice a day"
                      />
                    </label>

                    <label>
                      Duration
                      <input
                        type="text"
                        value={item.duration}
                        onChange={(event) => handleMedicineChange(index, "duration", event.target.value)}
                        placeholder="5 days"
                      />
                    </label>

                    <label>
                      Instructions
                      <input
                        type="text"
                        value={item.instructions}
                        onChange={(event) => handleMedicineChange(index, "instructions", event.target.value)}
                        placeholder="After meals"
                      />
                    </label>

                    {medicineItems.length > 1 ? (
                      <button
                        type="button"
                        className="ghost-button danger"
                        onClick={() => removeMedicineItem(index)}
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>

            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? "Saving..." : isEditing ? "Update Prescription" : "Add Prescription"}
            </button>
          </form>
        </article>

        <article className="panel">
          <h2>Prescription List</h2>

          {loading ? (
            <p className="muted">Loading prescriptions...</p>
          ) : prescriptions.length > 0 ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Medicines</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {prescriptions.map((prescription) => (
                    <tr key={prescription.id}>
                      <td>
                        <strong>{prescription.patient?.name || "-"}</strong>
                        <span>{prescription.patient?.phone || "-"}</span>
                      </td>
                      <td>
                        <strong>{prescription.doctor?.name || "-"}</strong>
                        <span>{prescription.doctor?.specialization || "-"}</span>
                      </td>
                      <td>
                        {prescription.medicines?.length ? (
                          <span>{prescription.medicines.map((item) => item.medicine?.name).filter(Boolean).join(", ")}</span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td>{prescription.status}</td>
                      <td>
                        <div className="action-group">
                          <button
                            type="button"
                            className="ghost-button"
                            onClick={() => handleEdit(prescription)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="ghost-button danger"
                            onClick={() => handleDelete(prescription.id)}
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
            <p className="muted">No prescriptions found.</p>
          )}
        </article>
      </section>
    </div>
  );
}

export default PrescriptionsPage;
