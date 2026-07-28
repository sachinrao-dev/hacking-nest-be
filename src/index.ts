import "reflect-metadata";
import express from "express";
import cors from "cors";
import { LessThan } from "typeorm";
import { AppDataSource } from "./config/data-source.js";
import { Contact } from "./entities/Contact.js";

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

interface ContactRequest {
  name: string;
  email: string;
  phone: string;
  course: string;
  message: string;
}

AppDataSource.initialize()
  .then(() => {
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

    app.post("/api/contact", async (req, res) => {
      const { name, email, phone, course, message } = req.body as ContactRequest;

      if (!name || !email) {
        res.status(400).json({ error: "Name and email are required." });
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        res.status(400).json({ error: "Invalid email address." });
        return;
      }

      const contact = contactRepo.create({ name, email, phone, course, message });
      await contactRepo.save(contact);

      console.log(`[Contact] Saved: ${name} (${email})`);
      res.status(200).json({ success: true, message: "Message received." });
    });

    app.get("/api/contacts", async (_req, res) => {
      const contacts = await contactRepo.find({ order: { createdAt: "DESC" } });
      res.json(contacts);
    });

    app.get("/api/health", (_req, res) => {
      res.json({ status: "ok", timestamp: new Date().toISOString() });
    });

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Database connection failed:", err);
    process.exit(1);
  });
