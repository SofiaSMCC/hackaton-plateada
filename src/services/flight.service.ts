import pool from '../config/database.js';
import { connectMongo } from '../config/mongodb.js';
import { ObjectId } from 'mongodb';

export class FlightService {

  static async saveFlightForUser(dni: string, flightData: object) {
    const userResult = await pool.query(
      `SELECT id FROM users WHERE dni = $1`,
      [dni]
    );

    if ((userResult.rowCount ?? 0) === 0) {
      throw new Error('User not found');
    }

    const userId = userResult.rows[0].id;

    const db = await connectMongo();
    const mongoResult = await db.collection('flights').insertOne({
      ...flightData,
      dni,
      saved_at: new Date(),
    });

    const mongoId = mongoResult.insertedId.toString();

    await pool.query(
      `INSERT INTO saved_flights (user_id, mongodb_id) VALUES ($1, $2)`,
      [userId, mongoId]
    );

    return { mongoId, userId };
  }

  static async getFlightsByDni(dni: string) {
    const userResult = await pool.query(
      `SELECT id, name, email FROM users WHERE dni = $1`,
      [dni]
    );

    if ((userResult.rowCount ?? 0) === 0) {
      throw new Error('User not found');
    }

    const user = userResult.rows[0];

    const flightsResult = await pool.query(
      `SELECT mongodb_id, created_at FROM saved_flights WHERE user_id = $1 ORDER BY created_at DESC`,
      [user.id]
    );

    if (flightsResult.rows.length === 0) {
      return { user, flights: [] };
    }

    const db = await connectMongo();
    const mongoIds = flightsResult.rows.map(r => new ObjectId(r.mongodb_id));

    const flights = await db.collection('flights')
      .find({ _id: { $in: mongoIds } })
      .toArray();

    return { user, flights };
  }

  static async deleteFlightForUser(dni: string, mongoId: string) {
    const userResult = await pool.query(
      `SELECT id FROM users WHERE dni = $1`,
      [dni]
    );

    if ((userResult.rowCount ?? 0) === 0) {
      throw new Error('User not found');
    }

    const userId = userResult.rows[0].id;

    await pool.query(
      `DELETE FROM saved_flights WHERE user_id = $1 AND mongodb_id = $2`,
      [userId, mongoId]
    );

    const db = await connectMongo();
    await db.collection('flights').deleteOne({ _id: new ObjectId(mongoId) });

    return { message: 'Flight deleted successfully' };
  }
}