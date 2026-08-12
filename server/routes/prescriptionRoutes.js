const express = require("express");
const Prescription = require("../models/Prescription");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const Medicine = require("../models/Medicine");
const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const { getMissingFields, escapeRegex, isValidObjectId } = require("../utils/validation");

const router = express.Router();

function formatPrescription(prescription) {
    if (!prescription) {
        return prescription;
    }

    return {
        id: prescription._id,
        patient: prescription.patient
            ? {
                  id: prescription.patient._id,
                  name: prescription.patient.name,
                  phone: prescription.patient.phone,
                  email: prescription.patient.email
              }
            : null,
        doctor: prescription.doctor
            ? {
                  id: prescription.doctor._id,
                  name: prescription.doctor.name,
                  specialization: prescription.doctor.specialization,
                  email: prescription.doctor.email
              }
            : null,
        medicines: Array.isArray(prescription.medicines)
            ? prescription.medicines.map((item) => ({
                  medicine: item.medicine
                      ? {
                            id: item.medicine._id,
                            name: item.medicine.name,
                            brand: item.medicine.brand,
                            category: item.medicine.category
                        }
                      : null,
                  dosage: item.dosage,
                  frequency: item.frequency,
                  duration: item.duration,
                  instructions: item.instructions
              }))
            : [],
        issueDate: prescription.issueDate,
        status: prescription.status,
        notes: prescription.notes,
        createdAt: prescription.createdAt,
        updatedAt: prescription.updatedAt
    };
}

async function validateMedicineList(medicines) {
    if (!Array.isArray(medicines) || medicines.length === 0) {
        return "At least one medicine is required";
    }

    for (const item of medicines) {
        const foundMedicine = await Medicine.findById(item.medicine);
        if (!foundMedicine) {
            return `Medicine not found for ID: ${item.medicine}`;
        }
    }

    return null;
}

async function getDoctorProfileForUser(userId) {
    return Doctor.findOne({ user: userId });
}

async function getAssignedPatientIdsForDoctor(userId) {
    const doctorProfile = await getDoctorProfileForUser(userId);

    if (!doctorProfile) {
        return { doctorProfile: null, patientIds: [] };
    }

    const appointments = await Appointment.find({ doctor: doctorProfile._id }).select("patient");
    const patientIds = [...new Set(appointments.map((appointment) => appointment.patient?.toString()).filter(Boolean))];

    return { doctorProfile, patientIds };
}

// GET all prescriptions
router.get("/", protect, authorizeRoles("Admin", "Doctor", "Pharmacist"), async (req, res) => {
    try {
        const { q, status, patientId, doctorId } = req.query;
        const doctorContext =
            req.user.role === "Doctor" ? await getDoctorProfileForUser(req.user._id) : null;

        if (req.user.role === "Doctor" && !doctorContext) {
            return res.status(403).json({
                message: "Forbidden: doctor profile is missing"
            });
        }

        const prescriptions = await Prescription.find()
            .populate("patient", "name phone email")
            .populate("doctor", "name specialization email")
            .populate("medicines.medicine", "name brand category")
            .sort({ createdAt: -1 });

        const filteredPrescriptions = prescriptions.filter((prescription) => {
            if (doctorContext && String(prescription.doctor?._id) !== String(doctorContext._id)) {
                return false;
            }

            if (status && prescription.status !== status) {
                return false;
            }

            if (patientId && String(prescription.patient?._id) !== String(patientId)) {
                return false;
            }

            if (doctorId && String(prescription.doctor?._id) !== String(doctorId)) {
                return false;
            }

            if (q) {
                const search = q.toLowerCase();
                const patientName = prescription.patient?.name?.toLowerCase() || "";
                const doctorName = prescription.doctor?.name?.toLowerCase() || "";
                const medicineNames = (prescription.medicines || [])
                    .map((item) => item.medicine?.name?.toLowerCase() || "")
                    .join(" ");

                return (
                    patientName.includes(search) ||
                    doctorName.includes(search) ||
                    medicineNames.includes(search) ||
                    prescription.status.toLowerCase().includes(search)
                );
            }

            return true;
        });

        res.status(200).json(filteredPrescriptions.map(formatPrescription));
    } catch (error) {
        res.status(500).json({
            message: "Failed to get prescriptions",
            error: error.message
        });
    }
});

// GET one prescription by ID
router.get("/:id", protect, authorizeRoles("Admin", "Doctor", "Pharmacist"), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid prescription ID"
            });
        }

        const doctorContext =
            req.user.role === "Doctor" ? await getDoctorProfileForUser(req.user._id) : null;
        if (req.user.role === "Doctor" && !doctorContext) {
            return res.status(403).json({
                message: "Forbidden: doctor profile is missing"
            });
        }

        const prescription = await Prescription.findById(req.params.id)
            .populate("patient", "name phone email")
            .populate("doctor", "name specialization email")
            .populate("medicines.medicine", "name brand category");

        if (!prescription) {
            return res.status(404).json({
                message: "Prescription not found"
            });
        }

        if (doctorContext && String(prescription.doctor?._id) !== String(doctorContext._id)) {
            return res.status(403).json({
                message: "Forbidden: you do not have permission to access this prescription"
            });
        }

        res.status(200).json(formatPrescription(prescription));
    } catch (error) {
        res.status(400).json({
            message: "Invalid prescription ID",
            error: error.message
        });
    }
});

// CREATE a prescription
router.post("/", protect, authorizeRoles("Admin", "Doctor"), async (req, res) => {
    try {
        const { patient, doctor, medicines, issueDate, status, notes } = req.body;
        const doctorContext = req.user.role === "Doctor" ? await getAssignedPatientIdsForDoctor(req.user._id) : null;

        if (req.user.role === "Doctor" && !doctorContext?.doctorProfile) {
            return res.status(403).json({
                message: "Forbidden: doctor profile is missing"
            });
        }

        const missingFields = getMissingFields(req.body, ["patient", "doctor", "medicines"]);
        if (missingFields.length > 0) {
            return res.status(400).json({
                message: "Missing required fields",
                fields: missingFields
            });
        }

        const foundPatient = await Patient.findById(patient);
        if (!foundPatient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        const doctorIdToUse = req.user.role === "Doctor" ? doctorContext?.doctorProfile?._id : doctor;
        const foundDoctor = await Doctor.findById(doctorIdToUse);
        if (!foundDoctor) {
            return res.status(404).json({
                message: "Doctor not found"
            });
        }

        if (req.user.role === "Doctor") {
            if (!doctorContext.patientIds.includes(patient)) {
                return res.status(403).json({
                    message: "Forbidden: you can only prescribe to your assigned patients"
                });
            }
        }

        const medicineError = await validateMedicineList(medicines);
        if (medicineError) {
            return res.status(404).json({
                message: medicineError
            });
        }

        const prescription = await Prescription.create({
            patient,
            doctor: doctorIdToUse,
            medicines,
            issueDate,
            status,
            notes
        });

        const populatedPrescription = await Prescription.findById(prescription._id)
            .populate("patient", "name phone email")
            .populate("doctor", "name specialization email")
            .populate("medicines.medicine", "name brand category");

        res.status(201).json(formatPrescription(populatedPrescription));
    } catch (error) {
        res.status(400).json({
            message: "Failed to create prescription",
            error: error.message
        });
    }
});

// UPDATE a prescription
router.put("/:id", protect, authorizeRoles("Admin", "Doctor"), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid prescription ID"
            });
        }

        const doctorContext = req.user.role === "Doctor" ? await getAssignedPatientIdsForDoctor(req.user._id) : null;
        if (req.user.role === "Doctor" && !doctorContext?.doctorProfile) {
            return res.status(403).json({
                message: "Forbidden: doctor profile is missing"
            });
        }

        if (req.body.patient) {
            const foundPatient = await Patient.findById(req.body.patient);
            if (!foundPatient) {
                return res.status(404).json({
                    message: "Patient not found"
                });
            }
        }

        if (req.body.doctor) {
            const foundDoctor = await Doctor.findById(req.body.doctor);
            if (!foundDoctor) {
                return res.status(404).json({
                    message: "Doctor not found"
                });
            }
        }

        const existingPrescription = await Prescription.findById(req.params.id).select("doctor");
        if (!existingPrescription) {
            return res.status(404).json({
                message: "Prescription not found"
            });
        }

        if (req.user.role === "Doctor") {
            const doctorProfile = doctorContext?.doctorProfile;
            if (!doctorProfile || String(existingPrescription.doctor) !== String(doctorProfile._id)) {
                return res.status(403).json({
                    message: "Forbidden: you do not have permission to update this prescription"
                });
            }

            if (req.body.patient && !doctorContext.patientIds.includes(req.body.patient)) {
                return res.status(403).json({
                    message: "Forbidden: you can only prescribe to your assigned patients"
                });
            }

            req.body.doctor = doctorProfile._id;
        }

        if (req.body.medicines) {
            const medicineError = await validateMedicineList(req.body.medicines);
            if (medicineError) {
                return res.status(404).json({
                    message: medicineError
                });
            }
        }

        const prescription = await Prescription.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        )
            .populate("patient", "name phone email")
            .populate("doctor", "name specialization email")
            .populate("medicines.medicine", "name brand category");

        res.status(200).json(formatPrescription(prescription));
    } catch (error) {
        res.status(400).json({
            message: "Failed to update prescription",
            error: error.message
        });
    }
});

// DELETE a prescription
router.delete("/:id", protect, authorizeRoles("Admin"), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid prescription ID"
            });
        }

        const prescription = await Prescription.findByIdAndDelete(req.params.id);

        if (!prescription) {
            return res.status(404).json({
                message: "Prescription not found"
            });
        }

        res.status(200).json({
            message: "Prescription deleted successfully",
            prescription
        });
    } catch (error) {
        res.status(400).json({
            message: "Failed to delete prescription",
            error: error.message
        });
    }
});

module.exports = router;
