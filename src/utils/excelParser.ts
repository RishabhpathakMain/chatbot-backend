/**
 * Excel parsing utility
 */

import * as XLSX from "xlsx";
import { ItemRecord } from "../types";

export class ExcelParser {
  /**
   * Parse Excel file and extract items
   */
  static parseExcelFile(filePath: string): ItemRecord[] {
    try {
      const workbook = XLSX.readFile(filePath);
      const sheetName = workbook.SheetNames[0];

      if (!sheetName) {
        throw new Error("No sheets found in Excel file");
      }

      const worksheet = workbook.Sheets[sheetName];
      const rawData = XLSX.utils.sheet_to_json(worksheet);

      // Normalize and validate data
      return this.normalizeItems(rawData);
    } catch (error) {
      console.error("Error parsing Excel file:", error);
      throw new Error(`Failed to parse Excel file: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  /**
   * Normalize item records from raw Excel data
   */
  private static normalizeItems(rawData: any[]): ItemRecord[] {
    return rawData
      .map((row) => {
        const normalized: ItemRecord = {
          itemNo: this.getString(row, ["Item No.", "Item No", "ItemNo", "itemNo", "item_no"]),
          description: this.getString(row, ["Description", "description"]),
          description2: this.getString(row, ["Description 2", "Description2", "description2"]),
          baseUnitOfMeasure: this.getString(row, [
            "Base Unit of Measure",
            "Base Unit",
            "UnitOfMeasure",
            "unitOfMeasure",
          ]),
          itemCategoryCode: this.getString(row, [
            "Item Category Code",
            "Category Code",
            "ItemCategoryCode",
            "itemCategoryCode",
          ]),
          inventory: this.getNumber(row, ["Inventory", "inventory", "Stock", "stock", "Qty", "qty"]),
          blocked: this.getBoolean(row, ["Blocked", "blocked"]),
          unitPrice: this.getNumber(row, ["Unit Price", "UnitPrice", "unitPrice", "Price", "price"]),
          vendorNo: this.getString(row, ["Vendor No.", "Vendor No", "VendorNo", "vendorNo", "vendor_no"]),
          genProdPostingGroup: this.getString(row, [
            "Gen. Prod. Posting Group",
            "Gen Prod Posting Group",
            "GenProdPostingGroup",
            "genProdPostingGroup",
          ]),
          vatProdPostingGroup: this.getString(row, [
            "VAT Prod. Posting Group",
            "VAT Prod Posting Group",
            "VATProdPostingGroup",
            "vatProdPostingGroup",
          ]),
          searchDescription: this.getString(row, ["Search Description", "SearchDescription", "searchDescription"]),
          productSize: this.getString(row, ["Product Size", "Size", "productSize"]),
        };

        // Add any extra fields as raw strings
        Object.keys(row).forEach((key) => {
          const normalizedKey = this.normalizeKey(key);
          if (!(normalizedKey in normalized)) {
            normalized[normalizedKey] = row[key];
          }
        });

        return normalized;
      })
      .filter((item) => item.itemNo); // Only include items with Item No.
  }

  /**
   * Extract string value from row with fallback column names
   */
  private static getString(row: any, columnNames: string[]): string {
    for (const col of columnNames) {
      const value = row[col];
      if (value !== null && value !== undefined && value !== "") {
        return String(value).trim();
      }
    }
    return "";
  }

  /**
   * Extract number value from row with fallback column names
   */
  private static getNumber(row: any, columnNames: string[]): number | undefined {
    for (const col of columnNames) {
      const value = row[col];
      if (value !== null && value !== undefined && value !== "") {
        const num = Number(value);
        if (!isNaN(num)) {
          return num;
        }
      }
    }
    return undefined;
  }

  /**
   * Extract boolean value from row with fallback column names
   */
  private static getBoolean(row: any, columnNames: string[]): boolean | undefined {
    for (const col of columnNames) {
      const value = row[col];
      if (value !== null && value !== undefined && value !== "") {
        if (typeof value === "boolean") return value;
        if (typeof value === "string") {
          return value.toLowerCase() === "yes" || value.toLowerCase() === "true" || value === "1";
        }
        if (typeof value === "number") return value !== 0;
      }
    }
    return undefined;
  }

  /**
   * Normalize a column name to camelCase
   */
  private static normalizeKey(key: string): string {
    return key
      .replace(/[^a-zA-Z0-9]/g, " ")
      .split(" ")
      .map((word, index) => {
        if (index === 0) return word.toLowerCase();
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      })
      .join("");
  }
}
