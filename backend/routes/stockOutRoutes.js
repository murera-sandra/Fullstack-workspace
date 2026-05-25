import express from 'express';
import { 
    getStockOut,
    getStockOutById,
    createStockOut,
    updateStockOut,
    deleteStockOut,
    getDailyStockOutReport,
    getDailyStockStatusReport
} from '../controller/stockOutController.js';

const router = express.Router();

router.get('/reports/daily-stockout', getDailyStockOutReport);
router.get('/reports/daily-status', getDailyStockStatusReport);
router.get('/', getStockOut);
router.get('/:id', getStockOutById);
router.post('/', createStockOut);
router.put('/:id', updateStockOut);
router.delete('/:id', deleteStockOut);
    
export default router;
