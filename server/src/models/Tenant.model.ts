// server/src/models/Tenant.model.ts
import { pool } from '../config/database';

export interface Tenant {
  id: string;
  user_id: string;
  property_id?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  employment_status?: string;
  employer_name?: string;
  monthly_income?: number;
  credit_score?: number;
  background_check_status: 'pending' | 'approved' | 'rejected';
  move_in_date?: Date;
  move_out_date?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface CreateTenantDTO {
  user_id: string;
  property_id?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  employment_status?: string;
  employer_name?: string;
  monthly_income?: number;
  credit_score?: number;
}

export class TenantModel {
  static async create(tenantData: CreateTenantDTO): Promise<Tenant> {
    const {
      user_id, property_id, emergency_contact_name, emergency_contact_phone,
      employment_status, employer_name, monthly_income, credit_score
    } = tenantData;

    const query = `
      INSERT INTO tenants (
        user_id, property_id, emergency_contact_name, emergency_contact_phone,
        employment_status, employer_name, monthly_income, credit_score,
        background_check_status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')
      RETURNING *
    `;

    const values = [
      user_id, property_id, emergency_contact_name, emergency_contact_phone,
      employment_status, employer_name, monthly_income, credit_score
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findById(id: string): Promise<Tenant | null> {
    const query = `
      SELECT t.*, 
             u.email, u.first_name, u.last_name, u.phone,
             p.title as property_title, p.address_line1, p.city, p.state
      FROM tenants t
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN properties p ON t.property_id = p.id
      WHERE t.id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  static async findByUserId(userId: string): Promise<Tenant | null> {
    const query = 'SELECT * FROM tenants WHERE user_id = $1';
    const result = await pool.query(query, [userId]);
    return result.rows[0] || null;
  }

  static async findByPropertyId(propertyId: string): Promise<Tenant[]> {
    const query = `
      SELECT t.*, 
             u.email, u.first_name, u.last_name, u.phone
      FROM tenants t
      LEFT JOIN users u ON t.user_id = u.id
      WHERE t.property_id = $1
      ORDER BY t.created_at DESC
    `;
    const result = await pool.query(query, [propertyId]);
    return result.rows;
  }

  static async getAll(limit = 50, offset = 0): Promise<Tenant[]> {
    const query = `
      SELECT t.*, 
             u.email, u.first_name, u.last_name, u.phone,
             p.title as property_title, p.address_line1
      FROM tenants t
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN properties p ON t.property_id = p.id
      ORDER BY t.created_at DESC
      LIMIT $1 OFFSET $2
    `;
    const result = await pool.query(query, [limit, offset]);
    return result.rows;
  }

  static async update(id: string, updates: Partial<Tenant>): Promise<Tenant> {
    const allowedFields = [
      'property_id', 'emergency_contact_name', 'emergency_contact_phone',
      'employment_status', 'employer_name', 'monthly_income', 'credit_score',
      'background_check_status', 'move_in_date', 'move_out_date'
    ];

    const fields = Object.keys(updates).filter(key => allowedFields.includes(key));
    
    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    const setClause = fields.map((field, idx) => `${field} = $${idx + 2}`).join(', ');
    const values = fields.map(field => updates[field as keyof Tenant]);

    const query = `
      UPDATE tenants 
      SET ${setClause}, updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;

    const result = await pool.query(query, [id, ...values]);
    return result.rows[0];
  }

  static async delete(id: string): Promise<void> {
    const query = 'DELETE FROM tenants WHERE id = $1';
    await pool.query(query, [id]);
  }

  static async updateBackgroundCheckStatus(
    id: string, 
    status: 'pending' | 'approved' | 'rejected'
  ): Promise<Tenant> {
    const query = `
      UPDATE tenants 
      SET background_check_status = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `;
    const result = await pool.query(query, [status, id]);
    return result.rows[0];
  }

  static async assignToProperty(tenantId: string, propertyId: string): Promise<Tenant> {
    const query = `
      UPDATE tenants 
      SET property_id = $1, move_in_date = CURRENT_DATE, updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `;
    const result = await pool.query(query, [propertyId, tenantId]);
    return result.rows[0];
  }

  static async removeFromProperty(tenantId: string): Promise<Tenant> {
    const query = `
      UPDATE tenants 
      SET property_id = NULL, move_out_date = CURRENT_DATE, updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;
    const result = await pool.query(query, [tenantId]);
    return result.rows[0];
  }

  static async search(searchTerm: string, limit = 20): Promise<Tenant[]> {
    const query = `
      SELECT t.*, 
             u.email, u.first_name, u.last_name, u.phone,
             p.title as property_title
      FROM tenants t
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN properties p ON t.property_id = p.id
      WHERE 
        LOWER(u.first_name) LIKE LOWER($1) OR
        LOWER(u.last_name) LIKE LOWER($1) OR
        LOWER(u.email) LIKE LOWER($1)
      ORDER BY t.created_at DESC
      LIMIT $2
    `;
    const result = await pool.query(query, [`%${searchTerm}%`, limit]);
    return result.rows;
  }
}