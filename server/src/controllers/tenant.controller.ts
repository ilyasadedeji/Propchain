// server/src/controllers/tenant.controller.ts
import { Request, Response } from 'express';
import { TenantModel } from '../models/Tenant.model';
import { UserModel } from '../models/User.model';

export class TenantController {
  // Create a new tenant
  static async create(req: Request, res: Response) {
    try {
      const { email, password, first_name, last_name, phone, ...tenantData } = req.body;

      // Check if user exists
      let user = await UserModel.findByEmail(email);
      
      if (!user) {
        // Create user account for tenant
        user = await UserModel.create({
          email,
          password: password || 'TempPass123', // Temporary password
          first_name,
          last_name,
          phone,
          role: 'tenant',
        });
      }

      // Check if tenant profile already exists
      const existingTenant = await TenantModel.findByUserId(user.id);
      if (existingTenant) {
        return res.status(409).json({
          success: false,
          message: 'Tenant profile already exists for this user',
        });
      }

      // Create tenant profile
      const tenant = await TenantModel.create({
        user_id: user.id,
        ...tenantData,
      });

      return res.status(201).json({
        success: true,
        message: 'Tenant created successfully',
        data: { tenant },
      });
    } catch (error) {
      console.error('Create tenant error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error creating tenant',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  // Get all tenants
  static async getAll(req: Request, res: Response) {
    try {
      const { limit = 50, offset = 0 } = req.query;

      const tenants = await TenantModel.getAll(
        parseInt(limit as string),
        parseInt(offset as string)
      );

      res.status(200).json({
        success: true,
        data: {
          tenants,
          count: tenants.length,
        },
      });
    } catch (error) {
      console.error('Get tenants error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching tenants',
      });
    }
  }

  // Get tenant by ID
  static async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const tenant = await TenantModel.findById(id);

      if (!tenant) {
        return res.status(404).json({
          success: false,
          message: 'Tenant not found',
        });
      }

      return res.status(200).json({
        success: true,
        data: { tenant },
      });
    } catch (error) {
      console.error('Get tenant error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error fetching tenant',
      });
    }
  }

  // Get tenants by property
  static async getByProperty(req: Request, res: Response) {
    try {
      const { propertyId } = req.params;

      const tenants = await TenantModel.findByPropertyId(propertyId);

      res.status(200).json({
        success: true,
        data: {
          tenants,
          count: tenants.length,
        },
      });
    } catch (error) {
      console.error('Get property tenants error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching tenants',
      });
    }
  }

  // Update tenant
  static async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const updates = req.body;

      const tenant = await TenantModel.findById(id);
      if (!tenant) {
        return res.status(404).json({
          success: false,
          message: 'Tenant not found',
        });
      }

      const updatedTenant = await TenantModel.update(id, updates);

      return res.status(200).json({
        success: true,
        message: 'Tenant updated successfully',
        data: { tenant: updatedTenant },
      });
    } catch (error) {
      console.error('Update tenant error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error updating tenant',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  // Delete tenant
  static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const tenant = await TenantModel.findById(id);
      if (!tenant) {
        return res.status(404).json({
          success: false,
          message: 'Tenant not found',
        });
      }

      await TenantModel.delete(id);

      return res.status(200).json({
        success: true,
        message: 'Tenant deleted successfully',
      });
    } catch (error) {
      console.error('Delete tenant error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error deleting tenant',
      });
    }
  }

  // Update background check status
  static async updateBackgroundCheck(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!status || !['pending', 'approved', 'rejected'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid background check status',
        });
      }

      const tenant = await TenantModel.updateBackgroundCheckStatus(id, status);

      return res.status(200).json({
        success: true,
        message: 'Background check status updated',
        data: { tenant },
      });
    } catch (error) {
      console.error('Update background check error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error updating background check',
      });
    }
  }

  // Assign tenant to property
  static async assignToProperty(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { property_id } = req.body;

      if (!property_id) {
        return res.status(400).json({
          success: false,
          message: 'Property ID is required',
        });
      }

      const tenant = await TenantModel.assignToProperty(id, property_id);

      return res.status(200).json({
        success: true,
        message: 'Tenant assigned to property',
        data: { tenant },
      });
    } catch (error) {
      console.error('Assign tenant error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error assigning tenant',
      });
    }
  }

  // Remove tenant from property
  static async removeFromProperty(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const tenant = await TenantModel.removeFromProperty(id);

      res.status(200).json({
        success: true,
        message: 'Tenant removed from property',
        data: { tenant },
      });
    } catch (error) {
      console.error('Remove tenant error:', error);
      res.status(500).json({
        success: false,
        message: 'Error removing tenant',
      });
    }
  }

  // Search tenants
  static async search(req: Request, res: Response) {
    try {
      const { q, limit = 20 } = req.query;

      if (!q || typeof q !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Search query is required',
        });
      }

      const tenants = await TenantModel.search(q, parseInt(limit as string));

      return res.status(200).json({
        success: true,
        data: {
          tenants,
          count: tenants.length,
        },
      });
    } catch (error) {
      console.error('Search tenants error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error searching tenants',
      });
    }
  }
}