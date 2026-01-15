// server/src/routes/property.routes.ts
import { Router } from 'express';
import { PropertyController } from '../controllers/property.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validation.middleware';
import { body } from 'express-validator';

const router = Router();

// Validation rules
const createPropertyValidation = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('property_type')
    .isIn(['apartment', 'house', 'commercial', 'condo', 'townhouse'])
    .withMessage('Invalid property type'),
  body('address_line1').trim().notEmpty().withMessage('Address is required'),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('state').trim().notEmpty().withMessage('State is required'),
  body('zip_code').trim().notEmpty().withMessage('Zip code is required'),
  body('monthly_rent').optional().isFloat({ min: 0 }).withMessage('Invalid rent amount'),
  body('bedrooms').optional().isInt({ min: 0 }).withMessage('Invalid number of bedrooms'),
  body('bathrooms').optional().isFloat({ min: 0 }).withMessage('Invalid number of bathrooms'),
];

const updatePropertyValidation = [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
  body('monthly_rent').optional().isFloat({ min: 0 }).withMessage('Invalid rent amount'),
  body('status')
    .optional()
    .isIn(['available', 'occupied', 'maintenance', 'unavailable'])
    .withMessage('Invalid status'),
];

// Routes
router.post(
  '/',
  authenticate,
  authorize('landlord', 'property_manager'),
  createPropertyValidation,
  validateRequest,
  PropertyController.create
);

router.get('/', authenticate, PropertyController.getAll);

router.get('/my-properties', authenticate, PropertyController.getByOwner);

router.get('/stats', authenticate, PropertyController.getOwnerStats);

router.get('/search', authenticate, PropertyController.search);

router.get('/:id', authenticate, PropertyController.getById);

router.put(
  '/:id',
  authenticate,
  authorize('landlord', 'property_manager'),
  updatePropertyValidation,
  validateRequest,
  PropertyController.update
);

router.patch(
  '/:id/status',
  authenticate,
  authorize('landlord', 'property_manager'),
  PropertyController.updateStatus
);

router.delete(
  '/:id',
  authenticate,
  authorize('landlord', 'property_manager'),
  PropertyController.delete
);

export default router;