import pool from '../config/database.js';
import bcrypt from 'bcryptjs';
import type { IUser } from '../types/index.js';

export class UserService {
  private static mapUser(row: any): Omit<IUser, 'password'> {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      dni: row.dni,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  static async getAll(): Promise<Omit<IUser, 'password'>[]> {
    const result = await pool.query(
      `SELECT id, name, email, dni, created_at, updated_at
       FROM users ORDER BY created_at DESC`
    );
    return result.rows.map(this.mapUser);
  }

  static async getById(id: string): Promise<Omit<IUser, 'password'>> {
    const result = await pool.query(
      `SELECT id, name, email, dni, created_at, updated_at
       FROM users WHERE id = $1`,
      [id]
    );

    if ((result.rowCount ?? 0) === 0) {
      throw new Error('Usuario no encontrado');
    }

    return this.mapUser(result.rows[0]);
  }

  static async update(
    id: string,
    data: {
      name?: string;
      email?: string;
      dni?: string;
      password?: string;
    }
  ): Promise<Omit<IUser, 'password'>> {

    await this.getById(id);

    if (data.email) {
      const emailExists = await pool.query(
        `SELECT id FROM users WHERE email = $1 AND id != $2`,
        [data.email, id]
      );
      if ((emailExists.rowCount ?? 0) > 0) {
        throw new Error('El correo ya está en uso');
      }
    }

    if (data.dni) {
      const dniExists = await pool.query(
        `SELECT id FROM users WHERE dni = $1 AND id != $2`,
        [data.dni, id]
      );
      if ((dniExists.rowCount ?? 0) > 0) {
        throw new Error('El DNI ya está en uso');
      }
    }

    const fields: string[] = [];
    const values: unknown[] = [];
    let counter = 1;

    if (data.name)  { fields.push(`name = $${counter++}`);  values.push(data.name); }
    if (data.email) { fields.push(`email = $${counter++}`); values.push(data.email); }
    if (data.dni)   { fields.push(`dni = $${counter++}`);   values.push(data.dni); }

    if (data.password) {
      const salt = await bcrypt.genSalt(10);
      const hashed = await bcrypt.hash(data.password, salt);
      fields.push(`password = $${counter++}`);
      values.push(hashed);
    }

    if (fields.length === 0) throw new Error('No hay campos para actualizar');

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const result = await pool.query(
      `UPDATE users SET ${fields.join(', ')}
       WHERE id = $${counter}
       RETURNING id, name, email, dni, created_at, updated_at`,
      values
    );

    return this.mapUser(result.rows[0]);
  }

  static async delete(id: string): Promise<{ message: string }> {
    await this.getById(id);

    await pool.query(`DELETE FROM users WHERE id = $1`, [id]);

    return { message: 'Usuario eliminado correctamente' };
  }
}