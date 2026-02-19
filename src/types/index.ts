export interface IUser {
  id: string;
  name: string;
  email?: string;
  dni: string;
  password?: string;
  createdAt: Date;
  updatedAt: Date;
}
