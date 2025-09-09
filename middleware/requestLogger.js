const Logger = require('../utils/Logger');

const requestLogger = (req, res, next) => {
    const start = Date.now();
    
    // Log request
    Logger.info('Incoming request', {
        method: req.method,
        url: req.url,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        timestamp: new Date().toISOString()
    });

    // Override res.json to log response
    const originalJson = res.json;
    res.json = function(body) {
        const duration = Date.now() - start;
        
        Logger.info('Outgoing response', {
            method: req.method,
            url: req.url,
            statusCode: res.statusCode,
            duration: `${duration}ms`,
            timestamp: new Date().toISOString()
        });

        return originalJson.call(this, body);
    };

    next();
};

module.exports = requestLogger;