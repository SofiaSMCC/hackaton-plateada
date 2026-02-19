import pool from '../config/database.js';
import bcrypt from 'bcryptjs';
import { generateToken } from '../utils/jwt.js';

export class AuthService {

  static async register(datos: {
    name: string;
    email: string;
    dni: string;
    password: string;
  }) {
    const correoExiste = await pool.query(
      `SELECT id FROM users WHERE email = $1`,
      [datos.email]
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
    const hashedPassword = await bcrypt.hash(datos.password, salt);

    const result = await pool.query(
      `INSERT INTO users (name, email, dni, password)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, email, dni, created_at`,
      [datos.name, datos.email, datos.dni, hashedPassword]
    );

    const user = result.rows[0];
    const token = generateToken({ userId: user.id, correo: user.email ?? '' });

    return { user, token };
  }

  static async login(email: string, contraseña: string) {
    const result = await pool.query(
      `SELECT id, name, email, dni, password, created_at
       FROM users WHERE email = $1`,
      [email]
    );

    if ((result.rowCount ?? 0) === 0) {
      throw new Error('Credenciales inválidas');
    }

    const user = result.rows[0];

    if (!user.password) {
      throw new Error('Este usuario solo puede iniciar sesión con DNI');
    }

    const passwordValida = await bcrypt.compare(contraseña, user.password);
    if (!passwordValida) {
      throw new Error('Credenciales inválidas');
    }

    const token = generateToken({ userId: user.id, correo: user.email ?? '' });
    const { password, ...userSinPassword } = user;

    return { user: userSinPassword, token };
  }

  static async getProfile(userId: string) {
    const result = await pool.query(
      `SELECT id, name, email, dni, created_at
       FROM users WHERE id = $1`,
      [userId]
    );

    if ((result.rowCount ?? 0) === 0) {
      throw new Error('Usuario no encontrado');
    }

    return result.rows[0];
  }

  static async loginByDni(dni: string) {
    // Search in db
    const existing = await pool.query(
      `SELECT id, name, email, dni, created_at FROM users WHERE dni = $1`,
      [dni]
    );

    if ((existing.rowCount ?? 0) > 0) {
      // If it exists, it is not neccessary to call api
      const user = existing.rows[0];
      const token = generateToken({ userId: user.id, correo: user.correo });
      return { user, token };
    }

    // call api
    const response = await fetch('https://api.json.pe/api/dni', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.JSON_PE_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ dni }),
    });

    if (!response.ok) {
      throw new Error('DNI no encontrado.');
    }

    const reniec = await response.json();

    if (!reniec.success) {
      throw new Error('DNI no válido');
    }

    const { nombre_completo } = reniec.data;

    // first time
    const result = await pool.query(
      `INSERT INTO users (name, dni)
      VALUES ($1, $2)
      RETURNING id, name, dni, created_at`,
      [nombre_completo, dni]
    );
    const newUser = result.rows[0];
    const token = generateToken({ userId: newUser.id, correo: '' });

    return { user: newUser, token, primerIngreso: true };
  }
}