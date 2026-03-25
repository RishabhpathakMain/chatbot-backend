/**
 * File upload routes
 */

import { Router, Request, Response } from "express";
import multer from "multer";
import * as path from "path";
import * as fs from "fs";
import { DataManager } from "../services/dataManager";
import { UploadResponse } from "../types";

const router = Router();

// Configure multer for file uploads
const uploadDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Keep original filename for now
    cb(null, file.originalname);
  },
});

const upload = multer({
  storage: storage,
  fileFilter: function (req, file, cb) {
    // Only allow Excel files
    const allowedExtensions = [".xlsx", ".xls", ".csv"];
    const fileExt = path.extname(file.originalname).toLowerCase();

    if (allowedExtensions.includes(fileExt)) {
      cb(null, true);
    } else {
      cb(new Error("Only Excel (.xlsx, .xls) and CSV (.csv) files are allowed"));
    }
  },
});

/**
 * POST /api/upload-items-excel
 * Upload and parse Excel file with item data
 */
router.post("/upload-items-excel", upload.single("file"), (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
      });
    }

    const filePath = req.file.path;

    try {
      const itemsLoaded = DataManager.loadItemsFromExcel(filePath);
      const columns = DataManager.getColumns();

      // Save to JSON for persistence
      const jsonPath = path.join(__dirname, "../../data/items.json");
      DataManager.saveItemsToJson(jsonPath);

      const response: UploadResponse = {
        success: true,
        message: `Successfully loaded ${itemsLoaded} items from Excel file`,
        itemsLoaded,
        columns,
      };

      res.json(response);
    } finally {
      // Clean up uploaded file
      fs.unlinkSync(filePath);
    }
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({
      success: false,
      message: "Error processing file",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

/**
 * GET /api/upload-items-excel
 * Get upload status and available columns
 */
router.get("/upload-items-excel", (req: Request, res: Response) => {
  try {
    const hasData = DataManager.hasData();
    const columns = hasData ? DataManager.getColumns() : [];
    const itemsLoaded = DataManager.getItemCount();

    res.json({
      success: true,
      hasData,
      itemsLoaded,
      columns,
      lastLoadTime: DataManager.getLastLoadTime(),
    });
  } catch (error) {
    console.error("Error getting upload status:", error);
    res.status(500).json({
      success: false,
      message: "Error getting upload status",
    });
  }
});

export default router;
