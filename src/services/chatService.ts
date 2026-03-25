/**
 * Chat service - processes user queries and generates responses
 */

import { ItemRecord, ChatResponse } from "../types";
import { DataManager } from "./dataManager";
import { ItemSearchService } from "./itemSearchService";

export class ChatService {
  /**
   * Process user query and generate response
   */
  static processQuery(userQuery: string): ChatResponse {
    const items = DataManager.getItems();

    if (items.length === 0) {
      return {
        response: "I don't have any item data loaded yet. Please upload an Excel file with item information first.",
        matchedItems: [],
        queryType: "not_found",
        confidence: 0,
      };
    }

    // Detect query intent and process accordingly
    const intent = this.detectIntent(userQuery);

    switch (intent.type) {
      case "exact_item":
        return this.handleExactItemQuery(userQuery, items);
      case "compare":
        return this.handleComparisonQuery(userQuery, items);
      case "category":
        return this.handleCategoryQuery(userQuery, items);
      case "vendor":
        return this.handleVendorQuery(userQuery, items);
      case "inventory":
        return this.handleInventoryQuery(userQuery, items);
      case "blocked":
        return this.handleBlockedQuery(userQuery, items);
      case "search":
      default:
        return this.handleSearchQuery(userQuery, items);
    }
  }

  /**
   * Detect user query intent
   */
  private static detectIntent(query: string): { type: string; matches: RegExpMatchArray | null } {
    const queryLower = query.toLowerCase();

    // Exact item query: "show item 1001" or "tell me about item 1001"
    if (/item\s+(\S+)|#\s*(\S+)|item\s+number|item\s+no/i.test(query)) {
      return { type: "exact_item", matches: null };
    }

    // Comparison: "compare 1001 and 1002" or "compare items"
    if (/compare|versus|vs\.|difference between/i.test(query)) {
      return { type: "compare", matches: null };
    }

    // Category: "category" or "items in X"
    if (/category|categor|in category|by category|items in/i.test(query)) {
      return { type: "category", matches: null };
    }

    // Vendor: "vendor" or "from vendor"
    if (/vendor|supplier|from/i.test(query) && /vendor|supplier/i.test(query)) {
      return { type: "vendor", matches: null };
    }

    // Inventory: "inventory", "stock", "quantity", "how many"
    if (/inventory|stock|quantity|how many|low inventory|out of stock/i.test(query)) {
      return { type: "inventory", matches: null };
    }

    // Blocked items
    if (/blocked|blocked items|discontinued|inactive/i.test(query)) {
      return { type: "blocked", matches: null };
    }

    // Default to search
    return { type: "search", matches: null };
  }

  /**
   * Handle exact item number query
   */
  private static handleExactItemQuery(query: string, items: ItemRecord[]): ChatResponse {
    // Extract item number from query
    const itemNoMatch = query.match(/item\s+(\S+)|#\s*(\S+)|item\s+number\s+(\S+)|item\s+no\s+(\S+)/i);
    const itemNo = itemNoMatch ? itemNoMatch[1] || itemNoMatch[2] || itemNoMatch[3] || itemNoMatch[4] : null;

    if (!itemNo) {
      // Try fuzzy search as fallback
      const searchResults = ItemSearchService.fuzzySearch(items, query, 5);
      if (searchResults.length > 0) {
        return this.formatItemDetailsResponse(searchResults, query);
      }
      return this.createNotFoundResponse(query);
    }

    const item = ItemSearchService.exactMatchByItemNo(items, itemNo);

    if (item) {
      return this.formatItemDetailsResponse([item], query, true);
    }

    // Try searching if exact match fails
    const searchResults = ItemSearchService.searchByKeyword(items, itemNo, 5);
    if (searchResults.length > 0) {
      return this.formatItemDetailsResponse(searchResults, query);
    }

    return this.createNotFoundResponse(query);
  }

  /**
   * Handle item search query
   */
  private static handleSearchQuery(query: string, items: ItemRecord[]): ChatResponse {
    const searchKeywords = query
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 2);

    let results = ItemSearchService.searchByKeyword(items, query, 10);

    if (results.length === 0) {
      results = ItemSearchService.fuzzySearch(items, query, 5);
    }

    if (results.length === 0) {
      return this.createNotFoundResponse(query);
    }

    return this.formatSearchResultsResponse(results, query);
  }

  /**
   * Handle category filter query
   */
  private static handleCategoryQuery(query: string, items: ItemRecord[]): ChatResponse {
    const categoryMatch = query.match(/category\s+(?:code\s+)?(\S+)|in\s+(\S+)(?:\s+category)?/i);
    const category = categoryMatch ? categoryMatch[1] || categoryMatch[2] : null;

    if (!category) {
      return {
        response:
          "Which category would you like to search? Available categories: " +
          this.getAvailableCategories(items).join(", "),
        matchedItems: [],
        queryType: "filter",
        confidence: 0.5,
      };
    }

    const results = ItemSearchService.filterByCategory(items, category, 20);

    if (results.length === 0) {
      return this.createNotFoundResponse(query);
    }

    const categoryList = results.map((item) => `${item.itemNo}: ${item.description}`).join("\n");
    return {
      response:
        `Found ${results.length} items in category "${category}":\n\n${categoryList}\n\nWould you like more details about any of these items?`,
      matchedItems: results,
      queryType: "filter",
      confidence: 0.9,
    };
  }

  /**
   * Handle vendor query
   */
  private static handleVendorQuery(query: string, items: ItemRecord[]): ChatResponse {
    const vendorMatch = query.match(/vendor\s+(\S+)|supplier\s+(\S+)|from\s+(\S+)/i);
    const vendor = vendorMatch ? vendorMatch[1] || vendorMatch[2] || vendorMatch[3] : null;

    if (!vendor) {
      return {
        response:
          "Which vendor would you like to search for? Available vendors: " +
          this.getAvailableVendors(items).slice(0, 10).join(", "),
        matchedItems: [],
        queryType: "filter",
        confidence: 0.5,
      };
    }

    const results = ItemSearchService.filterByVendor(items, vendor);

    if (results.length === 0) {
      return this.createNotFoundResponse(query);
    }

    const itemList = results.map((item) => `${item.itemNo}: ${item.description}`).join("\n");
    return {
      response:
        `Found ${results.length} items from vendor "${vendor}":\n\n${itemList}\n\nWould you like more details about any of these items?`,
      matchedItems: results,
      queryType: "filter",
      confidence: 0.9,
    };
  }

  /**
   * Handle inventory-related query
   */
  private static handleInventoryQuery(query: string, items: ItemRecord[]): ChatResponse {
    const isLowInventory = /low inventory|out of stock|quantity.*low|less than/i.test(query);

    let results: ItemRecord[];

    if (isLowInventory) {
      results = ItemSearchService.filterByLowInventory(items, 10);
      if (results.length === 0) {
        return {
          response: "Good news! All items appear to have sufficient inventory levels (more than 10 units).",
          matchedItems: [],
          queryType: "filter",
          confidence: 0.9,
        };
      }
      const itemList = results
        .map((item) => `${item.itemNo}: ${item.description} (${item.inventory || 0} units)`)
        .join("\n");
      return {
        response: `Found ${results.length} items with low inventory (10 or less):\n\n${itemList}`,
        matchedItems: results,
        queryType: "filter",
        confidence: 0.9,
      };
    }

    // General inventory info
    const totalInventory = items.reduce((sum, item) => sum + (item.inventory || 0), 0);
    const itemsWithInventory = items.filter((item) => item.inventory && item.inventory > 0).length;

    return {
      response: `Inventory Summary:\n- Total items in stock: ${itemsWithInventory}\n- Total units: ${totalInventory}\n- Average inventory per item: ${Math.round(totalInventory / items.length)}`,
      matchedItems: [],
      queryType: "general",
      confidence: 0.8,
    };
  }

  /**
   * Handle blocked items query
   */
  private static handleBlockedQuery(query: string, items: ItemRecord[]): ChatResponse {
    const results = ItemSearchService.filterByBlocked(items, true);

    if (results.length === 0) {
      return {
        response: "No blocked items found. All items are available.",
        matchedItems: [],
        queryType: "filter",
        confidence: 0.9,
      };
    }

    const itemList = results.map((item) => `${item.itemNo}: ${item.description}`).join("\n");
    return {
      response: `Found ${results.length} blocked items:\n\n${itemList}`,
      matchedItems: results,
      queryType: "filter",
      confidence: 0.9,
    };
  }

  /**
   * Handle comparison query
   */
  private static handleComparisonQuery(query: string, items: ItemRecord[]): ChatResponse {
    const itemMatches = query.match(/(\d+)[^\d]*(?:and|vs(?:\.|$)|-)\s*(\d+)/i);

    if (!itemMatches) {
      return {
        response: "Please specify two item numbers to compare. Example: 'Compare item 1001 and 1002'",
        matchedItems: [],
        queryType: "comparison",
        confidence: 0,
      };
    }

    const { item1, item2 } = ItemSearchService.compareItems(items, itemMatches[1], itemMatches[2]);

    if (!item1 || !item2) {
      return this.createNotFoundResponse(query);
    }

    const comparison = this.formatComparison(item1, item2);
    return {
      response: `Comparison between Item ${item1.itemNo} and Item ${item2.itemNo}:\n\n${comparison}`,
      matchedItems: [item1, item2],
      queryType: "comparison",
      confidence: 0.95,
    };
  }

  /**
   * Format item details response
   */
  private static formatItemDetailsResponse(
    items: ItemRecord[],
    query: string,
    exactMatch: boolean = false
  ): ChatResponse {
    if (items.length === 0) {
      return this.createNotFoundResponse(query);
    }

    if (items.length === 1) {
      const item = items[0];
      const details = this.formatItemDetails(item);
      return {
        response: `Here are the details for item ${item.itemNo}:\n\n${details}`,
        matchedItems: [item],
        queryType: "exact",
        confidence: 0.95,
      };
    }

    // Multiple items found
    const itemList = items.map((item) => `${item.itemNo}: ${item.description}`).join("\n");
    return {
      response:
        `I found ${items.length} items matching your search:\n\n${itemList}\n\nWhich item would you like more details about?`,
      matchedItems: items,
      queryType: "search",
      confidence: 0.8,
    };
  }

  /**
   * Format search results response
   */
  private static formatSearchResultsResponse(items: ItemRecord[], query: string): ChatResponse {
    const itemList = items
      .map((item) => `• ${item.itemNo}: ${item.description}` + (item.unitPrice ? ` ($${item.unitPrice})` : ""))
      .join("\n");

    return {
      response:
        `I found ${items.length} items matching "${query}":\n\n${itemList}\n\nWould you like more details about any of these items?`,
      matchedItems: items,
      queryType: "search",
      confidence: 0.7,
    };
  }

  /**
   * Format item details
   */
  private static formatItemDetails(item: ItemRecord): string {
    const details: string[] = [];

    if (item.itemNo) details.push(`Item No: ${item.itemNo}`);
    if (item.description) details.push(`Description: ${item.description}`);
    if (item.description2) details.push(`Description 2: ${item.description2}`);
    if (item.baseUnitOfMeasure) details.push(`Unit of Measure: ${item.baseUnitOfMeasure}`);
    if (item.itemCategoryCode) details.push(`Category: ${item.itemCategoryCode}`);
    if (item.unitPrice !== undefined) details.push(`Unit Price: $${item.unitPrice}`);
    if (item.inventory !== undefined) details.push(`Current Inventory: ${item.inventory} units`);
    if (item.blocked !== undefined) details.push(`Status: ${item.blocked ? "Blocked" : "Active"}`);
    if (item.vendorNo) details.push(`Vendor: ${item.vendorNo}`);
    if (item.searchDescription) details.push(`Search Description: ${item.searchDescription}`);
    if (item.productSize) details.push(`Size: ${item.productSize}`);

    return details.join("\n");
  }

  /**
   * Format item comparison
   */
  private static formatComparison(item1: ItemRecord, item2: ItemRecord): string {
    const comparison: string[] = [];

    comparison.push(`Description:        ${item1.description || "N/A"} <-> ${item2.description || "N/A"}`);
    comparison.push(`Unit of Measure:    ${item1.baseUnitOfMeasure || "N/A"} <-> ${item2.baseUnitOfMeasure || "N/A"}`);
    comparison.push(`Unit Price:         $${item1.unitPrice || "N/A"} <-> $${item2.unitPrice || "N/A"}`);
    comparison.push(
      `Inventory:          ${item1.inventory || 0} units <-> ${item2.inventory || 0} units`
    );
    comparison.push(`Category:           ${item1.itemCategoryCode || "N/A"} <-> ${item2.itemCategoryCode || "N/A"}`);
    comparison.push(`Status:             ${item1.blocked ? "Blocked" : "Active"} <-> ${item2.blocked ? "Blocked" : "Active"}`);

    return comparison.join("\n");
  }

  /**
   * Create not found response
   */
  private static createNotFoundResponse(query: string): ChatResponse {
    return {
      response: `I couldn't find any items matching "${query}". Try:\n\n• Search by a different keyword\n• Specify an item number\n• Ask about a category or vendor\n• Request inventory information`,
      matchedItems: [],
      queryType: "not_found",
      confidence: 0,
    };
  }

  /**
   * Get available categories
   */
  private static getAvailableCategories(items: ItemRecord[]): string[] {
    const categories = new Set<string>();
    items.forEach((item) => {
      if (item.itemCategoryCode) {
        categories.add(item.itemCategoryCode);
      }
    });
    return Array.from(categories).sort().slice(0, 10);
  }

  /**
   * Get available vendors
   */
  private static getAvailableVendors(items: ItemRecord[]): string[] {
    const vendors = new Set<string>();
    items.forEach((item) => {
      if (item.vendorNo) {
        vendors.add(item.vendorNo);
      }
    });
    return Array.from(vendors).sort().slice(0, 10);
  }
}
