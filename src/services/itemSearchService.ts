/**
 * Item search and matching service
 */

import { ItemRecord } from "../types";

export class ItemSearchService {
  /**
   * Perform exact match search by item number
   */
  static exactMatchByItemNo(items: ItemRecord[], itemNo: string): ItemRecord | null {
    const search = itemNo.toUpperCase().trim();
    return items.find((item) => item.itemNo.toUpperCase() === search) || null;
  }

  /**
   * Search items by keyword (description, item no, search description)
   */
  static searchByKeyword(items: ItemRecord[], keyword: string, limit: number = 10): ItemRecord[] {
    const search = keyword.toLowerCase().trim();
    if (!search) return [];

    const scored = items.map((item) => {
      let score = 0;

      // Exact match on item no
      if (item.itemNo.toUpperCase() === keyword.toUpperCase()) {
        score += 1000;
      }

      // Starts with match
      if (item.itemNo.toUpperCase().startsWith(keyword.toUpperCase())) {
        score += 500;
      }

      // Description matches
      if (item.description && item.description.toLowerCase().includes(search)) {
        if (item.description.toLowerCase().startsWith(search)) {
          score += 400;
        } else {
          score += 200;
        }
      }

      // Search description matches
      if (item.searchDescription && item.searchDescription.toLowerCase().includes(search)) {
        score += 150;
      }

      // Description 2 matches
      if (item.description2 && item.description2.toLowerCase().includes(search)) {
        score += 100;
      }

      // Category matches
      if (item.itemCategoryCode && item.itemCategoryCode.toLowerCase().includes(search)) {
        score += 80;
      }

      return { item, score };
    });

    return scored
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((s) => s.item);
  }

  /**
   * Filter items by category
   */
  static filterByCategory(items: ItemRecord[], category: string, limit: number = 50): ItemRecord[] {
    const search = category.toUpperCase().trim();
    return items
      .filter((item) => item.itemCategoryCode && item.itemCategoryCode.toUpperCase().includes(search))
      .slice(0, limit);
  }

  /**
   * Filter items by status (blocked/active)
   */
  static filterByBlocked(items: ItemRecord[], blocked: boolean = true): ItemRecord[] {
    return items.filter((item) => item.blocked === blocked);
  }

  /**
   * Filter items by vendor
   */
  static filterByVendor(items: ItemRecord[], vendorNo: string): ItemRecord[] {
    const search = vendorNo.toUpperCase().trim();
    return items.filter((item) => item.vendorNo && item.vendorNo.toUpperCase() === search);
  }

  /**
   * Filter items with low inventory
   */
  static filterByLowInventory(items: ItemRecord[], maxInventory: number = 10): ItemRecord[] {
    return items.filter((item) => item.inventory !== undefined && item.inventory <= maxInventory);
  }

  /**
   * Compare two items side by side
   */
  static compareItems(
    items: ItemRecord[],
    itemNo1: string,
    itemNo2: string
  ): { item1: ItemRecord | null; item2: ItemRecord | null } {
    const item1 = this.exactMatchByItemNo(items, itemNo1);
    const item2 = this.exactMatchByItemNo(items, itemNo2);
    return { item1, item2 };
  }

  /**
   * Get items matching multiple keywords
   */
  static searchMultipleKeywords(items: ItemRecord[], keywords: string[], matchAll: boolean = false): ItemRecord[] {
    const processedKeywords = keywords.map((k) => k.toLowerCase().trim()).filter((k) => k);

    if (processedKeywords.length === 0) return [];

    return items.filter((item) => {
      const itemText =
        `${item.itemNo} ${item.description} ${item.description2 || ""} ${item.searchDescription || ""} ${
          item.itemCategoryCode || ""
        }`.toLowerCase();

      if (matchAll) {
        return processedKeywords.every((k) => itemText.includes(k));
      } else {
        return processedKeywords.some((k) => itemText.includes(k));
      }
    });
  }

  /**
   * Fuzzy match for handling typos (simple version)
   */
  static fuzzySearch(items: ItemRecord[], query: string, limit: number = 10): ItemRecord[] {
    const search = query.toLowerCase().trim();

    const scored = items.map((item) => {
      let score = 0;

      // Item no fuzzy match
      score += this.calculateSimilarity(item.itemNo.toLowerCase(), search) * 500;

      // Description fuzzy match
      if (item.description) {
        const words = item.description.toLowerCase().split(/\s+/);
        const maxWordSimilarity = Math.max(
          ...words.map((word) => this.calculateSimilarity(word, search))
        );
        score += maxWordSimilarity * 300;
      }

      return { item, score };
    });

    return scored
      .filter((s) => s.score > 0.3)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((s) => s.item);
  }

  /**
   * Calculate similarity between two strings (0-1)
   * Uses simple Levenshtein-inspired approach
   */
  private static calculateSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;

    if (longer.length === 0) return 1.0;

    const editDistance = this.levenshteinDistance(longer.toLowerCase(), shorter.toLowerCase());
    return (longer.length - editDistance) / longer.length;
  }

  /**
   * Calculate Levenshtein distance between two strings
   */
  private static levenshteinDistance(s1: string, s2: string): number {
    const costs: number[] = [];
    for (let i = 0; i <= s1.length; i++) {
      let lastValue = i;
      for (let j = 0; j <= s2.length; j++) {
        if (i === 0) {
          costs[j] = j;
        } else if (j > 0) {
          let newValue = costs[j - 1];
          if (s1.charAt(i - 1) !== s2.charAt(j - 1)) {
            newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
          }
          costs[j - 1] = lastValue;
          lastValue = newValue;
        }
      }
      if (i > 0) costs[s2.length] = lastValue;
    }
    return costs[s2.length];
  }
}
