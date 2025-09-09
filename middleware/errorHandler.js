const Logger = require('../utils/Logger');
const ApiResponse = require('../utils/ApiResponse');

const handleCastError = (err) => {
    const message = `Invalid ${err.path}: ${err.value}`;
    return ApiResponse.badRequest(message);
};

const handleDuplicateFieldsDB = (err) => {
    const value = err.errmsg ? err.errmsg.match(/(["'])(\\?.)*?\1/)[0] : 'duplicate value';
    const message = `Duplicate field value: ${value}. Please use another value!`;
    return ApiResponse.badRequest(message);
};

const handleValidationError = (err) => {
    const errors = Object.values(err.errors).map(el => el.message);
    const message = `Invalid input data. ${errors.join('. ')}`;
    return ApiResponse.validationError(errors);
};

const handleJWTError = () => {
    return ApiResponse.unauthorized('Invalid token. Please log in again!');
};

const handleJWTExpiredError = () => {
    return ApiResponse.unauthorized('Your token has expired! Please log in again.');
};

const handleSQLError = (err) => {
    let message = 'Database error occurred';
    
    if (err.code === 'ECONNREFUSED') {
        message = 'Database connection refused';
    } else if (err.code === 'ETIMEOUT') {
        message = 'Database connection timeout';
    } else if (err.code === 'ENOTFOUND') {
        message = 'Database server not found';
    } else if (err.number) {
        // SQL Server specific errors
        switch (err.number) {
            case 2:
                message = 'Database server not found';
                break;
            case 18456:
                message = 'Database authentication failed';
                break;
            case 2714:
                message = 'Database object already exists';
                break;
            case 208:
                message = 'Invalid object name';
                break;
            default:
                message = err.message || 'Database error occurred';
        }
    }
    
    return ApiResponse.error(message, 500);
};

const sendErrorDev = (err, res) => {
    const response = {
        success: false,
        error: err,
        message: err.message,
        stack: err.stack,
        timestamp: new Date().toISOString()
    };
    
    res.status(err.statusCode || 500).json(response);
};

const sendErrorProd = (err, res) => {
    // Operational, trusted error: send message to client
    if (err.isOperational) {
        res.status(err.statusCode || 500).json({
            success: false,
            message: err.message,
            timestamp: new Date().toISOString()
        });
    } else {
        // Programming or other unknown error: don't leak error details
        Logger.error('ERROR:', err);
        
        res.status(500).json({
            success: false,
            message: 'Something went wrong!',
            timestamp: new Date().toISOString()
        });
    }
};

module.exports = (err, req, res, next) => {
    err.statusCode = err.statusCode || 500;
    err.status = err.status || 'error';

    // Log error
    Logger.error('Error occurred:', {
        message: err.message,
        stack: err.stack,
        url: req.url,
        method: req.method,
        ip: req.ip,
        userAgent: req.get('User-Agent')
    });

    if (process.env.NODE_ENV === 'development') {
        sendErrorDev(err, res);
    } else {
        let error = { ...err };
        error.message = err.message;

        // Handle specific error types
        if (error.name === 'CastError') {
            const response = handleCastError(error);
            return res.status(response.statusCode).json(response);
        }
        
        if (error.code === 11000) {
            const response = handleDuplicateFieldsDB(error);
            return res.status(response.statusCode).json(response);
        }
        
        if (error.name === 'ValidationError') {
            const response = handleValidationError(error);
            return res.status(response.statusCode).json(response);
        }
        
        if (error.name === 'JsonWebTokenError') {
            const response = handleJWTError();
            return res.status(response.statusCode).json(response);
        }
        
        if (error.name === 'TokenExpiredError') {
            const response = handleJWTExpiredError();
            return res.status(response.statusCode).json(response);
        }

        // Handle SQL Server errors
        if (error.code || error.number) {
            const response = handleSQLError(error);
            return res.status(response.statusCode).json(response);
        }

        sendErrorProd(error, res);
    }
};