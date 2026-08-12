function notFound(req, res, next) {
    const error = new Error(`Route not found - ${req.originalUrl}`);
    res.status(404);
    next(error);
}

function errorHandler(err, req, res, next) {
    let statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
    let message = err.message || "Something went wrong";

    if (err.name === "CastError") {
        statusCode = 400;
        message = "Invalid ID format";
    }

    if (err.code === 11000) {
        statusCode = 400;
        const duplicateField = Object.keys(err.keyValue || {})[0] || "field";
        message = `${duplicateField} already exists`;
    }

    if (err.name === "ValidationError") {
        statusCode = 400;
        message = Object.values(err.errors)
            .map((item) => item.message)
            .join(", ");
    }

    res.status(statusCode).json({
        message,
        error: process.env.NODE_ENV === "production" ? undefined : err.message
    });
}

module.exports = {
    notFound,
    errorHandler
};
