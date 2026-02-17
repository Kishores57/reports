import { pgTable, text, serial, integer, boolean, timestamp, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Import auth models
export * from "./models/auth";

// Laboratory Tests
export const tests = pgTable("tests", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  price: integer("price").notNull(), // in cents
  sampleType: text("sample_type").notNull(),
  turnaroundTime: text("turnaround_time").notNull(),
  category: text("category").notNull(),
});

// Bookings
export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  patientName: text("patient_name").notNull(),
  age: integer("age").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  testId: integer("test_id").notNull(),
  bookingDate: date("booking_date").notNull(),
  timeSlot: text("time_slot").notNull(),
  address: text("address").notNull(),
  status: text("status", { enum: ["pending", "confirmed", "completed", "cancelled"] }).default("pending").notNull(),
  userId: text("user_id"), // Optional link to registered user
  createdAt: timestamp("created_at").defaultNow(),
});

// Reports
export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id").notNull(),
  reportUrl: text("report_url").notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
  status: text("status", { enum: ["generated", "reviewed"] }).default("generated"),
});

// Relations
export const bookingsRelations = relations(bookings, ({ one }) => ({
  test: one(tests, {
    fields: [bookings.testId],
    references: [tests.id],
  }),
  report: one(reports, {
    fields: [bookings.id],
    references: [reports.bookingId],
  }),
}));

export const reportsRelations = relations(reports, ({ one }) => ({
  booking: one(bookings, {
    fields: [reports.bookingId],
    references: [bookings.id],
  }),
}));

// Schemas
export const insertTestSchema = createInsertSchema(tests).omit({ id: true });
export const insertBookingSchema = createInsertSchema(bookings).omit({ id: true, createdAt: true, status: true });
export const insertReportSchema = createInsertSchema(reports).omit({ id: true, uploadedAt: true });

// Types
export type Test = typeof tests.$inferSelect;
export type InsertTest = z.infer<typeof insertTestSchema>;

export type Booking = typeof bookings.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;

export type Report = typeof reports.$inferSelect;
export type InsertReport = z.infer<typeof insertReportSchema>;

// Request/Response Types
export type CreateBookingRequest = InsertBooking;
export type UpdateBookingStatusRequest = { status: "pending" | "confirmed" | "completed" | "cancelled" };

export type BookingResponse = Booking & { test?: Test, report?: Report };
