
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors({
  origin: "http://localhost:5173",
}));

app.use(express.json());

// Test route
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to SAGALE AI Backend!",
    status: "Server is running successfully",
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`SAGALE AI server running on port ${PORT}`);
});
