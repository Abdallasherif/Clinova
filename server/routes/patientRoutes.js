const express = require("express");
const Patient = require("../models/Patient");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const { getMissingFields, escapeRegex, isValidObjectId } = require("../utils/validation");

const router = express.Router();

async function getAssignedPatientIdsForDoctor(userId) {
    const doctorProfile = await Doctor.findOne({ user: userId });

    if (!doctorProfile) {
        return [];
    }

    const appointments = await Appointment.find({ doctor: doctorProfile._id }).select("patient");
    return [...new Set(appointments.map((appointment) => appointment.patient?.toString()).filter(Boolean))];
}

// GET all patients
router.get("/", protect, authorizeRoles("Admin", "Doctor", "Receptionist"), async (req, res) => {
    try {
        const { q } = req.query;
        const filter = {};

        if (req.user.role === "Doctor") {
            const assignedPatientIds = await getAssignedPatientIdsForDoctor(req.user._id);
            filter._id = { $in: assignedPatientIds };
        }

        if (q) {
            const searchRegex = new RegExp(escapeRegex(q), "i");
            filter.$or = [
                { name: searchRegex },
                { phone: searchRegex },
                { email: searchRegex }
            ];
        }

        const patients = await Patient.find(filter).sort({ createdAt: -1 });

        res.status(200).json(patients);
    } catch (error) {
        res.status(500).json({
            message: "Failed to get patients",
            error: error.message
        });
    }
});

// GET one patient by ID
router.get("/:id", protect, authorizeRoles("Admin", "Doctor", "Receptionist"), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid patient ID"
            });
        }

        if (req.user.role === "Doctor") {
            const assignedPatientIds = await getAssignedPatientIdsForDoctor(req.user._id);
            if (!assignedPatientIds.includes(req.params.id)) {
                return res.status(403).json({
                    message: "Forbidden: you do not have permission to access this patient"
                });
            }
        }

        const patient = await Patient.findById(req.params.id);

        if (!patient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        res.status(200).json(patient);
    } catch (error) {
        res.status(400).json({
            message: "Invalid patient ID",
            error: error.message
        });
    }
});

// UPDATE a patient
router.put("/:id", protect, authorizeRoles("Admin", "Doctor", "Receptionist"), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid patient ID"
            });
        }

        const patient = await Patient.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!patient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        res.status(200).json(patient);
    } catch (error) {
        res.status(400).json({
            message: "Failed to update patient",
            error: error.message
        });
    }
});
// DELETE a patient
router.delete("/:id", protect, authorizeRoles("Admin"), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid patient ID"
            });
        }

        const patient = await Patient.findByIdAndDelete(req.params.id);

        if (!patient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        res.status(200).json({
            message: "Patient deleted successfully",
            patient
        });
    } catch (error) {
        res.status(400).json({
            message: "Failed to delete patient",
            error: error.message
        });
    }
});
// POST create a new patient
router.post("/", protect, authorizeRoles("Admin", "Doctor", "Receptionist"), async (req, res) => {
    try {
        const missingFields = getMissingFields(req.body, ["name", "dateOfBirth", "gender", "phone"]);
        if (missingFields.length > 0) {
            return res.status(400).json({
                message: "Missing required fields",
                fields: missingFields
            });
        }

        const patient = await Patient.create(req.body);

        res.status(201).json(patient);
    } catch (error) {
        res.status(400).json({
            message: "Failed to create patient",
            error: error.message
        });
    }
});

module.exports = router;
