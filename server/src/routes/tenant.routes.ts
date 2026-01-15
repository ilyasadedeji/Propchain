// server/src/routes/tenant.routes.ts
import { Router } from 'express';
import { TenantController } from '../controllers/tenant.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validation.middleware';
import { body } from 'express-validator';

const router = Router();

const createTenantValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('first_name').trim().notEmpty().withMessage('First name is required'),
  body('last_name').trim().notEmpty().withMessage('Last name is required'),
];

router.post(
  '/',
  authenticate,
  authorize('landlord', 'property_manager'),
  createTenantValidation,
  validateRequest,
  TenantController.create
);

router.get(
  '/',
  authenticate,
  authorize('landlord', 'property_manager'),
  TenantController.getAll
);

router.get(
  '/search',
  authenticate,
  authorize('landlord', 'property_manager'),
  TenantController.search
);

router.get(
  '/property/:propertyId',
  authenticate,
  authorize('landlord', 'property_manager'),
  TenantController.getByProperty
);

router.get('/:id', authenticate, TenantController.getById);

router.put(
  '/:id',
  authenticate,
  authorize('landlord', 'property_manager'),
  TenantController.update
);

router.delete(
  '/:id',
  authenticate,
  authorize('landlord', 'property_manager'),
  TenantController.delete
);

router.patch(
  '/:id/background-check',
  authenticate,
  authorize('landlord', 'property_manager'),
  TenantController.updateBackgroundCheck
);

router.patch(
  '/:id/assign-property',
  authenticate,
  authorize('landlord', 'property_manager'),
  TenantController.assignToProperty
);

router.patch(
  '/:id/remove-property',
  authenticate,
  authorize('landlord', 'property_manager'),
  TenantController.removeFromProperty
);

export default router;