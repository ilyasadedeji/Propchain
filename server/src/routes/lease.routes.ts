// server/src/routes/lease.routes.ts
import { Router } from 'express';
import { LeaseController } from '../controllers/lease.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validation.middleware';
import { body } from 'express-validator';

const router = Router();

const createLeaseValidation = [
  body('property_id').notEmpty().withMessage('Property ID is required'),
  body('tenant_id').notEmpty().withMessage('Tenant ID is required'),
  body('start_date').isISO8601().withMessage('Valid start date is required'),
  body('end_date').isISO8601().withMessage('Valid end date is required'),
  body('monthly_rent').isFloat({ min: 0 }).withMessage('Valid monthly rent is required'),
  body('security_deposit').isFloat({ min: 0 }).withMessage('Valid security deposit is required'),
];

router.post(
  '/',
  authenticate,
  authorize('landlord', 'property_manager'),
  createLeaseValidation,
  validateRequest,
  LeaseController.create
);

router.get('/', authenticate, LeaseController.getAll);

router.get('/stats', authenticate, LeaseController.getStats);

router.get('/active', authenticate, LeaseController.getActiveLeases);

router.get('/expiring', authenticate, LeaseController.getExpiringLeases);

router.get('/property/:propertyId', authenticate, LeaseController.getByProperty);

router.get('/tenant/:tenantId', authenticate, LeaseController.getByTenant);

router.get('/:id', authenticate, LeaseController.getById);

router.put(
  '/:id',
  authenticate,
  authorize('landlord', 'property_manager'),
  LeaseController.update
);

router.delete(
  '/:id',
  authenticate,
  authorize('landlord', 'property_manager'),
  LeaseController.delete
);

router.patch(
  '/:id/sign',
  authenticate,
  authorize('landlord', 'property_manager'),
  LeaseController.signLease
);

router.patch(
  '/:id/terminate',
  authenticate,
  authorize('landlord', 'property_manager'),
  LeaseController.terminateLease
);

export default router;