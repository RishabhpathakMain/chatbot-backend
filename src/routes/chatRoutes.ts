/**
 * Chat routes
 */

import { Router, Request, Response } from "express";
import { ChatService } from "../services/chatService";
import { ChatRequest, ChatResponse } from "../types";

const router = Router();

/**
 * POST /api/chat
 * Process a user chat query
 */
router.post("/chat", (req: Request, res: Response) => {
  try {
    const { query } = req.body as ChatRequest;

    if (!query || typeof query !== "string") {
      return res.status(400).json({
        success: false,
        message: "Query is required and must be a string",
      });
    }

    const response: ChatResponse = ChatService.processQuery(query);
    res.json(response);
  } catch (error) {
    console.error("Chat error:", error);
    res.status(500).json({
      success: false,
      message: "Error processing chat request",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

export default router;
