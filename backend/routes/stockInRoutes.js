import express from 'express';
import { 
    getStockIn,
    getStockInById,
    createStockIn,
    updateStockIn,
    deleteStockIn  
} from '../controller/stockinController.js';

const router = express.Router();

router.get('/', getStockIn);
router.get('/:id', getStockInById);
router.post('/', createStockIn);
router.put('/:id', updateStockIn);
router.delete('/:id', deleteStockIn);
    
export default router;
