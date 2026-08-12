const mongoose = require("mongoose");

const medicineSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        brand: {
            type: String,
            trim: true,
            default: ""
        },

        category: {
            type: String,
            required: true,
            trim: true
        },

        stockQuantity: {
            type: Number,
            required: true,
            min: 0
        },

        unitPrice: {
            type: Number,
            required: true,
            min: 0
        },

        expirationDate: {
            type: Date,
            required: true
        },

        description: {
            type: String,
            trim: true,
            default: ""
        },

        status: {
            type: String,
            enum: ["Available", "Out of Stock", "Expired"],
            default: "Available"
        }
    },
    {
        timestamps: true
    }
);

const Medicine = mongoose.model("Medicine", medicineSchema);

module.exports = Medicine;
