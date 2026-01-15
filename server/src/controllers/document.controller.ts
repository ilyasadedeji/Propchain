// server/src/controllers/document.controller.ts
import { Request, Response } from 'express';
import { DocumentModel } from '../models/Document.model';
import { PropertyModel } from '../models/Property.model';

export class DocumentController {
  // Upload/Create document
  static async create(req: Request, res: Response): Promise<any> {
    try {
      const userId = req.user!.userId;
      const { property_id, tenant_id, document_type, title, signature_required } = req.body;

      // Verify property exists and user owns it
      const property = await PropertyModel.findById(property_id);
      if (!property) {
        return res.status(404).json({
          success: false,
          message: 'Property not found',
        });
      }

      if (property.owner_id !== userId && req.user!.role !== 'property_manager') {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to upload documents for this property',
        });
      }

      // In a real app, you'd handle file upload here with multer/S3
      // For now, we'll use a placeholder URL
      const file_url = req.body.file_url || `https://propchain-docs.s3.amazonaws.com/${Date.now()}-${title}.pdf`;

      const documentData = {
        property_id,
        tenant_id,
        document_type,
        title,
        file_url,
        file_size: req.body.file_size,
        file_type: req.body.file_type || 'application/pdf',
        uploaded_by: userId,
        signature_required: signature_required || false,
      };

      const document = await DocumentModel.create(documentData);

      res.status(201).json({
        success: true,
        message: 'Document uploaded successfully',
        data: { document },
      });
    } catch (error) {
      console.error('Upload document error:', error);
      res.status(500).json({
        success: false,
        message: 'Error uploading document',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  // Get all documents
  static async getAll(req: Request, res: Response): Promise<any> {
    try {
      const { document_type, property_id, signature_required, limit = 50, offset = 0 } = req.query;

      const filters: any = {};
      if (document_type) filters.document_type = document_type;
      if (property_id) filters.property_id = property_id;
      if (signature_required !== undefined) filters.signature_required = signature_required === 'true';

      const documents = await DocumentModel.getAll(
        filters,
        parseInt(limit as string),
        parseInt(offset as string)
      );

      res.status(200).json({
        success: true,
        data: {
          documents,
          count: documents.length,
        },
      });
    } catch (error) {
      console.error('Get documents error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching documents',
      });
    }
  }

  // Get document by ID
  static async getById(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;

      const document = await DocumentModel.findById(id);

      if (!document) {
        return res.status(404).json({
          success: false,
          message: 'Document not found',
        });
      }

      res.status(200).json({
        success: true,
        data: { document },
      });
    } catch (error) {
      console.error('Get document error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching document',
      });
    }
  }

  // Get documents by property
  static async getByProperty(req: Request, res: Response): Promise<any> {
    try {
      const { propertyId } = req.params;

      const documents = await DocumentModel.findByPropertyId(propertyId);

      res.status(200).json({
        success: true,
        data: {
          documents,
          count: documents.length,
        },
      });
    } catch (error) {
      console.error('Get property documents error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching documents',
      });
    }
  }

  // Update document
  static async update(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;
      const updates = req.body;

      const document = await DocumentModel.findById(id);
      if (!document) {
        return res.status(404).json({
          success: false,
          message: 'Document not found',
        });
      }

      // Verify ownership
      const property = await PropertyModel.findById(document.property_id);
      const userId = req.user!.userId;
      if (property?.owner_id !== userId && req.user!.role !== 'property_manager') {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to update this document',
        });
      }

      const updatedDocument = await DocumentModel.update(id, updates);

      res.status(200).json({
        success: true,
        message: 'Document updated successfully',
        data: { document: updatedDocument },
      });
    } catch (error) {
      console.error('Update document error:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating document',
      });
    }
  }

  // Delete document
  static async delete(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;

      const document = await DocumentModel.findById(id);
      if (!document) {
        return res.status(404).json({
          success: false,
          message: 'Document not found',
        });
      }

      // Verify ownership
      const property = await PropertyModel.findById(document.property_id);
      const userId = req.user!.userId;
      if (property?.owner_id !== userId && req.user!.role !== 'property_manager') {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to delete this document',
        });
      }

      await DocumentModel.delete(id);

      res.status(200).json({
        success: true,
        message: 'Document deleted successfully',
      });
    } catch (error) {
      console.error('Delete document error:', error);
      res.status(500).json({
        success: false,
        message: 'Error deleting document',
      });
    }
  }

  // Sign document
  static async signDocument(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;

      const document = await DocumentModel.signDocument(id);

      res.status(200).json({
        success: true,
        message: 'Document signed successfully',
        data: { document },
      });
    } catch (error) {
      console.error('Sign document error:', error);
      res.status(500).json({
        success: false,
        message: 'Error signing document',
      });
    }
  }

  // Get unsigned documents
  static async getUnsigned(req: Request, res: Response): Promise<any> {
    try {
      const { property_id } = req.query;

      const documents = await DocumentModel.getUnsignedDocuments(property_id as string);

      res.status(200).json({
        success: true,
        data: {
          documents,
          count: documents.length,
        },
      });
    } catch (error) {
      console.error('Get unsigned documents error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching unsigned documents',
      });
    }
  }

  // Get document statistics
  static async getStats(req: Request, res: Response): Promise<any> {
    try {
      const userId = req.user!.userId;

      const stats = await DocumentModel.getDocumentStatsByLandlord(userId);

      res.status(200).json({
        success: true,
        data: { stats },
      });
    } catch (error) {
      console.error('Get document stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching document statistics',
      });
    }
  }

  // Search documents
  static async search(req: Request, res: Response): Promise<any> {
    try {
      const { q, limit = 20 } = req.query;

      if (!q || typeof q !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Search query is required',
        });
      }

      const documents = await DocumentModel.search(q, parseInt(limit as string));

      res.status(200).json({
        success: true,
        data: {
          documents,
          count: documents.length,
        },
      });
    } catch (error) {
      console.error('Search documents error:', error);
      res.status(500).json({
        success: false,
        message: 'Error searching documents',
      });
    }
  }
}