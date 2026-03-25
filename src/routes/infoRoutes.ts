/**
 * Health and info routes
 */

import { Router, Request, Response } from "express";
import { DataManager } from "../services/dataManager";
import { HealthResponse } from "../types";

const router = Router();

/**
 * GET /api/health
 * Health check endpoint
 */
router.get("/health", (req: Request, res: Response) => {
  try {
    const itemsLoaded = DataManager.getItemCount();
    const status = itemsLoaded > 0 ? "healthy" : "no_data";

    const response: HealthResponse = {
      status,
      itemsLoaded,
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    console.error("Health check error:", error);
    res.status(500).json({
      status: "error",
      message: "Health check failed",
    });
  }
});

/**
 * GET /api/info
 * Get server and data information
 */
router.get("/info", (req: Request, res: Response) => {
  try {
    const stats = DataManager.getStatistics();

    res.json({
      version: "1.0.0",
      service: "BC Item Chatbot Backend",
      data: stats,
      lastLoadTime: DataManager.getLastLoadTime(),
    });
  } catch (error) {
    console.error("Error getting info:", error);
    res.status(500).json({
      message: "Error getting server info",
    });
  }
});

/**
 * POST /api/clear-data
 * Clear all loaded data (useful for testing)
 */
router.post("/clear-data", (req: Request, res: Response) => {
  try {
    DataManager.clearData();
    res.json({
      success: true,
      message: "All data cleared",
    });
  } catch (error) {
    console.error("Error clearing data:", error);
    res.status(500).json({
      success: false,
      message: "Error clearing data",
    });
  }
});

export default router;
