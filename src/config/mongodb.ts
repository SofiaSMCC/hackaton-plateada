import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
dotenv.config();

const client = new MongoClient(process.env.MONGODB_URI!);

let connected = false;

export const connectMongo = async () => {
  if (!connected) {
    await client.connect();
    connected = true;
    console.log('MongoDB conectado');
  }
  return client.db(process.env.MONGODB_DB_NAME ?? 'hackaton');
};

export default client;