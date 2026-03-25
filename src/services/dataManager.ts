/**
 * Data manager - handles in-memory item storage and operations
 */

import { ItemRecord } from "../types";
import { ExcelParser } from "../utils/excelParser";
import * as fs from "fs";
import * as path from "path";

export class DataManager {
  private static items: ItemRecord[] = [];
  private static columns: string[] = [];
  private static lastLoadTime: Date | null = null;

  /**
   * Load items from Excel file
   */
  static loadItemsFromExcel(filePath: string): number {
    try {
      this.items = ExcelParser.parseExcelFile(filePath);
      this.columns = this.extractColumns();
      this.lastLoadTime = new Date();

      console.log(`Loaded ${this.items.length} items from Excel file`);
      return this.items.length;
    } catch (error) {
      console.error("Error loading Excel file:", error);
      throw error;
    }
  }

  /**
   * Load items from JSON file
   */
  static loadItemsFromJson(filePath: string): number {
    try {
      const data = fs.readFileSync(filePath, "utf-8");
      const parsed = JSON.parse(data);
      this.items = Array.isArray(parsed) ? parsed : parsed.items || [];
      this.columns = this.extractColumns();
      this.lastLoadTime = new Date();

      console.log(`Loaded ${this.items.length} items from JSON file`);
      return this.items.length;
    } catch (error) {
      console.error("Error loading JSON file:", error);
      throw error;
    }
  }

  /**
   * Get all loaded items
   */
  static getItems(): ItemRecord[] {
    return this.items;
  }

  /**
   * Get available column names
   */
  static getColumns(): string[] {
    return this.columns;
  }

  /**
   * Check if data is loaded
   */
  static hasData(): boolean {
    return this.items.length > 0;
  }

  /**
   * Get the count of loaded items
   */
  static getItemCount(): number {
    return this.items.length;
  }

  /**
   * Get last load time
   */
  static getLastLoadTime(): Date | null {
    return this.lastLoadTime;
  }

  /**
   * Clear all loaded data
   */
  static clearData(): void {
    this.items = [];
    this.columns = [];
    this.lastLoadTime = null;
  }

  /**
   * Save items to JSON file for persistence
   */
  static saveItemsToJson(filePath: string): void {
    try {
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      fs.writeFileSync(filePath, JSON.stringify(this.items, null, 2));
      console.log(`Saved ${this.items.length} items to ${filePath}`);
    } catch (error) {
      console.error("Error saving JSON file:", error);
      throw error;
    }
  }

  /**
   * Extract unique column names from all items
   */
  private static extractColumns(): string[] {
    const columnSet = new Set<string>();

    this.items.forEach((item) => {
      Object.keys(item).forEach((key) => {
        columnSet.add(key);
      });
    });

    return Array.from(columnSet).sort();
  }

  /**
   * Get item statistics
   */
  static getStatistics(): {
    totalItems: number;
    columns: number;
    blockedItems: number;
    averagePrice: number;
    totalInventory: number;
  } {
    const blockedItems = this.items.filter((item) => item.blocked).length;
    const itemsWithPrice = this.items.filter((item) => item.unitPrice !== undefined);
    const averagePrice = itemsWithPrice.length > 0
      ? itemsWithPrice.reduce((sum, item) => sum + (item.unitPrice || 0), 0) / itemsWithPrice.length
      : 0;
    const totalInventory = this.items.reduce((sum, item) => sum + (item.inventory || 0), 0);

    return {
      totalItems: this.items.length,
      columns: this.columns.length,
      blockedItems,
      averagePrice: Math.round(averagePrice * 100) / 100,
      totalInventory,
    };
  }
}
