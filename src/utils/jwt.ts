import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'uwu';
const JWT_EXPIRES_IN = '7d';

export interface TokenPayload {
  userId: string;
  correo: string;
}

export const generateToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

export const verifyToken = (token: string): TokenPayload | null => {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch (error) {
    return null;
  }
};