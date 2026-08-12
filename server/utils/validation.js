const mongoose = require("mongoose");

function getMissingFields(body, fields) {
    return fields.filter((field) => {
        const value = body[field];
        return value === undefined || value === null || value === "";
    });
}

function escapeRegex(value) {
    if (typeof value !== "string") {
        return "";
    }

    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isValidObjectId(id) {
    return mongoose.Types.ObjectId.isValid(id);
}

module.exports = {
    getMissingFields,
    escapeRegex,
    isValidObjectId
};
