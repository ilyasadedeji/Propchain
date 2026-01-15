// server/src/models/User.model.ts
import { pool } from '../config/database';
import bcrypt from 'bcryptjs';

export interface User {
  id: string;
  email: string;
  password_hash?: string;
  first_name: string;
  last_name: string;
  phone?: string;
  role: 'landlord' | 'tenant' | 'property_manager';
  avatar_url?: string;
  email_verified: boolean;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CreateUserDTO {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone?: string;
  role: 'landlord' | 'tenant' | 'property_manager';
}

export class UserModel {
  static async create(userData: CreateUserDTO): Promise<User> {
    const { email, password, first_name, last_name, phone, role } = userData;
    const password_hash = await bcrypt.hash(password, 12);

    const query = `
      INSERT INTO users (email, password_hash, first_name, last_name, phone, role)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, email, first_name, last_name, phone, role, avatar_url, 
                email_verified, is_active, created_at, updated_at
    `;

    const values = [email, password_hash, first_name, last_name, phone, role];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findByEmail(email: string): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE email = $1';
    const result = await pool.query(query, [email]);
    return result.rows[0] || null;
  }

  static async findById(id: string): Promise<User | null> {
    const query = `
      SELECT id, email, first_name, last_name, phone, role, avatar_url,
             email_verified, is_active, created_at, updated_at
      FROM users WHERE id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  static async updatePassword(userId: string, newPassword: string): Promise<void> {
    const password_hash = await bcrypt.hash(newPassword, 12);
    const query = 'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2';
    await pool.query(query, [password_hash, userId]);
  }

  static async verifyEmail(userId: string): Promise<void> {
    const query = 'UPDATE users SET email_verified = true, updated_at = NOW() WHERE id = $1';
    await pool.query(query, [userId]);
  }

  static async update(userId: string, updates: Partial<User>): Promise<User> {
    const allowedFields = ['first_name', 'last_name', 'phone', 'avatar_url'];
    const fields = Object.keys(updates).filter(key => allowedFields.includes(key));
    
    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    const setClause = fields.map((field, idx) => `${field} = $${idx + 2}`).join(', ');
    const values = fields.map(field => updates[field as keyof User]);

    const query = `
      UPDATE users 
      SET ${setClause}, updated_at = NOW()
      WHERE id = $1
      RETURNING id, email, first_name, last_name, phone, role, avatar_url,
                email_verified, is_active, created_at, updated_at
    `;

    const result = await pool.query(query, [userId, ...values]);
    return result.rows[0];
  }

  static async comparePassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  static async deactivate(userId: string): Promise<void> {
    const query = 'UPDATE users SET is_active = false, updated_at = NOW() WHERE id = $1';
    await pool.query(query, [userId]);
  }

  static async getAllByRole(role: string, limit = 50, offset = 0): Promise<User[]> {
    const query = `
      SELECT id, email, first_name, last_name, phone, role, avatar_url,
             email_verified, is_active, created_at, updated_at
      FROM users 
      WHERE role = $1 AND is_active = true
      ORDER BY created_at DESC
      LIMIT $2 OFFSET $3
    `;
    const result = await pool.query(query, [role, limit, offset]);
    return result.rows;
  }
}