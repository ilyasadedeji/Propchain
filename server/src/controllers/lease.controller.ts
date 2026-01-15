// server/src/controllers/lease.controller.ts
import { Request, Response } from 'express';
import { LeaseModel } from '../models/Lease.model';
import { PropertyModel } from '../models/Property.model';
import { TenantModel } from '../models/Tenant.model';

export class LeaseController {
  // Create a new lease
  static async create(req: Request, res: Response): Promise<any> {
    try {
      const leaseData = req.body;

      // Verify property exists and user owns it
      const property = await PropertyModel.findById(leaseData.property_id);
      if (!property) {
        return res.status(404).json({
          success: false,
          message: 'Property not found',
        });
      }

      const userId = req.user!.userId;
      if (property.owner_id !== userId && req.user!.role !== 'property_manager') {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to create leases for this property',
        });
      }

      // Verify tenant exists
      const tenant = await TenantModel.findById(leaseData.tenant_id);
      if (!tenant) {
        return res.status(404).json({
          success: false,
          message: 'Tenant not found',
        });
      }

      // Create lease
      const lease = await LeaseModel.create(leaseData);

      // Update property status to occupied
      await PropertyModel.updateStatus(leaseData.property_id, 'occupied');

      // Assign tenant to property
      await TenantModel.assignToProperty(leaseData.tenant_id, leaseData.property_id);

      res.status(201).json({
        success: true,
        message: 'Lease created successfully',
        data: { lease },
      });
    } catch (error) {
      console.error('Create lease error:', error);
      res.status(500).json({
        success: false,
        message: 'Error creating lease',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  // Get all leases
  static async getAll(req: Request, res: Response): Promise<any> {
    try {
      const { status, property_id, limit = 50, offset = 0 } = req.query;

      const filters: any = {};
      if (status) filters.status = status;
      if (property_id) filters.property_id = property_id;

      const leases = await LeaseModel.getAll(
        filters,
        parseInt(limit as string),
        parseInt(offset as string)
      );

      res.status(200).json({
        success: true,
        data: {
          leases,
          count: leases.length,
        },
      });
    } catch (error) {
      console.error('Get leases error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching leases',
      });
    }
  }

  // Get lease by ID
  static async getById(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;

      const lease = await LeaseModel.findById(id);

      if (!lease) {
        return res.status(404).json({
          success: false,
          message: 'Lease not found',
        });
      }

      res.status(200).json({
        success: true,
        data: { lease },
      });
    } catch (error) {
      console.error('Get lease error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching lease',
      });
    }
  }

  // Get leases by property
  static async getByProperty(req: Request, res: Response): Promise<any> {
    try {
      const { propertyId } = req.params;

      const leases = await LeaseModel.findByPropertyId(propertyId);

      res.status(200).json({
        success: true,
        data: {
          leases,
          count: leases.length,
        },
      });
    } catch (error) {
      console.error('Get property leases error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching leases',
      });
    }
  }

  // Get leases by tenant
  static async getByTenant(req: Request, res: Response): Promise<any> {
    try {
      const { tenantId } = req.params;

      const leases = await LeaseModel.findByTenantId(tenantId);

      res.status(200).json({
        success: true,
        data: {
          leases,
          count: leases.length,
        },
      });
    } catch (error) {
      console.error('Get tenant leases error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching leases',
      });
    }
  }

  // Update lease
  static async update(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;
      const updates = req.body;

      const lease = await LeaseModel.findById(id);
      if (!lease) {
        return res.status(404).json({
          success: false,
          message: 'Lease not found',
        });
      }

      // Verify ownership
      const property = await PropertyModel.findById(lease.property_id);
      const userId = req.user!.userId;
      if (property?.owner_id !== userId && req.user!.role !== 'property_manager') {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to update this lease',
        });
      }

      const updatedLease = await LeaseModel.update(id, updates);

      res.status(200).json({
        success: true,
        message: 'Lease updated successfully',
        data: { lease: updatedLease },
      });
    } catch (error) {
      console.error('Update lease error:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating lease',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  // Delete lease
  static async delete(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;

      const lease = await LeaseModel.findById(id);
      if (!lease) {
        return res.status(404).json({
          success: false,
          message: 'Lease not found',
        });
      }

      // Verify ownership
      const property = await PropertyModel.findById(lease.property_id);
      const userId = req.user!.userId;
      if (property?.owner_id !== userId && req.user!.role !== 'property_manager') {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to delete this lease',
        });
      }

      await LeaseModel.delete(id);

      res.status(200).json({
        success: true,
        message: 'Lease deleted successfully',
      });
    } catch (error) {
      console.error('Delete lease error:', error);
      res.status(500).json({
        success: false,
        message: 'Error deleting lease',
      });
    }
  }

  // Sign lease
  static async signLease(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;

      const lease = await LeaseModel.signLease(id);

      res.status(200).json({
        success: true,
        message: 'Lease signed and activated',
        data: { lease },
      });
    } catch (error) {
      console.error('Sign lease error:', error);
      res.status(500).json({
        success: false,
        message: 'Error signing lease',
      });
    }
  }

  // Terminate lease
  static async terminateLease(req: Request, res: Response): Promise<any> {
    try {
      const { id } = req.params;

      const lease = await LeaseModel.findById(id);
      if (!lease) {
        return res.status(404).json({
          success: false,
          message: 'Lease not found',
        });
      }

      // Update lease status
      const terminatedLease = await LeaseModel.terminateLease(id);

      // Update property status back to available
      await PropertyModel.updateStatus(lease.property_id, 'available');

      // Remove tenant from property
      await TenantModel.removeFromProperty(lease.tenant_id);

      res.status(200).json({
        success: true,
        message: 'Lease terminated successfully',
        data: { lease: terminatedLease },
      });
    } catch (error) {
      console.error('Terminate lease error:', error);
      res.status(500).json({
        success: false,
        message: 'Error terminating lease',
      });
    }
  }

  // Get expiring leases
  static async getExpiringLeases(req: Request, res: Response): Promise<any> {
    try {
      const { days = 30 } = req.query;

      const leases = await LeaseModel.getExpiringLeases(parseInt(days as string));

      res.status(200).json({
        success: true,
        data: {
          leases,
          count: leases.length,
        },
      });
    } catch (error) {
      console.error('Get expiring leases error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching expiring leases',
      });
    }
  }

// Get active leases
  static async getActiveLeases(_req: Request, res: Response) {
    try {
      const leases = await LeaseModel.getActiveLeases();

      res.status(200).json({
        success: true,
        data: {
          leases,
          count: leases.length,
        },
      });
    } catch (error) {
      console.error('Get active leases error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching active leases',
      });
    }
  }

  // Get lease statistics
  static async getStats(req: Request, res: Response) {
    try {
      const userId = req.user!.userId;

      const stats = await LeaseModel.getLeaseStatsByLandlord(userId);

      res.status(200).json({
        success: true,
        data: { stats },
      });
    } catch (error) {
      console.error('Get lease stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching lease statistics',
      });
    }
  }
}
  
