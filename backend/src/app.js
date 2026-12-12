import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import ticketRoutes from "./routes/ticketRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

const app = express();

app.use(cors({
  origin: process.env.CORS_ORIGIN || "http://localhost:5173"
}));
app.use(
  express.json({
    limit: "3mb",
    verify: (req, res, buf) => {
      req.rawBody = buf;
    }
  })
);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Event Ticket Booking API is running"
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/admin", adminRoutes);
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

// Central error handler
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || err.status || 500;

  if (statusCode >= 500) {
    console.error(err);
  }

  const message =
    statusCode === 500
      ? "Internal server error"
      : err.type === "entity.parse.failed"
        ? "Invalid JSON payload"
        : err.message;

  res.status(statusCode).json({
    success: false,
    message
  });
});

export default app;