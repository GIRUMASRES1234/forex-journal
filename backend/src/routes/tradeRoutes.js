
import express from 'express';

import {
    createTrade,
    getTrades,
    getTradeById,
    updateTrade,
    deleteTrade,
    closeTrade
} from '../controllers/tradeController.js';

import {
    authenticateUser
} from '../middleware/authMiddleware.js';

import {
    createTradeValidation,
    tradeIdValidation,
    getTradesValidation,
    validateRequest
} from '../validators/tradeValidators.js';

const router = express.Router();

// All trade routes require authentication
router.use(authenticateUser);

// Create trade
router.post(
    '/',
    createTradeValidation,
    validateRequest,
    createTrade
);

// Get all trades with filters
router.get(
    '/',
    getTradesValidation,
    validateRequest,
    getTrades
);

// Get one trade
router.get(
    '/:id',
    tradeIdValidation,
    validateRequest,
    getTradeById
);

// Update trade
router.put(
    '/:id',
    [...tradeIdValidation, ...createTradeValidation],
    validateRequest,
    updateTrade
);

// Delete trade
router.delete(
    '/:id',
    tradeIdValidation,
    validateRequest,
    deleteTrade,
   
);
router.patch('/:id/close', closeTrade);
export default router;
