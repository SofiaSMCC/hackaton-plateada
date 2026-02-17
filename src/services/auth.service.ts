import pool from '../config/database.js';
import bcrypt from 'bcryptjs';
import { generateToken } from '../utils/jwt.js';

export class AuthService {

  static async register(datos: {
    nombre: string;
    correo: string;
    dni: string;
    contraseña: string;
  }) {
    const correoExiste = await pool.query(
      `SELECT id FROM users WHERE correo = $1`,
      [datos.correo]
    );
    if ((correoExiste.rowCount ?? 0) > 0) {
      throw new Error('El correo ya está registrado');
    }

    const dniExiste = await pool.query(
      `SELECT id FROM users WHERE dni = $1`,
      [datos.dni]
    );
    if ((dniExiste.rowCount ?? 0) > 0) {
      throw new Error('El DNI ya está registrado');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(datos.contraseña, salt);

    const result = await pool.query(
      `INSERT INTO users (nombre, correo, dni, contrasena)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nombre, correo, dni, created_at`,
      [datos.nombre, datos.correo, datos.dni, hashedPassword]
    );

    const user = result.rows[0];
    const token = generateToken({ userId: user.id, correo: user.correo });

    return { user, token };
  }

  static async login(correo: string, contraseña: string) {
    const result = await pool.query(
      `SELECT id, nombre, correo, dni, contrasena, created_at
       FROM users
       WHERE correo = $1`,
      [correo]
    );

    if ((result.rowCount ?? 0) === 0) {
      throw new Error('Credenciales inválidas');
    }

    const user = result.rows[0];

    const passwordValida = await bcrypt.compare(contraseña, user.contrasena);
    if (!passwordValida) {
      throw new Error('Credenciales inválidas');
    }

    const token = generateToken({ userId: user.id, correo: user.correo });

    const { contrasena, ...userSinPassword } = user;

    return { user: userSinPassword, token };
  }

  static async getProfile(userId: string) {
    const result = await pool.query(
      `SELECT id, nombre, correo, dni, created_at
       FROM users
       WHERE id = $1`,
      [userId]
    );

    if ((result.rowCount ?? 0) === 0) {
      throw new Error('Usuario no encontrado');
    }

    return result.rows[0];
  }
}