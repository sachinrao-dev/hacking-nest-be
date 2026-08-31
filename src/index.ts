import "reflect-metadata";
import express from "express";
import cors from "cors";
import { LessThan } from "typeorm";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@as-integrations/express4";
import { AppDataSource } from "./config/data-source.js";
import { Contact } from "./entities/Contact.js";
import { typeDefs } from "./graphql/schema.js";
import { resolvers } from "./graphql/resolvers.js";

const app = express();
const PORT = process.env.PORT ?? 3001;

const frontendUrl = process.env.FRONTEND_URL;
const allowedOrigins = frontendUrl
  ? [frontendUrl, "http://localhost:5173", "http://localhost:5174"]
  : ["http://localhost:5173", "http://localhost:5174"];

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);
app.use(express.json());

const server = new ApolloServer({ typeDefs, resolvers });

AppDataSource.initialize()
  .then(async () => {
    console.log("Database connected");

    const contactRepo = AppDataSource.getRepository(Contact);

    async function cleanupOldContacts() {
      const fifteenDaysAgo = new Date();
      fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);

      const result = await contactRepo.delete({
        createdAt: LessThan(fifteenDaysAgo),
      });

      if (result.affected && result.affected > 0) {
        console.log(`[Cleanup] Deleted ${result.affected} contacts older than 15 days`);
      }
    }

    cleanupOldContacts();
    setInterval(cleanupOldContacts, 24 * 60 * 60 * 1000);

    await server.start();

    app.use("/graphql", expressMiddleware(server));

    app.get("/health", (_req, res) => {
      res.json({ status: "ok", timestamp: new Date().toISOString() });
    });

    app.get("/api/health", (_req, res) => {
      res.json({ status: "ok", timestamp: new Date().toISOString() });
    });

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      console.log(`GraphQL endpoint: http://localhost:${PORT}/graphql`);
    });
  })
  .catch((err) => {
    console.error("Database connection failed:", err);
    process.exit(1);
  });