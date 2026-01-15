// server/src/routes/document.routes.ts
import { Router } from 'express';
import { DocumentController } from '../controllers/document.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validation.middleware';
import { body } from 'express-validator';

const router = Router();

const createDocumentValidation = [
  body('property_id').notEmpty().withMessage('Property ID is required'),
  body('document_type')
    .isIn(['lease', 'inspection', 'invoice', 'insurance', 'tax_document', 'other'])
    .withMessage('Valid document type is required'),
  body('title').trim().notEmpty().withMessage('Title is required'),
];

router.post(
  '/',
  authenticate,
  authorize('landlord', 'property_manager'),
  createDocumentValidation,
  validateRequest,
  DocumentController.create
);

router.get('/', authenticate, DocumentController.getAll);

router.get('/stats', authenticate, DocumentController.getStats);

router.get('/unsigned', authenticate, DocumentController.getUnsigned);

router.get('/search', authenticate, DocumentController.search);

router.get('/property/:propertyId', authenticate, DocumentController.getByProperty);

router.get('/:id', authenticate, DocumentController.getById);

router.put(
  '/:id',
  authenticate,
  authorize('landlord', 'property_manager'),
  DocumentController.update
);

router.delete(
  '/:id',
  authenticate,
  authorize('landlord', 'property_manager'),
  DocumentController.delete
);

router.patch('/:id/sign', authenticate, DocumentController.signDocument);

export default router;