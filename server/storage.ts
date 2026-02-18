import { tests, bookings, reports, type Test, type InsertTest, type Booking, type InsertBooking, type Report, type InsertReport, type User, type InsertUser } from "@shared/schema";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  getTests(): Promise<Test[]>;
  getTest(id: number): Promise<Test | undefined>;
  createTest(test: InsertTest): Promise<Test>;
  createBooking(booking: InsertBooking): Promise<Booking>;
  getBookings(): Promise<(Booking & { test: Test })[]>;
  getBooking(id: number): Promise<(Booking & { test: Test; report: Report | null }) | undefined>;
  updateBookingStatus(id: number, status: string): Promise<Booking>;
  createReport(report: InsertReport): Promise<Report>;
  getReport(id: number): Promise<Report | undefined>;
  getReportByBookingId(bookingId: number): Promise<Report | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private tests: Map<number, Test>;
  private bookings: Map<number, Booking>;
  private reports: Map<number, Report>;
  private userIdCounter: number;
  private testIdCounter: number;
  private bookingIdCounter: number;
  private reportIdCounter: number;

  constructor() {
    this.users = new Map();
    this.tests = new Map();
    this.bookings = new Map();
    this.reports = new Map();
    this.userIdCounter = 1;
    this.testIdCounter = 1;
    this.bookingIdCounter = 1;
    this.reportIdCounter = 1;

    // Seed admin user
    this.createUser({
      username: "admin",
      password: "admin", // In a real app, hash this!
      firstName: "Admin",
      lastName: "User",
      email: "admin@medilab.com",
    });
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.userIdCounter++;
    const user: User = {
      ...insertUser,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
      profileImageUrl: insertUser.profileImageUrl || null,
      email: insertUser.email || null,
      firstName: insertUser.firstName || null,
      lastName: insertUser.lastName || null,
    };
    this.users.set(id, user);
    return user;
  }

  async getTests(): Promise<Test[]> {
    return Array.from(this.tests.values());
  }

  async getTest(id: number): Promise<Test | undefined> {
    return this.tests.get(id);
  }

  async createTest(insertTest: InsertTest): Promise<Test> {
    const id = this.testIdCounter++;
    const test: Test = { ...insertTest, id };
    this.tests.set(id, test);
    return test;
  }

  async createBooking(insertBooking: InsertBooking): Promise<Booking> {
    const id = this.bookingIdCounter++;
    const booking: Booking = {
      ...insertBooking,
      id,
      createdAt: new Date(),
      status: "pending",
      userId: insertBooking.userId ?? null
    };
    this.bookings.set(id, booking);
    return booking;
  }

  async getBookings(): Promise<(Booking & { test: Test })[]> {
    const results: (Booking & { test: Test })[] = [];
    for (const booking of Array.from(this.bookings.values())) {
      const test = this.tests.get(booking.testId);
      if (test) {
        results.push({ ...booking, test });
      }
    }
    return results;
  }

  async getBooking(id: number): Promise<(Booking & { test: Test; report: Report | null }) | undefined> {
    const booking = this.bookings.get(id);
    if (!booking) return undefined;
    const test = this.tests.get(booking.testId);
    if (!test) return undefined;
    const report = Array.from(this.reports.values()).find(r => r.bookingId === id) || null;
    return { ...booking, test, report };
  }

  async updateBookingStatus(id: number, status: string): Promise<Booking> {
    const booking = this.bookings.get(id);
    if (!booking) throw new Error("Booking not found");
    const updatedBooking = { ...booking, status: status as any };
    this.bookings.set(id, updatedBooking);
    return updatedBooking;
  }

  async createReport(insertReport: InsertReport): Promise<Report> {
    const id = this.reportIdCounter++;
    const report: Report = {
      ...insertReport,
      id,
      uploadedAt: new Date(),
      status: "generated"
    };
    this.reports.set(id, report);
    return report;
  }

  async getReport(id: number): Promise<Report | undefined> {
    return this.reports.get(id);
  }

  async getReportByBookingId(bookingId: number): Promise<Report | undefined> {
    return Array.from(this.reports.values()).find(r => r.bookingId === bookingId);
  }
}

export const storage = new MemStorage();
