
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';

// Routes
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import tradeRoutes from './routes/tradeRoutes.js';
import strategyRoutes from './routes/strategyRoutes.js';

// Controllers
import {
    uploadTradeScreenshots,
    getTradeScreenshots,
    deleteScreenshot
} from './controllers/screenshotController.js';

// Middleware
import {
    notFound,
    errorHandler
} from './middleware/errorMiddleware.js';

import { authenticateUser } from './middleware/authMiddleware.js';
import { uploadScreenshot } from './middleware/uploadsMiddleware.js';

// Validators
import {
    tradeIdValidation,
    validateRequest
} from './validators/tradeValidators.js';

import {
    screenshotIdValidation,
    validatScreenshotRequest
} from './validators/screenshotValidators.js';

dotenv.config();

const app = express();

const PORT = process.env.PORT || 5000;

// ======================================
// GLOBAL MIDDLEWARE
// ======================================

app.use(helmet());

app.use(cors());

app.use(express.json({ limit: '1mb' }));

app.use(express.urlencoded({ extended: true }));

// ======================================
// WELCOME ENDPOINT
// ======================================

app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Welcome to Forex Journal API',
        version: '1.0.0'
    });
});

// ======================================
// API ROUTES
// ======================================

app.use('/api/health', healthRoutes);

app.use('/api/auth', authRoutes);

app.use('/api/users', userRoutes);

app.use('/api/trades', tradeRoutes);

app.use('/api/strategies', strategyRoutes);

// ======================================
// TRADE SCREENSHOT ROUTES
// ======================================

// Upload screenshots
app.post(
    '/api/trades/:id/screenshots',
    authenticateUser,
    tradeIdValidation,
    validateRequest,
    (req, res, next) => {
        uploadScreenshot(req, res, (error) => {
            if (error) return next(error);
            next();
        });
    },
    uploadTradeScreenshots
);

// Get trade screenshots
app.get(
    '/api/trades/:id/screenshots',
    authenticateUser,
    tradeIdValidation,
    validateRequest,
    getTradeScreenshots
);

// Delete screenshot
app.delete(
    '/api/screenshots/:id',
    authenticateUser,
    screenshotIdValidation,
    validatScreenshotRequest,
    deleteScreenshot
);

// ======================================
// ERROR HANDLING
// IMPORTANT: KEEP THESE AT THE BOTTOM
// ======================================

app.use(notFound);

app.use(errorHandler);

// ======================================
// START SERVER
// ======================================

const server = app.listen(PORT, () => {
    console.log('================================');
    console.log('Forex Journal Backend');
    console.log(`Server running on port ${PORT}`);
    console.log(`URL: http://localhost:${PORT}`);
    console.log('================================');
});

// ======================================
// GRACEFUL SHUTDOWN
// ======================================

const shutdown = async () => {
    console.log('Shutting down server...');

    server.close(async () => {
        const { default: pool } = await import('./config/database.js');

        await pool.end();

        console.log('Server and database connections closed.');

        process.exit(0);
    });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
