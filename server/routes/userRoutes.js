const express = require("express");
const User = require("../models/User");
const Doctor = require("../models/Doctor");
const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const { getMissingFields, escapeRegex, isValidObjectId } = require("../utils/validation");

const router = express.Router();

function sanitizeUser(user) {
    if (!user) {
        return user;
    }

    const plainUser = user.toObject ? user.toObject() : user;
    delete plainUser.password;
    return plainUser;
}

function sanitizeDoctor(doctor) {
    if (!doctor) {
        return doctor;
    }

    const plainDoctor = doctor.toObject ? doctor.toObject() : doctor;
    return plainDoctor;
}

function getDoctorFields(body = {}) {
    return {
        specialization: body.specialization,
        phone: body.phone,
        licenseNumber: body.licenseNumber,
        yearsOfExperience: body.yearsOfExperience
    };
}

function getMissingDoctorFields(body = {}) {
    return getMissingFields(body, ["specialization", "phone", "licenseNumber", "yearsOfExperience"]);
}

async function attachDoctorProfile(users) {
    const usersArray = Array.isArray(users) ? users : [users];
    const doctorProfiles = await Doctor.find({
        user: { $in: usersArray.map((user) => user._id) }
    });

    const doctorMap = new Map(
        doctorProfiles.map((doctor) => [doctor.user?.toString(), sanitizeDoctor(doctor)])
    );

    return usersArray.map((user) => {
        const sanitizedUser = sanitizeUser(user);

        if (sanitizedUser.role === "Doctor") {
            sanitizedUser.doctorProfile = doctorMap.get(user._id.toString()) || null;
        }

        return sanitizedUser;
    });
}

async function syncDoctorProfile(user, body, previousRole = null) {
    const doctorFields = getDoctorFields(body);
    const existingDoctor = await Doctor.findOne({ user: user._id });

    if (user.role !== "Doctor") {
        if (previousRole === "Doctor" || existingDoctor) {
            await Doctor.findOneAndDelete({ user: user._id });
        }

        return null;
    }

    const hasRequiredDoctorFields =
        doctorFields.specialization !== undefined &&
        doctorFields.phone !== undefined &&
        doctorFields.licenseNumber !== undefined &&
        doctorFields.yearsOfExperience !== undefined;

    if (!existingDoctor && !hasRequiredDoctorFields) {
        const missingFields = getMissingDoctorFields(body);
        const error = new Error("Missing required doctor profile fields");
        error.statusCode = 400;
        error.fields = missingFields;
        throw error;
    }

    if (existingDoctor) {
        existingDoctor.name = user.name;
        existingDoctor.email = user.email;
        existingDoctor.status = user.status;

        if (doctorFields.specialization !== undefined) {
            existingDoctor.specialization = doctorFields.specialization;
        }

        if (doctorFields.phone !== undefined) {
            existingDoctor.phone = doctorFields.phone;
        }

        if (doctorFields.licenseNumber !== undefined) {
            existingDoctor.licenseNumber = doctorFields.licenseNumber;
        }

        if (doctorFields.yearsOfExperience !== undefined) {
            existingDoctor.yearsOfExperience = Number(doctorFields.yearsOfExperience);
        }

        return existingDoctor.save();
    }

    return Doctor.create({
        name: user.name,
        email: user.email,
        status: user.status,
        user: user._id,
        specialization: doctorFields.specialization,
        phone: doctorFields.phone,
        licenseNumber: doctorFields.licenseNumber,
        yearsOfExperience: Number(doctorFields.yearsOfExperience)
    });
}

// GET all users
router.get("/", protect, authorizeRoles("Admin"), async (req, res) => {
    try {
        const { q, role, status } = req.query;
        const filter = {};

        if (role) {
            filter.role = role;
        }

        if (status) {
            filter.status = status;
        }

        const users = await User.find(filter).sort({ createdAt: -1 });
        const usersWithProfiles = await attachDoctorProfile(users);
        const searchedUsers = q
            ? usersWithProfiles.filter((user) => {
                  const search = q.toLowerCase();
                  const profileText = user.doctorProfile
                      ? [
                            user.doctorProfile.specialization,
                            user.doctorProfile.phone,
                            user.doctorProfile.licenseNumber
                        ]
                            .filter(Boolean)
                            .join(" ")
                            .toLowerCase()
                      : "";

                  return (
                      user.name.toLowerCase().includes(search) ||
                      user.email.toLowerCase().includes(search) ||
                      user.role.toLowerCase().includes(search) ||
                      user.status.toLowerCase().includes(search) ||
                      profileText.includes(search)
                  );
              })
            : usersWithProfiles;

        res.status(200).json(searchedUsers);
    } catch (error) {
        res.status(500).json({
            message: "Failed to get users",
            error: error.message
        });
    }
});

// CREATE a user
router.post("/", protect, authorizeRoles("Admin"), async (req, res) => {
    let createdUser = null;
    try {
        const { name, email, password, role, status } = req.body;

        const missingFields = getMissingFields(req.body, ["name", "email", "password", "role"]);
        if (missingFields.length > 0) {
            return res.status(400).json({
                message: "Missing required fields",
                fields: missingFields
            });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                message: "A user with this email already exists"
            });
        }

        createdUser = await User.create({
            name,
            email,
            password,
            role,
            status
        });

        const doctorProfile = await syncDoctorProfile(createdUser, req.body);
        const responseUser = sanitizeUser(createdUser);

        if (doctorProfile) {
            responseUser.doctorProfile = sanitizeDoctor(doctorProfile);
        }

        res.status(201).json(responseUser);
    } catch (error) {
        if (createdUser && error.message === "Missing required doctor profile fields") {
            await User.findByIdAndDelete(createdUser._id);
        }

        res.status(400).json({
            message: "Failed to create user",
            fields: error.fields,
            error: error.message
        });
    }
});

// GET one user by ID
router.get("/:id", protect, authorizeRoles("Admin"), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const [userWithProfile] = await attachDoctorProfile(user);

        res.status(200).json(userWithProfile);
    } catch (error) {
        res.status(400).json({
            message: "Invalid user ID",
            error: error.message
        });
    }
});

// UPDATE a user
router.put("/:id", protect, authorizeRoles("Admin"), async (req, res) => {
    let previousUserSnapshot = null;
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        previousUserSnapshot = user.toObject();
        const previousRole = user.role;
        const { name, email, password, role, status } = req.body;

        if (name !== undefined) user.name = name;
        if (email !== undefined) user.email = email;
        if (password !== undefined) user.password = password;
        if (role !== undefined) user.role = role;
        if (status !== undefined) user.status = status;

        const updatedUser = await user.save();
        const doctorProfile = await syncDoctorProfile(updatedUser, req.body, previousRole);
        const responseUser = sanitizeUser(updatedUser);

        if (doctorProfile) {
            responseUser.doctorProfile = sanitizeDoctor(doctorProfile);
        }

        res.status(200).json(responseUser);
    } catch (error) {
        if (previousUserSnapshot && error.message === "Missing required doctor profile fields") {
            await User.findByIdAndUpdate(previousUserSnapshot._id, previousUserSnapshot);
        }

        res.status(400).json({
            message: "Failed to update user",
            fields: error.fields,
            error: error.message
        });
    }
});

// DELETE a user
router.delete("/:id", protect, authorizeRoles("Admin"), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await User.findByIdAndDelete(req.params.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        await Doctor.findOneAndDelete({ user: user._id });

        res.status(200).json({
            message: "User deleted successfully",
            user: sanitizeUser(user)
        });
    } catch (error) {
        res.status(400).json({
            message: "Failed to delete user",
            error: error.message
        });
    }
});

module.exports = router;
