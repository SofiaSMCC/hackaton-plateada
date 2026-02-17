import pool from '../config/database.js';
import bcrypt from 'bcryptjs';

export class UserService {

  static async getAll() {
    const result = await pool.query(
      `SELECT id, nombre, correo, dni, created_at, updated_at
       FROM users
       ORDER BY created_at DESC`
    );
    return result.rows;
  }

  static async getById(id: string) {
    const result = await pool.query(
      `SELECT id, nombre, correo, dni, created_at, updated_at
       FROM users
       WHERE id = $1`,
      [id]
    );

    if ((result.rowCount ?? 0) === 0) {
      throw new Error('Usuario no encontrado');
    }

    return result.rows[0];
  }

  static async update(id: string, datos: {
    nombre?: string;
    correo?: string;
    dni?: string;
    contraseña?: string;
  }) {
    await this.getById(id);

    if (datos.correo) {
      const correoExiste = await pool.query(
        `SELECT id FROM users WHERE correo = $1 AND id != $2`,
        [datos.correo, id]
      );
      if ((correoExiste.rowCount ?? 0) > 0) {
        throw new Error('El correo ya está en uso');
      }
    }

    if (datos.dni) {
      const dniExiste = await pool.query(
        `SELECT id FROM users WHERE dni = $1 AND id != $2`,
        [datos.dni, id]
      );
      if ((dniExiste.rowCount ?? 0) > 0) {
        throw new Error('El DNI ya está en uso');
      }
    }

    const campos: string[] = [];
    const valores: unknown[] = [];
    let contador = 1;

    if (datos.nombre) {
      campos.push(`nombre = $${contador++}`);
      valores.push(datos.nombre);
    }
    if (datos.correo) {
      campos.push(`correo = $${contador++}`);
      valores.push(datos.correo);
    }
    if (datos.dni) {
      campos.push(`dni = $${contador++}`);
      valores.push(datos.dni);
    }
    if (datos.contraseña) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(datos.contraseña, salt);
      campos.push(`contrasena = $${contador++}`);
      valores.push(hashedPassword);
    }

    if (campos.length === 0) {
      throw new Error('No hay campos para actualizar');
    }

    valores.push(id);

    const result = await pool.query(
      `UPDATE users
       SET ${campos.join(', ')}
       WHERE id = $${contador}
       RETURNING id, nombre, correo, dni, created_at, updated_at`,
      valores
    );

    return result.rows[0];
  }

  static async delete(id: string) {
    await this.getById(id);

    await pool.query(
      `DELETE FROM users WHERE id = $1`,
      [id]
    );

    return { message: 'Usuario eliminado correctamente' };
  }
}