import express from 'express';
import { 
    getSpareParts,
    getSparePartById,
    createSparePart,
    updateSparePart,
    deleteSparePart  
} from '../controller/sparePartController.js';

const router = express.Router();

router.get('/', getSpareParts);
router.get('/:id', getSparePartById);
router.post('/', createSparePart);
router.put('/:id', updateSparePart);
router.delete('/:id', deleteSparePart);

    
export default router;
