// server/src/models/MaintenanceRequest.model.ts
import { pool } from '../config/database';

export interface MaintenanceRequest {
  id: string;
  property_id: string;
  tenant_id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'completed' | 'cancelled';
  category?: 'plumbing' | 'electrical' | 'hvac' | 'appliance' | 'structural' | 'other';
  images?: string[];
  assigned_to?: string;
  estimated_cost?: number;
  actual_cost?: number;
  completed_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface CreateMaintenanceRequestDTO {
  property_id: string;
  tenant_id: string;
  title: string;
  description: string;
  priority?: string;
  category?: string;
  images?: string[];
}

export class MaintenanceRequestModel {
  static async create(requestData: CreateMaintenanceRequestDTO): Promise<MaintenanceRequest> {
    const {
      property_id, tenant_id, title, description, priority, category, images
    } = requestData;

    const query = `
      INSERT INTO maintenance_requests (
        property_id, tenant_id, title, description, priority, category, images, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'open')
      RETURNING *
    `;

    const values = [
      property_id, tenant_id, title, description,
      priority || 'medium', category, JSON.stringify(images || [])
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findById(id: string): Promise<any | null> {
    const query = `
      SELECT mr.*,
             p.title as property_title, p.address_line1, p.city, p.state,
             u1.first_name as tenant_first_name, u1.last_name as tenant_last_name,
             u1.email as tenant_email, u1.phone as tenant_phone,
             u2.first_name as assigned_first_name, u2.last_name as assigned_last_name
      FROM maintenance_requests mr
      LEFT JOIN properties p ON mr.property_id = p.id
      LEFT JOIN tenants t ON mr.tenant_id = t.id
      LEFT JOIN users u1 ON t.user_id = u1.id
      LEFT JOIN users u2 ON mr.assigned_to = u2.id
      WHERE mr.id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  static async findByPropertyId(propertyId: string): Promise<MaintenanceRequest[]> {
    const query = `
      SELECT mr.*,
             u.first_name as tenant_first_name, u.last_name as tenant_last_name
      FROM maintenance_requests mr
      LEFT JOIN tenants t ON mr.tenant_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE mr.property_id = $1
      ORDER BY 
        CASE mr.priority
          WHEN 'urgent' THEN 1
          WHEN 'high' THEN 2
          WHEN 'medium' THEN 3
          WHEN 'low' THEN 4
        END,
        mr.created_at DESC
    `;
    const result = await pool.query(query, [propertyId]);
    return result.rows;
  }

  static async findByTenantId(tenantId: string): Promise<MaintenanceRequest[]> {
    const query = `
      SELECT mr.*,
             p.title as property_title, p.address_line1
      FROM maintenance_requests mr
      LEFT JOIN properties p ON mr.property_id = p.id
      WHERE mr.tenant_id = $1
      ORDER BY mr.created_at DESC
    `;
    const result = await pool.query(query, [tenantId]);
    return result.rows;
  }

  static async getAll(filters: any = {}, limit = 50, offset = 0): Promise<MaintenanceRequest[]> {
    let query = `
      SELECT mr.*,
             p.title as property_title,
             u.first_name as tenant_first_name, u.last_name as tenant_last_name
      FROM maintenance_requests mr
      LEFT JOIN properties p ON mr.property_id = p.id
      LEFT JOIN tenants t ON mr.tenant_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE 1=1
    `;
    
    const values: any[] = [];
    let paramCount = 1;

    if (filters.status) {
      query += ` AND mr.status = $${paramCount}`;
      values.push(filters.status);
      paramCount++;
    }

    if (filters.priority) {
      query += ` AND mr.priority = $${paramCount}`;
      values.push(filters.priority);
      paramCount++;
    }

    if (filters.category) {
      query += ` AND mr.category = $${paramCount}`;
      values.push(filters.category);
      paramCount++;
    }

    if (filters.property_id) {
      query += ` AND mr.property_id = $${paramCount}`;
      values.push(filters.property_id);
      paramCount++;
    }

    query += ` ORDER BY 
      CASE mr.priority
        WHEN 'urgent' THEN 1
        WHEN 'high' THEN 2
        WHEN 'medium' THEN 3
        WHEN 'low' THEN 4
      END,
      mr.created_at DESC
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;
    values.push(limit, offset);

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async update(id: string, updates: Partial<MaintenanceRequest>): Promise<MaintenanceRequest> {
    const allowedFields = [
      'title', 'description', 'priority', 'status', 'category',
      'assigned_to', 'estimated_cost', 'actual_cost'
    ];

    const fields = Object.keys(updates).filter(key => allowedFields.includes(key));
    
    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    const setClause = fields.map((field, idx) => `${field} = $${idx + 2}`).join(', ');
    const values = fields.map(field => updates[field as keyof MaintenanceRequest]);

    const query = `
      UPDATE maintenance_requests 
      SET ${setClause}, updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;

    const result = await pool.query(query, [id, ...values]);
    return result.rows[0];
  }

  static async delete(id: string): Promise<void> {
    const query = 'DELETE FROM maintenance_requests WHERE id = $1';
    await pool.query(query, [id]);
  }

  static async updateStatus(id: string, status: string): Promise<MaintenanceRequest> {
    const query = `
      UPDATE maintenance_requests 
      SET status = $1, 
          completed_at = CASE WHEN $1 = 'completed' THEN NOW() ELSE completed_at END,
          updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `;
    const result = await pool.query(query, [status, id]);
    return result.rows[0];
  }

  static async assignRequest(id: string, userId: string): Promise<MaintenanceRequest> {
    const query = `
      UPDATE maintenance_requests 
      SET assigned_to = $1, status = 'in_progress', updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `;
    const result = await pool.query(query, [userId, id]);
    return result.rows[0];
  }

  static async getStatsByLandlord(landlordId: string): Promise<any> {
    const query = `
      SELECT 
        COUNT(*) as total_requests,
        COUNT(CASE WHEN mr.status = 'open' THEN 1 END) as open_requests,
        COUNT(CASE WHEN mr.status = 'in_progress' THEN 1 END) as in_progress_requests,
        COUNT(CASE WHEN mr.status = 'completed' THEN 1 END) as completed_requests,
        COUNT(CASE WHEN mr.priority = 'urgent' THEN 1 END) as urgent_requests,
        COALESCE(SUM(mr.actual_cost), 0) as total_maintenance_cost
      FROM maintenance_requests mr
      JOIN properties p ON mr.property_id = p.id
      WHERE p.owner_id = $1
    `;
    const result = await pool.query(query, [landlordId]);
    return result.rows[0];
  }

  static async getUrgentRequests(): Promise<MaintenanceRequest[]> {
    const query = `
      SELECT mr.*,
             p.title as property_title, p.address_line1,
             u.first_name as tenant_first_name, u.last_name as tenant_last_name,
             u.email as tenant_email, u.phone as tenant_phone
      FROM maintenance_requests mr
      LEFT JOIN properties p ON mr.property_id = p.id
      LEFT JOIN tenants t ON mr.tenant_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE mr.priority = 'urgent' AND mr.status != 'completed'
      ORDER BY mr.created_at ASC
    `;
    const result = await pool.query(query);
    return result.rows;
  }
}