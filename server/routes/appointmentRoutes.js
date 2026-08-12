const express = require("express");
const Appointment = require("../models/Appointment");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const { getMissingFields, escapeRegex, isValidObjectId } = require("../utils/validation");

const router = express.Router();

async function getDoctorProfileForUser(userId) {
    return Doctor.findOne({ user: userId });
}

function formatAppointment(appointment) {
    if (!appointment) {
        return appointment;
    }

    return {
        id: appointment._id,
        patient: appointment.patient
            ? {
                  id: appointment.patient._id,
                  name: appointment.patient.name,
                  phone: appointment.patient.phone,
                  email: appointment.patient.email
              }
            : null,
        doctor: appointment.doctor
            ? {
                  id: appointment.doctor._id,
                  name: appointment.doctor.name,
                  specialization: appointment.doctor.specialization,
                  email: appointment.doctor.email
              }
            : null,
        appointmentDate: appointment.appointmentDate,
        appointmentTime: appointment.appointmentTime,
        reason: appointment.reason,
        status: appointment.status,
        notes: appointment.notes,
        createdAt: appointment.createdAt,
        updatedAt: appointment.updatedAt
    };
}

// GET all appointments
router.get("/", protect, authorizeRoles("Admin", "Doctor", "Receptionist"), async (req, res) => {
    try {
        const { q, status, date, patientId, doctorId } = req.query;
        const doctorProfile = req.user.role === "Doctor" ? await getDoctorProfileForUser(req.user._id) : null;

        if (req.user.role === "Doctor" && !doctorProfile) {
            return res.status(403).json({
                message: "Forbidden: doctor profile is missing"
            });
        }

        const appointments = await Appointment.find(doctorProfile ? { doctor: doctorProfile._id } : {})
            .populate("patient", "name phone email")
            .populate("doctor", "name specialization email")
            .sort({ appointmentDate: 1, appointmentTime: 1 });

        const filteredAppointments = appointments.filter((appointment) => {
            if (status && appointment.status !== status) {
                return false;
            }

            if (date) {
                const appointmentDate = new Date(appointment.appointmentDate).toISOString().slice(0, 10);
                if (appointmentDate !== date) {
                    return false;
                }
            }

            if (patientId && String(appointment.patient?._id) !== String(patientId)) {
                return false;
            }

            if (doctorId && String(appointment.doctor?._id) !== String(doctorId)) {
                return false;
            }

            if (q) {
                const search = q.toLowerCase();
                const patientName = appointment.patient?.name?.toLowerCase() || "";
                const doctorName = appointment.doctor?.name?.toLowerCase() || "";
                const reason = appointment.reason?.toLowerCase() || "";

                return (
                    patientName.includes(search) ||
                    doctorName.includes(search) ||
                    reason.includes(search) ||
                    appointment.status.toLowerCase().includes(search)
                );
            }

            return true;
        });

        res.status(200).json(filteredAppointments.map(formatAppointment));
    } catch (error) {
        res.status(500).json({
            message: "Failed to get appointments",
            error: error.message
        });
    }
});

// GET one appointment by ID
router.get("/:id", protect, authorizeRoles("Admin", "Doctor", "Receptionist"), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        const doctorProfile = req.user.role === "Doctor" ? await getDoctorProfileForUser(req.user._id) : null;
        if (req.user.role === "Doctor" && !doctorProfile) {
            return res.status(403).json({
                message: "Forbidden: doctor profile is missing"
            });
        }

        const appointment = await Appointment.findById(req.params.id)
            .populate("patient", "name phone email")
            .populate("doctor", "name specialization email");

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        if (doctorProfile && String(appointment.doctor?._id) !== String(doctorProfile._id)) {
            return res.status(403).json({
                message: "Forbidden: you do not have permission to access this appointment"
            });
        }

        res.status(200).json(formatAppointment(appointment));
    } catch (error) {
        res.status(400).json({
            message: "Invalid appointment ID",
            error: error.message
        });
    }
});

// CREATE an appointment
router.post("/", protect, authorizeRoles("Admin", "Receptionist"), async (req, res) => {
    try {
        const { patient, doctor, appointmentDate, appointmentTime, reason, status, notes } = req.body;

        const missingFields = getMissingFields(req.body, ["patient", "doctor", "appointmentDate", "appointmentTime"]);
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

        const foundDoctor = await Doctor.findById(doctor);
        if (!foundDoctor) {
            return res.status(404).json({
                message: "Doctor not found"
            });
        }

        const appointment = await Appointment.create({
            patient,
            doctor,
            appointmentDate,
            appointmentTime,
            reason,
            status,
            notes
        });

        const populatedAppointment = await Appointment.findById(appointment._id)
            .populate("patient", "name phone email")
            .populate("doctor", "name specialization email");

        res.status(201).json(formatAppointment(populatedAppointment));
    } catch (error) {
        res.status(400).json({
            message: "Failed to create appointment",
            error: error.message
        });
    }
});

// UPDATE an appointment
router.put("/:id", protect, authorizeRoles("Admin", "Receptionist"), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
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

        const appointment = await Appointment.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        )
            .populate("patient", "name phone email")
            .populate("doctor", "name specialization email");

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        res.status(200).json(formatAppointment(appointment));
    } catch (error) {
        res.status(400).json({
            message: "Failed to update appointment",
            error: error.message
        });
    }
});

// DELETE an appointment
router.delete("/:id", protect, authorizeRoles("Admin"), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        const appointment = await Appointment.findByIdAndDelete(req.params.id);

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        res.status(200).json({
            message: "Appointment deleted successfully",
            appointment
        });
    } catch (error) {
        res.status(400).json({
            message: "Failed to delete appointment",
            error: error.message
        });
    }
});

module.exports = router;
