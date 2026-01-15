// server/src/controllers/property.controller.ts
import { Request, Response } from 'express';
import { PropertyModel } from '../models/Property.model';

export class PropertyController {
  // Create a new property
  static async create(req: Request, res: Response) {
    try {
      const userId = req.user!.userId;
      const propertyData = {
        ...req.body,
        owner_id: userId,
      };

      const property = await PropertyModel.create(propertyData);

      res.status(201).json({
        success: true,
        message: 'Property created successfully',
        data: { property },
      });
    } catch (error) {
      console.error('Create property error:', error);
      res.status(500).json({
        success: false,
        message: 'Error creating property',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  // Get all properties (with filters)
  static async getAll(req: Request, res: Response) {
    try {
      const {
        property_type,
        status,
        city,
        state,
        min_price,
        max_price,
        bedrooms,
        bathrooms,
        limit = 50,
        offset = 0,
      } = req.query;

      const filters: any = {};
      if (property_type) filters.property_type = property_type;
      if (status) filters.status = status;
      if (city) filters.city = city;
      if (state) filters.state = state;
      if (min_price) filters.min_price = parseFloat(min_price as string);
      if (max_price) filters.max_price = parseFloat(max_price as string);
      if (bedrooms) filters.bedrooms = parseInt(bedrooms as string);
      if (bathrooms) filters.bathrooms = parseFloat(bathrooms as string);

      const properties = await PropertyModel.getAll(
        filters,
        parseInt(limit as string),
        parseInt(offset as string)
      );

      res.status(200).json({
        success: true,
        data: {
          properties,
          count: properties.length,
          limit: parseInt(limit as string),
          offset: parseInt(offset as string),
        },
      });
    } catch (error) {
      console.error('Get properties error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching properties',
      });
    }
  }

  // Get properties by owner
  static async getByOwner(req: Request, res: Response) {
    try {
      const userId = req.user!.userId;
      const { limit = 50, offset = 0 } = req.query;

      const properties = await PropertyModel.findByOwnerId(
        userId,
        parseInt(limit as string),
        parseInt(offset as string)
      );

      res.status(200).json({
        success: true,
        data: {
          properties,
          count: properties.length,
        },
      });
    } catch (error) {
      console.error('Get owner properties error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching properties',
      });
    }
  }

  // Get single property by ID
  static async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const property = await PropertyModel.findById(id);

      if (!property) {
        return res.status(404).json({
          success: false,
          message: 'Property not found',
        });
      }

      return res.status(200).json({
        success: true,
        data: { property },
      });
    } catch (error) {
      console.error('Get property error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error fetching property',
      });
    }
  }

  // Update property
  static async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.user!.userId;
      const updates = req.body;

      // Verify ownership
      const property = await PropertyModel.findById(id);
      if (!property) {
        return res.status(404).json({
          success: false,
          message: 'Property not found',
        });
      }

      if (property.owner_id !== userId && req.user!.role !== 'property_manager') {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to update this property',
        });
      }

      const updatedProperty = await PropertyModel.update(id, updates);

      return res.status(200).json({
        success: true,
        message: 'Property updated successfully',
        data: { property: updatedProperty },
      });
    } catch (error) {
      console.error('Update property error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error updating property',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  // Delete property
  static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.user!.userId;

      // Verify ownership
      const property = await PropertyModel.findById(id);
      if (!property) {
        return res.status(404).json({
          success: false,
          message: 'Property not found',
        });
      }

      if (property.owner_id !== userId && req.user!.role !== 'property_manager') {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to delete this property',
        });
      }

      await PropertyModel.delete(id);

      return res.status(200).json({
        success: true,
        message: 'Property deleted successfully',
      });
    } catch (error) {
      console.error('Delete property error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error deleting property',
      });
    }
  }

  // Update property status
  static async updateStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const userId = req.user!.userId;

      if (!status || !['available', 'occupied', 'maintenance', 'unavailable'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid status value',
        });
      }

      // Verify ownership
      const property = await PropertyModel.findById(id);
      if (!property) {
        return res.status(404).json({
          success: false,
          message: 'Property not found',
        });
      }

      if (property.owner_id !== userId && req.user!.role !== 'property_manager') {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to update this property',
        });
      }

      const updatedProperty = await PropertyModel.updateStatus(id, status);

      return res.status(200).json({
        success: true,
        message: 'Property status updated successfully',
        data: { property: updatedProperty },
      });
    } catch (error) {
      console.error('Update status error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error updating property status',
      });
    }
  }

  // Search properties
  static async search(req: Request, res: Response) {
    try {
      const { q, limit = 20 } = req.query;

      if (!q || typeof q !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Search query is required',
        });
      }

      const properties = await PropertyModel.search(q, parseInt(limit as string));

      return res.status(200).json({
        success: true,
        data: {
          properties,
          count: properties.length,
        },
      });
    } catch (error) {
      console.error('Search properties error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error searching properties',
      });
    }
  }

  // Get owner statistics
  static async getOwnerStats(req: Request, res: Response) {
    try {
      const userId = req.user!.userId;

      const stats = await PropertyModel.getStatsByOwner(userId);

      res.status(200).json({
        success: true,
        data: { stats },
      });
    } catch (error) {
      console.error('Get owner stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching statistics',
      });
    }
  }
}