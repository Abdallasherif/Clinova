const express = require("express");
const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const Medicine = require("../models/Medicine");
const Prescription = require("../models/Prescription");
const User = require("../models/User");

const router = express.Router();

function formatRecentAppointment(appointment) {
    return {
        id: appointment._id,
        patient: appointment.patient ? appointment.patient.name : null,
        doctor: appointment.doctor ? appointment.doctor.name : null,
        appointmentDate: appointment.appointmentDate,
        appointmentTime: appointment.appointmentTime,
        status: appointment.status
    };
}

// GET dashboard statistics
router.get(
    "/stats",
    protect,
    authorizeRoles("Admin", "Doctor", "Pharmacist", "Receptionist"),
    async (req, res) => {
        try {
            const [
                totalPatients,
                totalDoctors,
                totalAppointments,
                scheduledAppointments,
                completedAppointments,
                cancelledAppointments,
                totalMedicines,
                lowStockMedicines,
                expiredMedicines,
                totalPrescriptions,
                activeUsers,
                recentAppointments
            ] = await Promise.all([
                Patient.countDocuments(),
                Doctor.countDocuments(),
                Appointment.countDocuments(),
                Appointment.countDocuments({ status: "Scheduled" }),
                Appointment.countDocuments({ status: "Completed" }),
                Appointment.countDocuments({ status: "Cancelled" }),
                Medicine.countDocuments(),
                Medicine.countDocuments({ stockQuantity: { $lte: 10 } }),
                Medicine.countDocuments({ status: "Expired" }),
                Prescription.countDocuments(),
                User.countDocuments({ status: "Active" }),
                Appointment.find()
                    .populate("patient", "name")
                    .populate("doctor", "name")
                    .sort({ createdAt: -1 })
                    .limit(5)
            ]);

            res.status(200).json({
                totals: {
                    patients: totalPatients,
                    doctors: totalDoctors,
                    appointments: totalAppointments,
                    medicines: totalMedicines,
                    prescriptions: totalPrescriptions,
                    activeUsers
                },
                appointmentsByStatus: {
                    scheduled: scheduledAppointments,
                    completed: completedAppointments,
                    cancelled: cancelledAppointments
                },
                medicineAlerts: {
                    lowStock: lowStockMedicines,
                    expired: expiredMedicines
                },
                recentAppointments: recentAppointments.map(formatRecentAppointment)
            });
        } catch (error) {
            res.status(500).json({
                message: "Failed to load dashboard statistics",
                error: error.message
            });
        }
    }
);

module.exports = router;
