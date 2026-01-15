import { Router } from 'express';
import { MaintenanceController } from '../controllers/maintenance.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';

const router = Router();

router.post('/', authenticate, MaintenanceController.create);
router.get('/', authenticate, MaintenanceController.getAll);
router.get('/stats', authenticate, MaintenanceController.getStats);
router.get('/urgent', authenticate, MaintenanceController.getUrgent);
router.get('/property/:propertyId', authenticate, MaintenanceController.getByProperty);
router.get('/:id', authenticate, MaintenanceController.getById);
router.put('/:id', authenticate, MaintenanceController.update);
router.delete('/:id', authenticate, authorize('landlord', 'property_manager'), MaintenanceController.delete);
router.patch('/:id/status', authenticate, MaintenanceController.updateStatus);
router.patch('/:id/assign', authenticate, authorize('landlord', 'property_manager'), MaintenanceController.assignRequest);

export default router;