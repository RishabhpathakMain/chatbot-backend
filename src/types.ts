/**
 * Type definitions for the Business Central Item Chatbot
 */

export interface ItemRecord {
  [key: string]: string | number | boolean | null | undefined;
  itemNo: string;
  description: string;
  description2?: string;
  baseUnitOfMeasure?: string;
  itemCategoryCode?: string;
  inventory?: number;
  blocked?: boolean;
  unitPrice?: number;
  vendorNo?: string;
  genProdPostingGroup?: string;
  vatProdPostingGroup?: string;
  searchDescription?: string;
  productSize?: string;
}

export interface ChatMessage {
  role: "user" | "bot";
  content: string;
  timestamp: number;
}

export interface ChatRequest {
  query: string;
  conversationHistory?: ChatMessage[];
}

export interface ChatResponse {
  response: string;
  matchedItems?: ItemRecord[];
  queryType: "exact" | "search" | "filter" | "comparison" | "general" | "not_found";
  confidence: number;
}

export interface UploadResponse {
  success: boolean;
  message: string;
  itemsLoaded: number;
  columns: string[];
}

export interface HealthResponse {
  status: "healthy" | "no_data";
  itemsLoaded: number;
  timestamp: string;
}
