class ApiResponse {
    static success(data = null, message = 'Success', statusCode = 200) {
        return {
            success: true,
            statusCode,
            message,
            data,
            timestamp: new Date().toISOString()
        };
    }

    static error(message = 'Internal Server Error', statusCode = 500, errors = null) {
        return {
            success: false,
            statusCode,
            message,
            errors,
            timestamp: new Date().toISOString()
        };
    }

    static notFound(message = 'Resource not found') {
        return this.error(message, 404);
    }

    static badRequest(message = 'Bad Request', errors = null) {
        return this.error(message, 400, errors);
    }

    static unauthorized(message = 'Unauthorized') {
        return this.error(message, 401);
    }

    static forbidden(message = 'Forbidden') {
        return this.error(message, 403);
    }

    static conflict(message = 'Conflict') {
        return this.error(message, 409);
    }

    static validationError(errors) {
        return this.error('Validation Error', 422, errors);
    }
}

module.exports = ApiResponse;