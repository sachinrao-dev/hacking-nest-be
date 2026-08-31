import { AppDataSource } from "../config/data-source.js";
import { Contact } from "../entities/Contact.js";

const contactRepo = () => AppDataSource.getRepository(Contact);

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const resolvers = {
  Query: {
    contacts: async () => {
      return contactRepo().find({ order: { createdAt: "DESC" } });
    },
    contact: async (_: unknown, { id }: { id: string }) => {
      return contactRepo().findOneBy({ id: parseInt(id, 10) });
    },
    health: () => ({
      status: "ok",
      timestamp: new Date().toISOString(),
    }),
  },

  Mutation: {
    createContact: async (_: unknown, { input }: { input: { name: string; email?: string; phone?: string; course?: string; message?: string } }) => {
      const { name, email, phone, course, message } = input;

      if (!name) {
        return { success: false, message: "Name is required.", contact: null };
      }

      if (email && !emailRegex.test(email)) {
        return { success: false, message: "Invalid email address.", contact: null };
      }

      const contact = contactRepo().create({ name, email: email || undefined, phone, course, message });
      const saved = await contactRepo().save(contact);

      console.log(`[Contact] Saved: ${name} (${email || "no email"})`);
      return { success: true, message: "Message received.", contact: saved };
    },
  },
};