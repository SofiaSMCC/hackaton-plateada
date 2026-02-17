console.log("TypeScript uwu");
export interface IUser {
  id: string;
  nombre: string;
  correo: string;
  dni: string;
  contraseña: string;
  viajes: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IViaje {
  id: string;
  nombre: string;
  usuarios: string[]; 
  transportes: string[];
  actividades: string[];
  dineroId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IDinero {
  id: string;
  gastos: number[]; 
  total: number;
  viajeId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IActividad {
  id: string;
  nombre: string;
  costo: number;
  direccion: string;
  hora: string;
  viajes: string[];
  webscrapeUrl?: string;
}

export interface ITransporte {
  id: string;
  tipo: string;
  costo: number;
  viajes: string[];
  webscrapeUrl?: string;
}