// server/src/models/Payment.model.ts
import { pool } from '../config/database';

export interface Payment {
  id: string;
  lease_id: string;
  tenant_id: string;
  amount: number;
  payment_type: 'rent' | 'security_deposit' | 'late_fee' | 'maintenance' | 'utility';
  payment_method?: 'credit_card' | 'bank_transfer' | 'check' | 'cash';
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  stripe_payment_id?: string;
  due_date: Date;
  paid_at?: Date;
  notes?: string;
  created_at: Date;
  updated_at: Date;
}

export interface CreatePaymentDTO {
  lease_id: string;
  tenant_id: string;
  amount: number;
  payment_type: string;
  payment_method?: string;
  due_date: Date;
  notes?: string;
}

export class PaymentModel {
  static async create(paymentData: CreatePaymentDTO): Promise<Payment> {
    const {
      lease_id, tenant_id, amount, payment_type, payment_method, due_date, notes
    } = paymentData;

    const query = `
      INSERT INTO payments (
        lease_id, tenant_id, amount, payment_type, payment_method, due_date, notes, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
      RETURNING *
    `;

    const values = [lease_id, tenant_id, amount, payment_type, payment_method, due_date, notes];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findById(id: string): Promise<any | null> {
    const query = `
      SELECT p.*,
             l.monthly_rent as lease_monthly_rent,
             pr.title as property_title, pr.address_line1,
             u.first_name as tenant_first_name, u.last_name as tenant_last_name,
             u.email as tenant_email
      FROM payments p
      LEFT JOIN leases l ON p.lease_id = l.id
      LEFT JOIN properties pr ON l.property_id = pr.id
      LEFT JOIN tenants t ON p.tenant_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE p.id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  static async findByLeaseId(leaseId: string): Promise<Payment[]> {
    const query = `
      SELECT p.*,
             u.first_name as tenant_first_name, u.last_name as tenant_last_name
      FROM payments p
      LEFT JOIN tenants t ON p.tenant_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE p.lease_id = $1
      ORDER BY p.due_date DESC
    `;
    const result = await pool.query(query, [leaseId]);
    return result.rows;
  }

  static async findByTenantId(tenantId: string): Promise<Payment[]> {
    const query = `
      SELECT p.*,
             pr.title as property_title
      FROM payments p
      LEFT JOIN leases l ON p.lease_id = l.id
      LEFT JOIN properties pr ON l.property_id = pr.id
      WHERE p.tenant_id = $1
      ORDER BY p.due_date DESC
    `;
    const result = await pool.query(query, [tenantId]);
    return result.rows;
  }

  static async getAll(filters: any = {}, limit = 50, offset = 0): Promise<Payment[]> {
    let query = `
      SELECT p.*,
             pr.title as property_title,
             u.first_name as tenant_first_name, u.last_name as tenant_last_name
      FROM payments p
      LEFT JOIN leases l ON p.lease_id = l.id
      LEFT JOIN properties pr ON l.property_id = pr.id
      LEFT JOIN tenants t ON p.tenant_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE 1=1
    `;
    
    const values: any[] = [];
    let paramCount = 1;

    if (filters.status) {
      query += ` AND p.status = $${paramCount}`;
      values.push(filters.status);
      paramCount++;
    }

    if (filters.payment_type) {
      query += ` AND p.payment_type = $${paramCount}`;
      values.push(filters.payment_type);
      paramCount++;
    }

    if (filters.lease_id) {
      query += ` AND p.lease_id = $${paramCount}`;
      values.push(filters.lease_id);
      paramCount++;
    }

    query += ` ORDER BY p.due_date DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async update(id: string, updates: Partial<Payment>): Promise<Payment> {
    const allowedFields = [
      'amount', 'payment_type', 'payment_method', 'status', 
      'stripe_payment_id', 'due_date', 'paid_at', 'notes'
    ];

    const fields = Object.keys(updates).filter(key => allowedFields.includes(key));
    
    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    const setClause = fields.map((field, idx) => `${field} = $${idx + 2}`).join(', ');
    const values = fields.map(field => updates[field as keyof Payment]);

    const query = `
      UPDATE payments 
      SET ${setClause}, updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;

    const result = await pool.query(query, [id, ...values]);
    return result.rows[0];
  }

  static async delete(id: string): Promise<void> {
    const query = 'DELETE FROM payments WHERE id = $1';
    await pool.query(query, [id]);
  }

  static async markAsPaid(id: string, stripePaymentId?: string): Promise<Payment> {
    const query = `
      UPDATE payments 
      SET status = 'completed', paid_at = NOW(), stripe_payment_id = $2, updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;
    const result = await pool.query(query, [id, stripePaymentId]);
    return result.rows[0];
  }

  static async markAsFailed(id: string): Promise<Payment> {
    const query = `
      UPDATE payments 
      SET status = 'failed', updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async getOverduePayments(): Promise<Payment[]> {
    const query = `
      SELECT p.*,
             pr.title as property_title,
             u.first_name as tenant_first_name, u.last_name as tenant_last_name,
             u.email as tenant_email
      FROM payments p
      LEFT JOIN leases l ON p.lease_id = l.id
      LEFT JOIN properties pr ON l.property_id = pr.id
      LEFT JOIN tenants t ON p.tenant_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE p.status = 'pending'
        AND p.due_date < CURRENT_DATE
      ORDER BY p.due_date ASC
    `;
    const result = await pool.query(query);
    return result.rows;
  }

  static async getUpcomingPayments(days: number = 7): Promise<Payment[]> {
    const query = `
      SELECT p.*,
             pr.title as property_title,
             u.first_name as tenant_first_name, u.last_name as tenant_last_name,
             u.email as tenant_email
      FROM payments p
      LEFT JOIN leases l ON p.lease_id = l.id
      LEFT JOIN properties pr ON l.property_id = pr.id
      LEFT JOIN tenants t ON p.tenant_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE p.status = 'pending'
        AND p.due_date >= CURRENT_DATE
        AND p.due_date <= CURRENT_DATE + INTERVAL '${days} days'
      ORDER BY p.due_date ASC
    `;
    const result = await pool.query(query);
    return result.rows;
  }

  static async getPaymentStatsByLandlord(landlordId: string): Promise<any> {
    const query = `
      SELECT 
        COUNT(*) as total_payments,
        COUNT(CASE WHEN p.status = 'completed' THEN 1 END) as completed_payments,
        COUNT(CASE WHEN p.status = 'pending' THEN 1 END) as pending_payments,
        COUNT(CASE WHEN p.status = 'failed' THEN 1 END) as failed_payments,
        COALESCE(SUM(CASE WHEN p.status = 'completed' THEN p.amount ELSE 0 END), 0) as total_collected,
        COALESCE(SUM(CASE WHEN p.status = 'pending' THEN p.amount ELSE 0 END), 0) as total_pending,
        COALESCE(SUM(CASE WHEN p.status = 'pending' AND p.due_date < CURRENT_DATE THEN p.amount ELSE 0 END), 0) as total_overdue
      FROM payments p
      JOIN leases l ON p.lease_id = l.id
      JOIN properties pr ON l.property_id = pr.id
      WHERE pr.owner_id = $1
    `;
    const result = await pool.query(query, [landlordId]);
    return result.rows[0];
  }

  static async createRecurringPayments(leaseId: string): Promise<Payment[]> {
    // Get lease details
    const leaseQuery = 'SELECT * FROM leases WHERE id = $1';
    const leaseResult = await pool.query(leaseQuery, [leaseId]);
    const lease = leaseResult.rows[0];

    if (!lease) {
      throw new Error('Lease not found');
    }

    const startDate = new Date(lease.start_date);
    const endDate = new Date(lease.end_date);
    const monthlyRent = lease.monthly_rent;
    const tenantId = lease.tenant_id;

    const payments: Payment[] = [];
    let currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      const paymentData: CreatePaymentDTO = {
        lease_id: leaseId,
        tenant_id: tenantId,
        amount: monthlyRent,
        payment_type: 'rent',
        due_date: new Date(currentDate),
        notes: 'Monthly rent payment',
      };

      const payment = await this.create(paymentData);
      payments.push(payment);

      // Move to next month
      currentDate.setMonth(currentDate.getMonth() + 1);
    }

    return payments;
  }
}