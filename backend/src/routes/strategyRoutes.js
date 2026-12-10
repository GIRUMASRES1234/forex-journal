import express from 'express';
import {
    createStrategy,
    getStrategy,
    updateStrategy,
    deleteStrategy
} from '../controllers/strategyController.js';

import {authenticateUser} from '../middleware/authMiddleware.js';
const router=express.Router();

router.use(authenticateUser);

//Create Strategy
router.post('/',createStrategy)
//fet strategy
router.get('/',getStrategy);

//Update strategy
router.put('/:id',updateStrategy);

//Delte strategy
router.delete('/:id',deleteStrategy);
export default router;
