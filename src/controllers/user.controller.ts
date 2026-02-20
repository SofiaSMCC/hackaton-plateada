import type { Request, Response } from 'express';
import { UserService } from '../services/user.service.js';

interface ParamsWithId {
  id: string;
}

export class UserController {

  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const users = await UserService.getAll();
      res.status(200).json({ users });
    } catch (error) {
      res.status(500).json({ message: 'Error fetching users' });
    }
  }

  static async getById(req: Request<ParamsWithId>, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      if (!id) {
        res.status(400).json({ message: 'ID is required' });
        return;
      }

      const user = await UserService.getById(id);
      res.status(200).json({ user });

    } catch (error) {
      res.status(404).json({
        message: error instanceof Error ? error.message : 'Error fetching user'
      });
    }
  }

  static async update(req: Request<ParamsWithId>, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      if (!id) {
        res.status(400).json({ message: 'ID is required' });
        return;
      }

      const user = await UserService.update(id, req.body);
      res.status(200).json({ message: 'User updated successfully', user });

    } catch (error) {
      res.status(400).json({
        message: error instanceof Error ? error.message : 'Error updating user'
      });
    }
  }

  static async delete(req: Request<ParamsWithId>, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      if (!id) {
        res.status(400).json({ message: 'ID is required' });
        return;
      }

      const result = await UserService.delete(id);
      res.status(200).json(result);

    } catch (error) {
      res.status(404).json({
        message: error instanceof Error ? error.message : 'Error deleting user'
      });
    }
  }

  static async getFullProfile(req: Request, res: Response): Promise<void> {
    try {
      const { dni } = req.params;

      if (!dni || typeof dni !== 'string') {
        res.status(400).json({ message: 'Invalid DNI' });
        return;
      }

      const result = await UserService.getFullProfile(dni);
      res.status(200).json(result);

    } catch (error) {
      res.status(404).json({
        message: error instanceof Error ? error.message : 'Error fetching full profile'
      });
    }
  }
}
