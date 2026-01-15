// server/src/models/Lease.model.ts
import { pool } from '../config/database';

export interface Lease {
  id: string;
  property_id: string;
  tenant_id: string;
  start_date: Date;
  end_date: Date;
  monthly_rent: number;
  security_deposit: number;
  status: 'draft' | 'active' | 'expired' | 'terminated';
  lease_terms?: string;
  document_url?: string;
  signed_at?: Date;
  auto_renew: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CreateLeaseDTO {
  property_id: string;
  tenant_id: string;
  start_date: Date;
  end_date: Date;
  monthly_rent: number;
  security_deposit: number;
  lease_terms?: string;
  auto_renew?: boolean;
}

export class LeaseModel {
  static async create(leaseData: CreateLeaseDTO): Promise<Lease> {
    const {
      property_id, tenant_id, start_date, end_date, monthly_rent,
      security_deposit, lease_terms, auto_renew
    } = leaseData;

    const query = `
      INSERT INTO leases (
        property_id, tenant_id, start_date, end_date, monthly_rent,
        security_deposit, lease_terms, auto_renew, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'draft')
      RETURNING *
    `;

    const values = [
      property_id, tenant_id, start_date, end_date, monthly_rent,
      security_deposit, lease_terms, auto_renew || false
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findById(id: string): Promise<any | null> {
    const query = `
      SELECT l.*,
             p.title as property_title, p.address_line1, p.city, p.state,
             t.user_id as tenant_user_id,
             u.first_name as tenant_first_name, u.last_name as tenant_last_name,
             u.email as tenant_email, u.phone as tenant_phone
      FROM leases l
      LEFT JOIN properties p ON l.property_id = p.id
      LEFT JOIN tenants t ON l.tenant_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE l.id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  static async findByPropertyId(propertyId: string): Promise<Lease[]> {
    const query = `
      SELECT l.*,
             t.user_id as tenant_user_id,
             u.first_name as tenant_first_name, u.last_name as tenant_last_name,
             u.email as tenant_email
      FROM leases l
      LEFT JOIN tenants t ON l.tenant_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE l.property_id = $1
      ORDER BY l.start_date DESC
    `;
    const result = await pool.query(query, [propertyId]);
    return result.rows;
  }

  static async findByTenantId(tenantId: string): Promise<Lease[]> {
    const query = `
      SELECT l.*,
             p.title as property_title, p.address_line1, p.city, p.state
      FROM leases l
      LEFT JOIN properties p ON l.property_id = p.id
      WHERE l.tenant_id = $1
      ORDER BY l.start_date DESC
    `;
    const result = await pool.query(query, [tenantId]);
    return result.rows;
  }

  static async getAll(filters: any = {}, limit = 50, offset = 0): Promise<Lease[]> {
    let query = `
      SELECT l.*,
             p.title as property_title, p.address_line1,
             u.first_name as tenant_first_name, u.last_name as tenant_last_name
      FROM leases l
      LEFT JOIN properties p ON l.property_id = p.id
      LEFT JOIN tenants t ON l.tenant_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE 1=1
    `;
    
    const values: any[] = [];
    let paramCount = 1;

    if (filters.status) {
      query += ` AND l.status = $${paramCount}`;
      values.push(filters.status);
      paramCount++;
    }

    if (filters.property_id) {
      query += ` AND l.property_id = $${paramCount}`;
      values.push(filters.property_id);
      paramCount++;
    }

    query += ` ORDER BY l.start_date DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async update(id: string, updates: Partial<Lease>): Promise<Lease> {
    const allowedFields = [
      'start_date', 'end_date', 'monthly_rent', 'security_deposit',
      'lease_terms', 'document_url', 'auto_renew', 'status'
    ];

    const fields = Object.keys(updates).filter(key => allowedFields.includes(key));
    
    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    const setClause = fields.map((field, idx) => `${field} = $${idx + 2}`).join(', ');
    const values = fields.map(field => updates[field as keyof Lease]);

    const query = `
      UPDATE leases 
      SET ${setClause}, updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;

    const result = await pool.query(query, [id, ...values]);
    return result.rows[0];
  }

  static async delete(id: string): Promise<void> {
    const query = 'DELETE FROM leases WHERE id = $1';
    await pool.query(query, [id]);
  }

  static async updateStatus(id: string, status: string): Promise<Lease> {
    const query = `
      UPDATE leases 
      SET status = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `;
    const result = await pool.query(query, [status, id]);
    return result.rows[0];
  }

  static async signLease(id: string): Promise<Lease> {
    const query = `
      UPDATE leases 
      SET status = 'active', signed_at = NOW(), updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async getExpiringLeases(daysUntilExpiry: number = 30): Promise<Lease[]> {
    const query = `
      SELECT l.*,
             p.title as property_title, p.address_line1,
             u.first_name as tenant_first_name, u.last_name as tenant_last_name,
             u.email as tenant_email
      FROM leases l
      LEFT JOIN properties p ON l.property_id = p.id
      LEFT JOIN tenants t ON l.tenant_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE l.status = 'active'
        AND l.end_date <= CURRENT_DATE + INTERVAL '${daysUntilExpiry} days'
        AND l.end_date >= CURRENT_DATE
      ORDER BY l.end_date ASC
    `;
    const result = await pool.query(query);
    return result.rows;
  }

  static async getActiveLeases(): Promise<Lease[]> {
    const query = `
      SELECT l.*,
             p.title as property_title,
             u.first_name as tenant_first_name, u.last_name as tenant_last_name
      FROM leases l
      LEFT JOIN properties p ON l.property_id = p.id
      LEFT JOIN tenants t ON l.tenant_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE l.status = 'active'
      ORDER BY l.end_date ASC
    `;
    const result = await pool.query(query);
    return result.rows;
  }

  static async terminateLease(id: string): Promise<Lease> {
    const query = `
      UPDATE leases 
      SET status = 'terminated', updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async getLeaseStatsByLandlord(landlordId: string): Promise<any> {
    const query = `
      SELECT 
        COUNT(*) as total_leases,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_leases,
        COUNT(CASE WHEN status = 'draft' THEN 1 END) as draft_leases,
        COUNT(CASE WHEN status = 'expired' THEN 1 END) as expired_leases,
        COALESCE(SUM(CASE WHEN status = 'active' THEN monthly_rent ELSE 0 END), 0) as total_monthly_income
      FROM leases l
      JOIN properties p ON l.property_id = p.id
      WHERE p.owner_id = $1
    `;
    const result = await pool.query(query, [landlordId]);
    return result.rows[0];
  }
}