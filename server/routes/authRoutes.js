const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Doctor = require("../models/Doctor");
const protect = require("../middleware/authMiddleware");
const { getMissingFields } = require("../utils/validation");

const router = express.Router();

function signToken(userId) {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        expiresIn: "7d"
    });
}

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

    return doctor.toObject ? doctor.toObject() : doctor;
}

async function attachDoctorProfile(user) {
    if (!user) {
        return null;
    }

    const sanitizedUser = sanitizeUser(user);

    if (sanitizedUser.role !== "Doctor") {
        return sanitizedUser;
    }

    const doctorProfile = await Doctor.findOne({ user: sanitizedUser._id });
    sanitizedUser.doctorProfile = doctorProfile ? sanitizeDoctor(doctorProfile) : null;

    return sanitizedUser;
}

// Register a new user
router.post("/register", async (req, res) => {
    try {
        const { name, email, password, role, status } = req.body;

        const missingFields = getMissingFields(req.body, ["name", "email", "password"]);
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

        const userCount = await User.countDocuments();
        let roleToSave = "Receptionist";
        let isAuthorizedAdmin = false;

        if (userCount === 0) {
            roleToSave = role || "Admin";
        } else if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
            try {
                const token = req.headers.authorization.split(" ")[1];
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                const requester = await User.findById(decoded.id);

                if (requester && requester.role === "Admin" && role) {
                    roleToSave = role;
                    isAuthorizedAdmin = true;
                }
            } catch (error) {
                return res.status(403).json({
                    message: "Only an admin can create additional users"
                });
            }
        } else if (userCount > 0) {
            return res.status(403).json({
                message: "Only an admin can create additional users"
            });
        }

        const user = await User.create({
            name,
            email,
            password,
            role: roleToSave,
            status
        });

        const token = signToken(user._id);

        const userWithProfile = await attachDoctorProfile(user);

        res.status(201).json({
            message: "User registered successfully",
            token,
            user: userWithProfile
        });
    } catch (error) {
        res.status(400).json({
            message: "Failed to register user",
            error: error.message
        });
    }
});

// Login user
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        const missingFields = getMissingFields(req.body, ["email", "password"]);
        if (missingFields.length > 0) {
            return res.status(400).json({
                message: "Missing required fields",
                fields: missingFields
            });
        }

        const user = await User.findOne({ email }).select("+password");

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isMatch = await user.matchPassword(password);

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = signToken(user._id);

        const userWithProfile = await attachDoctorProfile(user);

        res.status(200).json({
            message: "Login successful",
            token,
            user: userWithProfile
        });
    } catch (error) {
        res.status(400).json({
            message: "Failed to login",
            error: error.message
        });
    }
});

// Get current logged-in user
router.get("/me", protect, async (req, res) => {
    const userWithProfile = await attachDoctorProfile(req.user);

    res.status(200).json({
        user: userWithProfile
    });
});

module.exports = router;
