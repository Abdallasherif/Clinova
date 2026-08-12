const express = require("express");
const Doctor = require("../models/Doctor");
const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const { getMissingFields, escapeRegex, isValidObjectId } = require("../utils/validation");

const router = express.Router();

// GET all doctors
router.get("/", protect, authorizeRoles("Admin", "Receptionist"), async (req, res) => {
    try {
        const { q, specialization, status } = req.query;
        const filter = {};

        if (specialization) {
            filter.specialization = new RegExp(escapeRegex(specialization), "i");
        }

        if (status) {
            filter.status = status;
        }

        const doctors = await Doctor.find(filter).sort({ createdAt: -1 });
        const searchedDoctors = q
            ? doctors.filter((doctor) => {
                  const search = q.toLowerCase();
                  return (
                      doctor.name.toLowerCase().includes(search) ||
                      doctor.specialization.toLowerCase().includes(search) ||
                      doctor.phone.toLowerCase().includes(search) ||
                      doctor.email.toLowerCase().includes(search)
                  );
              })
            : doctors;

        res.status(200).json(searchedDoctors);
    } catch (error) {
        res.status(500).json({
            message: "Failed to get doctors",
            error: error.message
        });
    }
});

// GET one doctor by ID
router.get("/:id", protect, authorizeRoles("Admin"), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid doctor ID"
            });
        }

        const doctor = await Doctor.findById(req.params.id);

        if (!doctor) {
            return res.status(404).json({
                message: "Doctor not found"
            });
        }

        res.status(200).json(doctor);
    } catch (error) {
        res.status(400).json({
            message: "Invalid doctor ID",
            error: error.message
        });
    }
});

// CREATE a doctor
router.post("/", protect, authorizeRoles("Admin"), async (req, res) => {
    try {
        const missingFields = getMissingFields(req.body, [
            "name",
            "specialization",
            "phone",
            "email",
            "licenseNumber",
            "yearsOfExperience"
        ]);

        if (missingFields.length > 0) {
            return res.status(400).json({
                message: "Missing required fields",
                fields: missingFields
            });
        }

        const doctor = await Doctor.create(req.body);

        res.status(201).json(doctor);
    } catch (error) {
        res.status(400).json({
            message: "Failed to create doctor",
            error: error.message
        });
    }
});

// UPDATE a doctor
router.put("/:id", protect, authorizeRoles("Admin"), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid doctor ID"
            });
        }

        const doctor = await Doctor.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!doctor) {
            return res.status(404).json({
                message: "Doctor not found"
            });
        }

        res.status(200).json(doctor);
    } catch (error) {
        res.status(400).json({
            message: "Failed to update doctor",
            error: error.message
        });
    }
});

// DELETE a doctor
router.delete("/:id", protect, authorizeRoles("Admin"), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid doctor ID"
            });
        }

        const doctor = await Doctor.findByIdAndDelete(req.params.id);

        if (!doctor) {
            return res.status(404).json({
                message: "Doctor not found"
            });
        }

        res.status(200).json({
            message: "Doctor deleted successfully",
            doctor
        });
    } catch (error) {
        res.status(400).json({
            message: "Failed to delete doctor",
            error: error.message
        });
    }
});

module.exports = router;
