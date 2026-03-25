/**
 * Main server file
 */

import express, { Express, Request, Response } from "express";
import cors from "cors";
import * as path from "path";
import { DataManager } from "./services/dataManager";
import chatRoutes from "./routes/chatRoutes";
import uploadRoutes from "./routes/uploadRoutes";
import infoRoutes from "./routes/infoRoutes";

const app: Express = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/api", chatRoutes);
app.use("/api", uploadRoutes);
app.use("/api", infoRoutes);

// Health check root endpoint
app.get("/", (req: Request, res: Response) => {
  res.json({
    message: "BC Item Chatbot Backend",
    version: "1.0.0",
    endpoints: {
      health: "GET /api/health",
      info: "GET /api/info",
      chat: "POST /api/chat",
      upload: "POST /api/upload-items-excel",
      uploadStatus: "GET /api/upload-items-excel",
      clearData: "POST /api/clear-data",
    },
  });
});

// Health check endpoint
app.get("/health", (req: Request, res: Response) => {
  res.status(200).send("OK");
});

// Error handling middleware
app.use((err: any, req: Request, res: Response) => {
  console.error("Error:", err);
  res.status(500).json({
    success: false,
    message: "Internal server error",
    error: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

// Load sample data on startup if it exists
const sampleDataPath = path.join(__dirname, "../../data/items.json");
try {
  DataManager.loadItemsFromJson(sampleDataPath);
  console.log(`Loaded sample data from ${sampleDataPath}`);
} catch (error) {
  console.log("No sample data found, waiting for Excel upload...");
}

// Start server
app.listen(PORT, () => {
  console.log(`✓ BC Item Chatbot Backend running on port ${PORT}`);
  console.log(`✓ Health check: http://localhost:${PORT}/api/health`);
  console.log(`✓ API docs: http://localhost:${PORT}/`);
});

export default app;
