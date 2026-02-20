import type { Request, Response } from 'express';
import { FlightService } from '../services/flight.service.js';

export class FlightController {

  static async save(req: Request, res: Response): Promise<void> {
    try {
      const { dni, flightData } = req.body;

      if (!dni || !flightData) {
        res.status(400).json({ message: 'dni and flightData are required' });
        return;
      }

      const result = await FlightService.saveFlightForUser(dni, flightData);
      res.status(201).json({ message: 'Flight saved', ...result });

    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : 'Error saving flight' });
    }
  }

  static async getByDni(req: Request, res: Response): Promise<void> {
    try {
      const { dni } = req.params;

      if (!dni || typeof dni !== 'string') {
        res.status(400).json({ message: 'Invalid DNI' });
        return;
      }

      const result = await FlightService.getFlightsByDni(dni);
      res.status(200).json(result);

    } catch (error) {
      res.status(404).json({ message: error instanceof Error ? error.message : 'Error fetching flights' });
    }
  }

  static async delete(req: Request, res: Response): Promise<void> {
    try {
      const { dni, mongoId } = req.params;

      if (!dni || typeof dni !== 'string' || !mongoId || typeof mongoId !== 'string') {
        res.status(400).json({ message: 'Invalid DNI or ID' });
        return;
      }

      const result = await FlightService.deleteFlightForUser(dni, mongoId);
      res.status(200).json(result);

    } catch (error) {
      res.status(404).json({ message: error instanceof Error ? error.message : 'Error deleting flight' });
    }
  }
}