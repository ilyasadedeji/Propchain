// server/src/controllers/maintenance.controller.ts
import { Request, Response } from 'express';
import { MaintenanceRequestModel } from '../models/MaintenanceRequest.model';
import { PropertyModel } from '../models/Property.model';

export class MaintenanceController {
  // Create maintenance request
  static async create(req: Request, res: Response): Promise<any> {
    try {
      const requestData = req.body;

      // Verify property exists
      const property = await PropertyModel.findById(requestData.property_id);
      if (!property) {
        return res.status(404).json({
          success: false,
          message: 'Property not found',
        });
      }

      const maintenanceRequest = await MaintenanceRequestModel.create(requestData);

      res.status(201).json({
        success: true,
        message: 'Maintenance request created successfully',
        data: { request: maintenanceRequest },
      });
    } catch (error) {
      console.error('Create maintenance request error:', error);
      res.status(500).json({
        success: false,
        message: 'Error creating maintenance request',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  // Get all maintenance requests
  static async getAll(req: Request, res: Response): Promise<any> {
    try {
      const { status, priority, category, property_id, limit = 50, offset = 0 } = req.query;

      const filters: any = {};
      if (status) filters.status = status;
      if (priority) filters.priority = priority;
      if (category) filters.category = category;
      if (property_id) filters.property_id = property_id;

      const requests = await MaintenanceRequestModel.getAll(
        filters,
        parseInt(limit as string),
        parseInt(offset as string)
      );

      res.status(200).json({
        success: true,
        data: {
          requests,
          count: requests.length,
        },
      });
    } catch (error) {
      console.error('Get maintenance requests error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching maintenance requests',
      });
    }
  }

  // Get request by ID
  static async getById(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;

      const request = await MaintenanceRequestModel.findById(id);

      if (!request) {
        return res.status(404).json({
          success: false,
          message: 'Maintenance request not found',
        });
      }

      res.status(200).json({
        success: true,
        data: { request },
      });
    } catch (error) {
      console.error('Get maintenance request error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching maintenance request',
      });
    }
  }

  // Get requests by property
  static async getByProperty(req: Request, res: Response): Promise<any> {
    try {
      const { propertyId } = req.params;

      const requests = await MaintenanceRequestModel.findByPropertyId(propertyId);

      res.status(200).json({
        success: true,
        data: {
          requests,
          count: requests.length,
        },
      });
    } catch (error) {
      console.error('Get property maintenance requests error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching maintenance requests',
      });
    }
  }

  // Update maintenance request
  static async update(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;
      const updates = req.body;

      const request = await MaintenanceRequestModel.findById(id);
      if (!request) {
        return res.status(404).json({
          success: false,
          message: 'Maintenance request not found',
        });
      }

      const updatedRequest = await MaintenanceRequestModel.update(id, updates);

      res.status(200).json({
        success: true,
        message: 'Maintenance request updated successfully',
        data: { request: updatedRequest },
      });
    } catch (error) {
      console.error('Update maintenance request error:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating maintenance request',
      });
    }
  }

  // Delete maintenance request
  static async delete(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;

      const request = await MaintenanceRequestModel.findById(id);
      if (!request) {
        return res.status(404).json({
          success: false,
          message: 'Maintenance request not found',
        });
      }

      await MaintenanceRequestModel.delete(id);

      res.status(200).json({
        success: true,
        message: 'Maintenance request deleted successfully',
      });
    } catch (error) {
      console.error('Delete maintenance request error:', error);
      res.status(500).json({
        success: false,
        message: 'Error deleting maintenance request',
      });
    }
  }

  // Update status
  static async updateStatus(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!status || !['open', 'in_progress', 'completed', 'cancelled'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid status value',
        });
      }

      const request = await MaintenanceRequestModel.updateStatus(id, status);

      res.status(200).json({
        success: true,
        message: 'Status updated successfully',
        data: { request },
      });
    } catch (error) {
      console.error('Update status error:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating status',
      });
    }
  }

  // Assign request
  static async assignRequest(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;
      const { user_id } = req.body;

      if (!user_id) {
        return res.status(400).json({
          success: false,
          message: 'User ID is required',
        });
      }

      const request = await MaintenanceRequestModel.assignRequest(id, user_id);

      res.status(200).json({
        success: true,
        message: 'Maintenance request assigned successfully',
        data: { request },
      });
    } catch (error) {
      console.error('Assign request error:', error);
      res.status(500).json({
        success: false,
        message: 'Error assigning maintenance request',
      });
    }
  }

  // Get urgent requests
  static async getUrgent(_req: Request, res: Response): Promise<any> {
    try {
      const requests = await MaintenanceRequestModel.getUrgentRequests();

      res.status(200).json({
        success: true,
        data: {
          requests,
          count: requests.length,
        },
      });
    } catch (error) {
      console.error('Get urgent requests error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching urgent requests',
      });
    }
  }

  // Get statistics
  static async getStats(req: Request, res: Response): Promise<any> {
    try {
      const userId = req.user!.userId;

      const stats = await MaintenanceRequestModel.getStatsByLandlord(userId);

      res.status(200).json({
        success: true,
        data: { stats },
      });
    } catch (error) {
      console.error('Get maintenance stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching maintenance statistics',
      });
    }
  }
}