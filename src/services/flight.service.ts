import pool from '../config/database.js';
import { connectMongo } from '../config/mongodb.js';
import { ObjectId } from 'mongodb';

export class FlightService {
  static async createTravelPlan(dni: string, planName: string) {
    const userResult = await pool.query(
      `SELECT id FROM users WHERE dni = $1`,
      [dni]
    );

    if ((userResult.rowCount ?? 0) === 0) {
      throw new Error('User not found');
    }

    const userId = userResult.rows[0].id;

    const result = await pool.query(
      `INSERT INTO travel_plans (user_id, name)
       VALUES ($1, $2)
       RETURNING id, name, created_at`,
      [userId, planName]
    );

    return result.rows[0];
  }

  static async getTravelPlansByDni(dni: string) {
    const userResult = await pool.query(
      `SELECT id, name, email FROM users WHERE dni = $1`,
      [dni]
    );

    if ((userResult.rowCount ?? 0) === 0) {
      throw new Error('User not found');
    }

    const user = userResult.rows[0];

    const plansResult = await pool.query(
      `SELECT id, name, created_at FROM travel_plans
       WHERE user_id = $1 ORDER BY created_at DESC`,
      [user.id]
    );

    if (plansResult.rows.length === 0) {
      return { user, plans: [] };
    }

    const db = await connectMongo();

    const plans = await Promise.all(
      plansResult.rows.map(async (plan) => {
        const flightsResult = await pool.query(
          `SELECT mongodb_id FROM saved_flights WHERE travel_plan_id = $1`,
          [plan.id]
        );

        if (flightsResult.rows.length === 0) {
          return { ...plan, flights: [] };
        }

        const mongoIds = flightsResult.rows.map(r => new ObjectId(r.mongodb_id));
        const flights = await db.collection('flights')
          .find({ _id: { $in: mongoIds } })
          .toArray();

        return { ...plan, flights };
      })
    );

    return { user, plans };
  }

  static async getTravelPlanById(travelPlanId: string) {
    const planResult = await pool.query(
      `SELECT id, name, created_at FROM travel_plans WHERE id = $1`,
      [travelPlanId]
    );

    if ((planResult.rowCount ?? 0) === 0) {
      throw new Error('Travel plan not found');
    }

    const plan = planResult.rows[0];

    const flightsResult = await pool.query(
      `SELECT mongodb_id FROM saved_flights WHERE travel_plan_id = $1`,
      [plan.id]
    );

    if (flightsResult.rows.length === 0) {
      return { ...plan, flights: [] };
    }

    const db = await connectMongo();
    const mongoIds = flightsResult.rows.map(r => new ObjectId(r.mongodb_id));
    const flights = await db.collection('flights')
      .find({ _id: { $in: mongoIds } })
      .toArray();

    return { ...plan, flights };
  }

  static async saveFlightToPlan(travelPlanId: string, flightData: object) {
    const planResult = await pool.query(
      `SELECT id FROM travel_plans WHERE id = $1`,
      [travelPlanId]
    );

    if ((planResult.rowCount ?? 0) === 0) {
      throw new Error('Travel plan not found');
    }

    const db = await connectMongo();
    const mongoResult = await db.collection('flights').insertOne({
      ...flightData,
      travel_plan_id: travelPlanId,
      saved_at: new Date(),
    });

    const mongoId = mongoResult.insertedId.toString();

    await pool.query(
      `INSERT INTO saved_flights (travel_plan_id, mongodb_id) VALUES ($1, $2)`,
      [travelPlanId, mongoId]
    );

    return { mongoId, travelPlanId };
  }

  static async deleteFlightFromPlan(mongoId: string) {
    await pool.query(
      `DELETE FROM saved_flights WHERE mongodb_id = $1`,
      [mongoId]
    );

    const db = await connectMongo();
    await db.collection('flights').deleteOne({ _id: new ObjectId(mongoId) });

    return { message: 'Flight deleted successfully' };
  }

  static async deleteTravelPlan(travelPlanId: string) {
    const planResult = await pool.query(
      `SELECT id FROM travel_plans WHERE id = $1`,
      [travelPlanId]
    );

    if ((planResult.rowCount ?? 0) === 0) {
      throw new Error('Travel plan not found');
    }

    const flightsResult = await pool.query(
      `SELECT mongodb_id FROM saved_flights WHERE travel_plan_id = $1`,
      [travelPlanId]
    );

    if (flightsResult.rows.length > 0) {
      const db = await connectMongo();
      const mongoIds = flightsResult.rows.map(r => new ObjectId(r.mongodb_id));
      await db.collection('flights').deleteMany({ _id: { $in: mongoIds } });
    }

    await pool.query(
      `DELETE FROM travel_plans WHERE id = $1`,
      [travelPlanId]
    );

    return { message: 'Travel plan deleted successfully' };
  }

  static async updateTravelPlan(travelPlanId: string, name: string) {
    const result = await pool.query(
      `UPDATE travel_plans SET name = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, name, created_at, updated_at`,
      [name, travelPlanId]
    );

    if ((result.rowCount ?? 0) === 0) {
      throw new Error('Travel plan not found');
    }

    return result.rows[0];
  }
}