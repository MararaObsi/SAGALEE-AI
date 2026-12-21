
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import audioRoutes from "./routes/audioRoutes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;
const allowedOrigins = (process.env.FRONTEND_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Middleware
app.use(cors({ origin: allowedOrigins }));

app.use(express.json());
app.use("/api/audio", audioRoutes);

// Test route
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to SAGALE AI Backend!",
    status: "Server is running successfully",
    aiProvider: process.env.COLAB_ML_URL ? "colab" : "openai",
  });
});

app.use((error, _req, res, _next) => {
  console.error("Request failed:", error?.status || "unknown status");
  res.status(error?.status || 400).json({ success: false, message: "The request could not be processed." });
});

// Start server
app.listen(PORT, () => {
  console.log(`SAGALE AI server running on port ${PORT}`);
});
