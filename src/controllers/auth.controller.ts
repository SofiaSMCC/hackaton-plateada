import type { Request, Response } from 'express';
import { AuthService } from '../services/auth.service.js';
import type { AuthRequest } from '../middlewares/auth.middleware.js';

export class AuthController {

  static async register(req: Request, res: Response): Promise<void> {
    try {
      const { name, email, dni, password } = req.body;

      if (!name || !email || !dni || !password) {
        res.status(400).json({ message: 'Todos los campos son requeridos' });
        return;
      }

      const resultado = await AuthService.register({ name, email, dni, password });
      res.status(201).json({ message: 'Usuario registrado exitosamente', ...resultado });

    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : 'Error al registrar' });
    }
  }

  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({ message: 'Correo y contraseña son requeridos' });
        return;
      }

      const resultado = await AuthService.login(email, password);
      res.status(200).json({ message: 'Login exitoso', ...resultado });

    } catch (error) {
      res.status(401).json({ message: error instanceof Error ? error.message : 'Error al iniciar sesión' });
    }
  }

  static async logout(req: Request, res: Response): Promise<void> {
    res.status(200).json({ message: 'Logout exitoso' });
  }

  static async getProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ message: 'No autenticado' });
        return;
      }

      const user = await AuthService.getProfile(req.user.userId);
      res.status(200).json({ user });

    } catch (error) {
      res.status(404).json({ message: error instanceof Error ? error.message : 'Error al obtener perfil' });
    }
  }

  static async loginByDni(req: Request, res: Response): Promise<void> {
    try {
      const { dni } = req.body;

      if (!dni || String(dni).length !== 8) {
        res.status(400).json({ message: 'El DNI debe tener 8 dígitos' });
        return;
      }

      const resultado = await AuthService.loginByDni(dni);
      res.status(200).json({ message: 'Login exitoso', ...resultado });

    } catch (error) {
      res.status(401).json({
        message: error instanceof Error ? error.message : 'Error al iniciar sesión'
      });
    }
}
}