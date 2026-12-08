class HttpError extends Error {
    constructor(status, message, details) {
        super(message)
        this.status = status
        this.details = details
    }
}

const sendError = (error, req, res, next) => {
    if (res.headersSent) return next(error)

    let status = 500
    let message = "Internal server error"
    let details

    if (error instanceof HttpError) {
        status = error.status
        message = error.message
        details = error.details
    } else if (error.code === 11000) {
        status = 409
        message = "This record already exists"
    } else if (error.name === "ValidationError" || error.name === "CastError" || error.type === "entity.parse.failed") {
        status = 400
        message = "Invalid request data"
    } else if (error.code === "LIMIT_FILE_SIZE" || error.type === "entity.too.large") {
        status = 413
        message = "The upload or request exceeds the size limit"
    } else if (error.name === "MulterError") {
        status = 400
        message = "Invalid image upload"
    }

    if (status >= 500) {
        console.error("Request failed", { method: req.method, status, name: error.name, code: error.code })
    }
    return res.status(status).json({ message, isError: true, ...details })
}

module.exports = { HttpError, sendError }
