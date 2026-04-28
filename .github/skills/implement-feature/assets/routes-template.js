import { Router } from 'express';
import { authenticate } from '../middleware/authHandler.js';
import {
  getAllResourceNames,
  getResourceNameById,
  createResourceName,
  updateResourceName,
  deleteResourceName,
} from '../controllers/resourceNameController.js';

const router = Router();

router.get('/', getAllResourceNames);
router.get('/:id', getResourceNameById);
router.post('/', authenticate, createResourceName);
router.put('/:id', authenticate, updateResourceName);
router.delete('/:id', authenticate, deleteResourceName);

export default router;
