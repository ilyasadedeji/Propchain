// server/src/models/Document.model.ts
import { pool } from '../config/database';

export interface Document {
  id: string;
  property_id: string;
  tenant_id?: string;
  document_type: 'lease' | 'inspection' | 'invoice' | 'insurance' | 'tax_document' | 'other';
  title: string;
  file_url: string;
  file_size?: number;
  file_type?: string;
  uploaded_by: string;
  signature_required: boolean;
  signed_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface CreateDocumentDTO {
  property_id: string;
  tenant_id?: string;
  document_type: string;
  title: string;
  file_url: string;
  file_size?: number;
  file_type?: string;
  uploaded_by: string;
  signature_required?: boolean;
}

export class DocumentModel {
  static async create(documentData: CreateDocumentDTO): Promise<Document> {
    const {
      property_id, tenant_id, document_type, title, file_url,
      file_size, file_type, uploaded_by, signature_required
    } = documentData;

    const query = `
      INSERT INTO documents (
        property_id, tenant_id, document_type, title, file_url,
        file_size, file_type, uploaded_by, signature_required
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `;

    const values = [
      property_id, tenant_id, document_type, title, file_url,
      file_size, file_type, uploaded_by, signature_required || false
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findById(id: string): Promise<any | null> {
    const query = `
      SELECT d.*,
             p.title as property_title, p.address_line1,
             u1.first_name as uploader_first_name, u1.last_name as uploader_last_name,
             u2.first_name as tenant_first_name, u2.last_name as tenant_last_name
      FROM documents d
      LEFT JOIN properties p ON d.property_id = p.id
      LEFT JOIN users u1 ON d.uploaded_by = u1.id
      LEFT JOIN tenants t ON d.tenant_id = t.id
      LEFT JOIN users u2 ON t.user_id = u2.id
      WHERE d.id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  static async findByPropertyId(propertyId: string): Promise<Document[]> {
    const query = `
      SELECT d.*,
             u.first_name as uploader_first_name, u.last_name as uploader_last_name
      FROM documents d
      LEFT JOIN users u ON d.uploaded_by = u.id
      WHERE d.property_id = $1
      ORDER BY d.created_at DESC
    `;
    const result = await pool.query(query, [propertyId]);
    return result.rows;
  }

  static async findByTenantId(tenantId: string): Promise<Document[]> {
    const query = `
      SELECT d.*,
             p.title as property_title,
             u.first_name as uploader_first_name, u.last_name as uploader_last_name
      FROM documents d
      LEFT JOIN properties p ON d.property_id = p.id
      LEFT JOIN users u ON d.uploaded_by = u.id
      WHERE d.tenant_id = $1
      ORDER BY d.created_at DESC
    `;
    const result = await pool.query(query, [tenantId]);
    return result.rows;
  }

  static async getAll(filters: any = {}, limit = 50, offset = 0): Promise<Document[]> {
    let query = `
      SELECT d.*,
             p.title as property_title,
             u.first_name as uploader_first_name, u.last_name as uploader_last_name
      FROM documents d
      LEFT JOIN properties p ON d.property_id = p.id
      LEFT JOIN users u ON d.uploaded_by = u.id
      WHERE 1=1
    `;
    
    const values: any[] = [];
    let paramCount = 1;

    if (filters.document_type) {
      query += ` AND d.document_type = $${paramCount}`;
      values.push(filters.document_type);
      paramCount++;
    }

    if (filters.property_id) {
      query += ` AND d.property_id = $${paramCount}`;
      values.push(filters.property_id);
      paramCount++;
    }

    if (filters.signature_required !== undefined) {
      query += ` AND d.signature_required = $${paramCount}`;
      values.push(filters.signature_required);
      paramCount++;
    }

    query += ` ORDER BY d.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async update(id: string, updates: Partial<Document>): Promise<Document> {
    const allowedFields = [
      'title', 'document_type', 'file_url', 'signature_required'
    ];

    const fields = Object.keys(updates).filter(key => allowedFields.includes(key));
    
    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    const setClause = fields.map((field, idx) => `${field} = $${idx + 2}`).join(', ');
    const values = fields.map(field => updates[field as keyof Document]);

    const query = `
      UPDATE documents 
      SET ${setClause}, updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;

    const result = await pool.query(query, [id, ...values]);
    return result.rows[0];
  }

  static async delete(id: string): Promise<void> {
    const query = 'DELETE FROM documents WHERE id = $1';
    await pool.query(query, [id]);
  }

  static async signDocument(id: string): Promise<Document> {
    const query = `
      UPDATE documents 
      SET signed_at = NOW(), updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async getUnsignedDocuments(propertyId?: string): Promise<Document[]> {
    let query = `
      SELECT d.*,
             p.title as property_title,
             u.first_name as tenant_first_name, u.last_name as tenant_last_name
      FROM documents d
      LEFT JOIN properties p ON d.property_id = p.id
      LEFT JOIN tenants t ON d.tenant_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE d.signature_required = true AND d.signed_at IS NULL
    `;
    
    const values: any[] = [];
    if (propertyId) {
      query += ' AND d.property_id = $1';
      values.push(propertyId);
    }

    query += ' ORDER BY d.created_at DESC';

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async getDocumentStatsByLandlord(landlordId: string): Promise<any> {
    const query = `
      SELECT 
        COUNT(*) as total_documents,
        COUNT(CASE WHEN d.document_type = 'lease' THEN 1 END) as lease_documents,
        COUNT(CASE WHEN d.document_type = 'invoice' THEN 1 END) as invoice_documents,
        COUNT(CASE WHEN d.signature_required = true AND d.signed_at IS NULL THEN 1 END) as unsigned_documents,
        COUNT(CASE WHEN d.signature_required = true AND d.signed_at IS NOT NULL THEN 1 END) as signed_documents
      FROM documents d
      JOIN properties p ON d.property_id = p.id
      WHERE p.owner_id = $1
    `;
    const result = await pool.query(query, [landlordId]);
    return result.rows[0];
  }

  static async search(searchTerm: string, limit = 20): Promise<Document[]> {
    const query = `
      SELECT d.*,
             p.title as property_title
      FROM documents d
      LEFT JOIN properties p ON d.property_id = p.id
      WHERE 
        LOWER(d.title) LIKE LOWER($1) OR
        LOWER(d.document_type) LIKE LOWER($1)
      ORDER BY d.created_at DESC
      LIMIT $2
    `;
    const result = await pool.query(query, [`%${searchTerm}%`, limit]);
    return result.rows;
  }
}