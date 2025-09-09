const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
require('dotenv').config();

// Import utilities and middleware
const { connectDB } = require('./config/database');
const globalErrorHandler = require('./middleware/errorHandler');
const requestLogger = require('./middleware/requestLogger');
const { generalLimiter } = require('./middleware/rateLimiter');
const ApiResponse = require('./utils/ApiResponse');
const Logger = require('./utils/Logger');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const serviceRoutes = require('./routes/services');
const barberRoutes = require('./routes/barbers');
const bookingRoutes = require('./routes/bookings');
const reviewRoutes = require('./routes/reviews');
const workingHoursRoutes = require('./routes/working-hours');

const app = express();
const PORT = process.env.PORT || 3001;

// Trust proxy for rate limiting
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
        },
    },
}));

// CORS configuration
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Compression middleware
app.use(compression());

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging
app.use(requestLogger);

// Rate limiting
app.use(generalLimiter);

// Health check endpoint
app.get('/health', async (req, res) => {
    try {
        const { healthCheck } = require('./config/database');
        const dbHealth = await healthCheck();
        
        res.json(ApiResponse.success({
            status: 'OK',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            environment: process.env.NODE_ENV || 'development',
            database: dbHealth
        }, 'Server is healthy'));
    } catch (error) {
        Logger.error('Health check failed:', error);
        res.status(503).json(ApiResponse.error('Service unavailable', 503));
    }
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/barbers', barberRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/working-hours', workingHoursRoutes);

// Handle 404 routes
app.all('*', (req, res) => {
    res.status(404).json(
        ApiResponse.notFound(`Route ${req.originalUrl} not found`)
    );
});

// Global error handling middleware
app.use(globalErrorHandler);

// Start server
const startServer = async () => {
    try {
        // Connect to database
        await connectDB();
        Logger.info('✅ Database connected successfully');

        // Start listening
        const server = app.listen(PORT, () => {
            Logger.info(`🚀 Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
            Logger.info(`📊 Health check: http://localhost:${PORT}/health`);
            Logger.info(`📚 API Base URL: http://localhost:${PORT}/api`);
        });

        // Graceful shutdown
        const gracefulShutdown = (signal) => {
            Logger.info(`Received ${signal}. Shutting down gracefully...`);
            server.close(async () => {
                try {
                    const { closeDB } = require('./config/database');
                    await closeDB();
                    Logger.info('✅ Database connection closed');
                } catch (error) {
                    Logger.error('❌ Error closing database:', error);
                }
                Logger.info('✅ Process terminated');
                process.exit(0);
            });
        };

        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    } catch (error) {
        Logger.error('❌ Failed to start server:', error);
        process.exit(1);
    }
};

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    Logger.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
    Logger.error(err.name, err.message);
    process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
    Logger.error('UNHANDLED REJECTION! 💥 Shutting down...');
    Logger.error(err.name, err.message);
    process.exit(1);
});

// Start the server
startServer();

module.exports = app;