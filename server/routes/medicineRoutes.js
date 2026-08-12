const express = require("express");
const Medicine = require("../models/Medicine");
const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const { getMissingFields, escapeRegex, isValidObjectId } = require("../utils/validation");

const router = express.Router();

// GET all medicines
router.get("/", protect, authorizeRoles("Admin", "Pharmacist"), async (req, res) => {
    try {
        const { q, status, category } = req.query;
        const filter = {};

        if (status) {
            filter.status = status;
        }

        if (category) {
            filter.category = new RegExp(escapeRegex(category), "i");
        }

        const medicines = await Medicine.find(filter).sort({ createdAt: -1 });
        const searchedMedicines = q
            ? medicines.filter((medicine) => {
                  const search = q.toLowerCase();
                  return (
                      medicine.name.toLowerCase().includes(search) ||
                      medicine.brand.toLowerCase().includes(search) ||
                      medicine.category.toLowerCase().includes(search) ||
                      medicine.status.toLowerCase().includes(search)
                  );
              })
            : medicines;

        res.status(200).json(searchedMedicines);
    } catch (error) {
        res.status(500).json({
            message: "Failed to get medicines",
            error: error.message
        });
    }
});

// GET one medicine by ID
router.get("/:id", protect, authorizeRoles("Admin", "Pharmacist"), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid medicine ID"
            });
        }

        const medicine = await Medicine.findById(req.params.id);

        if (!medicine) {
            return res.status(404).json({
                message: "Medicine not found"
            });
        }

        res.status(200).json(medicine);
    } catch (error) {
        res.status(400).json({
            message: "Invalid medicine ID",
            error: error.message
        });
    }
});

// CREATE a medicine
router.post("/", protect, authorizeRoles("Admin", "Pharmacist"), async (req, res) => {
    try {
        const missingFields = getMissingFields(req.body, [
            "name",
            "category",
            "stockQuantity",
            "unitPrice",
            "expirationDate"
        ]);

        if (missingFields.length > 0) {
            return res.status(400).json({
                message: "Missing required fields",
                fields: missingFields
            });
        }

        const medicine = await Medicine.create(req.body);

        res.status(201).json(medicine);
    } catch (error) {
        res.status(400).json({
            message: "Failed to create medicine",
            error: error.message
        });
    }
});

// UPDATE a medicine
router.put("/:id", protect, authorizeRoles("Admin", "Pharmacist"), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid medicine ID"
            });
        }

        const medicine = await Medicine.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!medicine) {
            return res.status(404).json({
                message: "Medicine not found"
            });
        }

        res.status(200).json(medicine);
    } catch (error) {
        res.status(400).json({
            message: "Failed to update medicine",
            error: error.message
        });
    }
});

// DELETE a medicine
router.delete("/:id", protect, authorizeRoles("Admin", "Pharmacist"), async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid medicine ID"
            });
        }

        const medicine = await Medicine.findByIdAndDelete(req.params.id);

        if (!medicine) {
            return res.status(404).json({
                message: "Medicine not found"
            });
        }

        res.status(200).json({
            message: "Medicine deleted successfully",
            medicine
        });
    } catch (error) {
        res.status(400).json({
            message: "Failed to delete medicine",
            error: error.message
        });
    }
});

module.exports = router;
