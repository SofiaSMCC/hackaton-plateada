import type { Request, Response } from 'express';
import { UserService } from '../services/user.service.js';

interface ParamsConId {
  id: string;
}

export class UserController {
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const users = await UserService.getAll();
      res.status(200).json({ users });
    } catch (error) {
      res.status(500).json({ message: 'Error al obtener usuarios' });
    }
  }

  static async getById(req: Request<ParamsConId>, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      if (!id) {
        res.status(400).json({ message: 'ID es requerido' });
        return;
      }

      const user = await UserService.getById(id);
      res.status(200).json({ user });
    } catch (error) {
      res.status(404).json({
        message: error instanceof Error ? error.message : 'Error al obtener usuario'
      });
    }
  }

  static async update(req: Request<ParamsConId>, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      if (!id) {
        res.status(400).json({ message: 'ID es requerido' });
        return;
      }

      const user = await UserService.update(id, req.body);
      res.status(200).json({ message: 'Usuario actualizado', user });
    } catch (error) {
      res.status(400).json({
        message: error instanceof Error ? error.message : 'Error al actualizar'
      });
    }
  }

  static async delete(req: Request<ParamsConId>, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      if (!id) {
        res.status(400).json({ message: 'ID es requerido' });
        return;
      }

      const resultado = await UserService.delete(id);
      res.status(200).json(resultado);
    } catch (error) {
      res.status(404).json({
        message: error instanceof Error ? error.message : 'Error al eliminar'
      });
    }
  }
}