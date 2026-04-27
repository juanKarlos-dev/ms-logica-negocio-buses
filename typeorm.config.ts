import 'reflect-metadata';
import 'dotenv/config';
import 'tsconfig-paths/register';
import { DataSource } from 'typeorm';

const AppDataSource = new DataSource({
  type: 'mysql',

  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  username: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,

  entities: ['src/**/*.entity.ts'],
  migrations: ['src/migrations/*.ts'],

  synchronize: false,
  logging: true,
});

export default AppDataSource;