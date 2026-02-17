import { tests, bookings, reports, type Test, type InsertTest, type Booking, type InsertBooking, type Report, type InsertReport } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  getTests(): Promise<Test[]>;
  getTest(id: number): Promise<Test | undefined>;
  createTest(test: InsertTest): Promise<Test>; // Added for seeding
  createBooking(booking: InsertBooking): Promise<Booking>;
  getBookings(): Promise<(Booking & { test: Test })[]>;
  getBooking(id: number): Promise<(Booking & { test: Test, report: Report | null }) | undefined>;
  updateBookingStatus(id: number, status: string): Promise<Booking>;
  createReport(report: InsertReport): Promise<Report>;
  getReport(id: number): Promise<Report | undefined>;
  getReportByBookingId(bookingId: number): Promise<Report | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getTests(): Promise<Test[]> {
    return await db.select().from(tests);
  }

  async getTest(id: number): Promise<Test | undefined> {
    const [test] = await db.select().from(tests).where(eq(tests.id, id));
    return test;
  }

  async createTest(insertTest: InsertTest): Promise<Test> {
    const [test] = await db.insert(tests).values(insertTest).returning();
    return test;
  }

  async createBooking(insertBooking: InsertBooking): Promise<Booking> {
    const [booking] = await db.insert(bookings).values(insertBooking).returning();
    return booking;
  }

  async getBookings(): Promise<(Booking & { test: Test })[]> {
    // Join with tests table to get test details
    const result = await db
      .select({
        booking: bookings,
        test: tests,
      })
      .from(bookings)
      .innerJoin(tests, eq(bookings.testId, tests.id));
    
    return result.map(({ booking, test }) => ({ ...booking, test }));
  }

  async getBooking(id: number): Promise<(Booking & { test: Test, report: Report | null }) | undefined> {
    const result = await db
      .select({
        booking: bookings,
        test: tests,
        report: reports,
      })
      .from(bookings)
      .innerJoin(tests, eq(bookings.testId, tests.id))
      .leftJoin(reports, eq(bookings.id, reports.bookingId))
      .where(eq(bookings.id, id));

    if (result.length === 0) return undefined;

    const { booking, test, report } = result[0];
    return { ...booking, test, report };
  }

  async updateBookingStatus(id: number, status: string): Promise<Booking> {
    const [booking] = await db
      .update(bookings)
      .set({ status: status as any })
      .where(eq(bookings.id, id))
      .returning();
    return booking;
  }

  async createReport(insertReport: InsertReport): Promise<Report> {
    const [report] = await db.insert(reports).values(insertReport).returning();
    return report;
  }

  async getReport(id: number): Promise<Report | undefined> {
    const [report] = await db.select().from(reports).where(eq(reports.id, id));
    return report;
  }

  async getReportByBookingId(bookingId: number): Promise<Report | undefined> {
    const [report] = await db.select().from(reports).where(eq(reports.bookingId, bookingId));
    return report;
  }
}

export const storage = new DatabaseStorage();
