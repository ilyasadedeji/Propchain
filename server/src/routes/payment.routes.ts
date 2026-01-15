
// server/src/routes/payment.routes.ts
import { Router } from 'express';
import { PaymentController } from '../controllers/payment.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validation.middleware';
import { body } from 'express-validator';

const router = Router();

const createPaymentValidation = [
  body('lease_id').notEmpty().withMessage('Lease ID is required'),
  body('tenant_id').notEmpty().withMessage('Tenant ID is required'),
  body('amount').isFloat({ min: 0 }).withMessage('Valid amount is required'),
  body('payment_type')
    .isIn(['rent', 'security_deposit', 'late_fee', 'maintenance', 'utility'])
    .withMessage('Valid payment type is required'),
  body('due_date').isISO8601().withMessage('Valid due date is required'),
];

router.post(
  '/',
  authenticate,
  authorize('landlord', 'property_manager'),
  createPaymentValidation,
  validateRequest,
  PaymentController.create
);

router.post(
  '/recurring',
  authenticate,
  authorize('landlord', 'property_manager'),
  PaymentController.createRecurringPayments
);

router.post(
  '/create-intent',
  authenticate,
  PaymentController.createPaymentIntent
);

router.get('/', authenticate, PaymentController.getAll);

router.get('/stats', authenticate, PaymentController.getStats);

router.get('/overdue', authenticate, PaymentController.getOverduePayments);

router.get('/upcoming', authenticate, PaymentController.getUpcomingPayments);

router.get('/:id', authenticate, PaymentController.getById);

router.put(
  '/:id',
  authenticate,
  authorize('landlord', 'property_manager'),
  PaymentController.update
);

router.delete(
  '/:id',
  authenticate,
  authorize('landlord', 'property_manager'),
  PaymentController.delete
);

router.patch(
  '/:id/process',
  authenticate,
  authorize('landlord', 'property_manager'),
  PaymentController.processPayment
);

export default router;