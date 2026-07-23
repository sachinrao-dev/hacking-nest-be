import "dotenv/config";
import { DataSource } from "typeorm";
import { Contact } from "../entities/Contact.js";

export const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  synchronize: true,
  logging: true,
  entities: [Contact],
});
