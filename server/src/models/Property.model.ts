// server/src/models/Property.model.ts
import { pool } from '../config/database';

export interface Property {
  id: string;
  owner_id: string;
  title: string;
  description?: string;
  property_type: 'apartment' | 'house' | 'commercial' | 'condo' | 'townhouse';
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  zip_code: string;
  country: string;
  latitude?: number;
  longitude?: number;
  bedrooms?: number;
  bathrooms?: number;
  square_feet?: number;
  year_built?: number;
  purchase_price?: number;
  current_value?: number;
  monthly_rent?: number;
  status: 'available' | 'occupied' | 'maintenance' | 'unavailable';
  images?: string[];
  amenities?: string[];
  created_at: Date;
  updated_at: Date;
}

export interface CreatePropertyDTO {
  owner_id: string;
  title: string;
  description?: string;
  property_type: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  zip_code: string;
  country?: string;
  bedrooms?: number;
  bathrooms?: number;
  square_feet?: number;
  year_built?: number;
  purchase_price?: number;
  monthly_rent?: number;
  amenities?: string[];
}

export class PropertyModel {
  static async create(propertyData: CreatePropertyDTO): Promise<Property> {
    const {
      owner_id, title, description, property_type, address_line1, address_line2,
      city, state, zip_code, country, bedrooms, bathrooms, square_feet,
      year_built, purchase_price, monthly_rent, amenities
    } = propertyData;

    const query = `
      INSERT INTO properties (
        owner_id, title, description, property_type, address_line1, address_line2,
        city, state, zip_code, country, bedrooms, bathrooms, square_feet,
        year_built, purchase_price, monthly_rent, amenities
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
      RETURNING *
    `;

    const values = [
      owner_id, title, description, property_type, address_line1, address_line2,
      city, state, zip_code, country || 'USA', bedrooms, bathrooms, square_feet,
      year_built, purchase_price, monthly_rent, JSON.stringify(amenities || [])
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findById(id: string): Promise<Property | null> {
    const query = 'SELECT * FROM properties WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  static async findByOwnerId(ownerId: string, limit = 50, offset = 0): Promise<Property[]> {
    const query = `
      SELECT * FROM properties 
      WHERE owner_id = $1 
      ORDER BY created_at DESC 
      LIMIT $2 OFFSET $3
    `;
    const result = await pool.query(query, [ownerId, limit, offset]);
    return result.rows;
  }

  static async getAll(filters: any = {}, limit = 50, offset = 0): Promise<Property[]> {
    let query = 'SELECT * FROM properties WHERE 1=1';
    const values: any[] = [];
    let paramCount = 1;

    if (filters.property_type) {
      query += ` AND property_type = $${paramCount}`;
      values.push(filters.property_type);
      paramCount++;
    }

    if (filters.status) {
      query += ` AND status = $${paramCount}`;
      values.push(filters.status);
      paramCount++;
    }

    if (filters.city) {
      query += ` AND LOWER(city) = LOWER($${paramCount})`;
      values.push(filters.city);
      paramCount++;
    }

    if (filters.state) {
      query += ` AND LOWER(state) = LOWER($${paramCount})`;
      values.push(filters.state);
      paramCount++;
    }

    if (filters.min_price) {
      query += ` AND monthly_rent >= $${paramCount}`;
      values.push(filters.min_price);
      paramCount++;
    }

    if (filters.max_price) {
      query += ` AND monthly_rent <= $${paramCount}`;
      values.push(filters.max_price);
      paramCount++;
    }

    if (filters.bedrooms) {
      query += ` AND bedrooms >= $${paramCount}`;
      values.push(filters.bedrooms);
      paramCount++;
    }

    if (filters.bathrooms) {
      query += ` AND bathrooms >= $${paramCount}`;
      values.push(filters.bathrooms);
      paramCount++;
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async update(id: string, updates: Partial<Property>): Promise<Property> {
    const allowedFields = [
      'title', 'description', 'property_type', 'address_line1', 'address_line2',
      'city', 'state', 'zip_code', 'bedrooms', 'bathrooms', 'square_feet',
      'year_built', 'purchase_price', 'current_value', 'monthly_rent', 'status',
      'images', 'amenities'
    ];

    const fields = Object.keys(updates).filter(key => allowedFields.includes(key));
    
    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    const setClause = fields.map((field, idx) => `${field} = $${idx + 2}`).join(', ');

    const values = fields.map(field => {
      const value = updates[field as keyof Property];
      if (field === 'images' || field === 'amenities') {
        return JSON.stringify(value);
      }
      return value;
    });

    const query = `
      UPDATE properties 
      SET ${setClause}, updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;

    const result = await pool.query(query, [id, ...values]);
    return result.rows[0];
  }

  static async delete(id: string): Promise<void> {
    const query = 'DELETE FROM properties WHERE id = $1';
    await pool.query(query, [id]);
  }

  static async updateStatus(id: string, status: string): Promise<Property> {
    const query = `
      UPDATE properties 
      SET status = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `;
    const result = await pool.query(query, [status, id]);
    return result.rows[0];
  }

  static async search(searchTerm: string, limit = 20): Promise<Property[]> {
    const query = `
      SELECT * FROM properties 
      WHERE 
        LOWER(title) LIKE LOWER($1) OR
        LOWER(city) LIKE LOWER($1) OR
        LOWER(state) LIKE LOWER($1) OR
        LOWER(address_line1) LIKE LOWER($1)
      ORDER BY created_at DESC
      LIMIT $2
    `;
    const result = await pool.query(query, [`%${searchTerm}%`, limit]);
    return result.rows;
  }

  static async getStatsByOwner(ownerId: string): Promise<any> {
    const query = `
      SELECT 
        COUNT(*) as total_properties,
        COUNT(CASE WHEN status = 'occupied' THEN 1 END) as occupied,
        COUNT(CASE WHEN status = 'available' THEN 1 END) as available,
        COUNT(CASE WHEN status = 'maintenance' THEN 1 END) as maintenance,
        COALESCE(SUM(monthly_rent), 0) as total_potential_rent,
        COALESCE(SUM(CASE WHEN status = 'occupied' THEN monthly_rent ELSE 0 END), 0) as current_rent_income
      FROM properties
      WHERE owner_id = $1
    `;
    const result = await pool.query(query, [ownerId]);
    return result.rows[0];
  }
}