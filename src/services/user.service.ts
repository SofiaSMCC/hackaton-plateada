import pool from '../config/database.js';
import bcrypt from 'bcryptjs';
import type { IUser } from '../types/index.js';
import { connectMongo } from '../config/mongodb.js';
import { ObjectId } from 'mongodb';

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

  static async getFullProfile(dni: string) {
    // 1. User info
    const userResult = await pool.query(
      `SELECT id, name, email, dni, created_at, updated_at FROM users WHERE dni = $1`,
      [dni]
    );

    if ((userResult.rowCount ?? 0) === 0) {
      throw new Error('User not found');
    }

    const user = userResult.rows[0];

    // 2. Travel plans
    const plansResult = await pool.query(
      `SELECT id, name, created_at, updated_at FROM travel_plans
      WHERE user_id = $1 ORDER BY created_at DESC`,
      [user.id]
    );

    if (plansResult.rows.length === 0) {
      return { user, plans: [], totalPlans: 0, totalFlights: 0 };
    }

    // 3. Flights per plan from MongoDB
    const db = await connectMongo();

    const plans = await Promise.all(
      plansResult.rows.map(async (plan) => {
        const flightsResult = await pool.query(
          `SELECT mongodb_id, created_at FROM saved_flights WHERE travel_plan_id = $1`,
          [plan.id]
        );

        if (flightsResult.rows.length === 0) {
          return { ...plan, flights: [], totalFlights: 0 };
        }

        const mongoIds = flightsResult.rows.map(r => new ObjectId(r.mongodb_id));
        const flights = await db.collection('flights')
          .find({ _id: { $in: mongoIds } })
          .toArray();

        return { ...plan, flights, totalFlights: flights.length };
      })
    );

    const totalFlights = plans.reduce((acc, p) => acc + p.totalFlights, 0);

    return {
      user,
      totalPlans: plans.length,
      totalFlights,
      plans,
    };
  }
}