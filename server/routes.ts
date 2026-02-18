import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
// import { setupAuth, registerAuthRoutes } from "./replit_integrations/auth"; // Import auth setup
import { z } from "zod";
import { setupAuth } from "./auth";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Setup Auth
  setupAuth(app);

  // === SEED DATA ===
  const existingTests = await storage.getTests();
  if (existingTests.length === 0) {
    await storage.createTest({
      name: "Complete Blood Count (CBC)",
      description: "Measures overall health and detects a variety of disorders, such as anemia, infection and leukemia.",
      price: 50000, // ₹500.00
      sampleType: "Blood",
      turnaroundTime: "24 hours",
      category: "Hematology",
    });
    await storage.createTest({
      name: "Lipid Profile",
      description: "Measures cholesterol levels to assess heart health.",
      price: 100000, // ₹1000.00
      sampleType: "Blood",
      turnaroundTime: "24 hours",
      category: "Cardiology",
    });
    await storage.createTest({
      name: "Thyroid Function Test",
      description: "Checks how well your thyroid is working.",
      price: 80000, // ₹800.00
      sampleType: "Blood",
      turnaroundTime: "24-48 hours",
      category: "Endocrinology",
    });
    await storage.createTest({
      name: "Liver Function Test",
      description: "Checks liver health and detects liver damage.",
      price: 70000, // ₹700.00
      sampleType: "Blood",
      turnaroundTime: "24 hours",
      category: "Hepatology",
    });
    await storage.createTest({
      name: "Kidney Function Test",
      description: "Checks how well your kidneys are working.",
      price: 70000, // ₹700.00
      sampleType: "Blood",
      turnaroundTime: "24 hours",
      category: "Nephrology",
    });
    console.log("Seeded tests database");
  }

  // === API ROUTES ===

  // Tests
  app.get(api.tests.list.path, async (req, res) => {
    const tests = await storage.getTests();
    res.json(tests);
  });

  app.get(api.tests.get.path, async (req, res) => {
    const test = await storage.getTest(Number(req.params.id));
    if (!test) {
      return res.status(404).json({ message: "Test not found" });
    }
    res.json(test);
  });

  // Bookings
  app.post(api.bookings.create.path, async (req, res) => {
    try {
      const input = api.bookings.create.input.parse(req.body);
      const booking = await storage.createBooking(input);
      res.status(201).json(booking);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.get(api.bookings.list.path, async (req, res) => {
    // In a real app, protect this route with authentication (Admin only)
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const bookings = await storage.getBookings();
    res.json(bookings);
  });

  app.get(api.bookings.get.path, async (req, res) => {
    const booking = await storage.getBooking(Number(req.params.id));
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    // Simple check: if not logged in, maybe only allow by special token or just public for now (simplified)
    // Ideally: if (req.user.id !== booking.userId && !req.user.isAdmin) return 403;
    res.json(booking);
  });

  app.patch(api.bookings.updateStatus.path, async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const { status } = req.body;
    const booking = await storage.updateBookingStatus(Number(req.params.id), status);
    res.json(booking);
  });

  // Reports
  app.post(api.reports.upload.path, async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    try {
      const input = api.reports.upload.input.parse(req.body);
      const report = await storage.createReport(input);
      res.status(201).json(report);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.get(api.reports.get.path, async (req, res) => {
    const report = await storage.getReport(Number(req.params.id));
    if (!report) {
      return res.status(404).json({ message: "Report not found" });
    }
    res.json(report);
  });

  return httpServer;
}
