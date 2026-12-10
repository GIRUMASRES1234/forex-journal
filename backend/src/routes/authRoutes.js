

import express from 'express';
import rateLimit from 'express-rate-limit';

import {
    register,
    login
} from '../controllers/authController.js';

import {
    registerValidation,
    loginValidation,
    validateRequest
} from '../validators/authValidators.js';

const router = express.Router();

// Limit repeated authentication requests
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many authentication attempts. Please try again later.'
    }
});

// Register
router.post(
    '/register',
    authLimiter,
    registerValidation,
    validateRequest,
    register
);

// Login
router.post(
    '/login',
    authLimiter,
    loginValidation,
    validateRequest,
    login
);

export default router;
