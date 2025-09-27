import { DetectionResult } from '../types/types';

export class ProductDetector {
  static detectProductPage(): DetectionResult {
    // Method 1: Check for add to cart buttons with more comprehensive selectors
    const addToCartSelectors = [
      // Common e-commerce selectors
      '[data-testid*="add-to-cart"]',
      '[class*="add-to-cart"]',
      '[id*="add-to-cart"]',
      '.add-to-cart',
      '#add-to-cart',
      'button[value*="add"]',
      'button[aria-label*="cart"]',
      'button[aria-label*="bag"]',
      
      // Text-based detection
      'button:contains("Add to Cart")',
      'button:contains("Add to Bag")',
      'button:contains("Add to Basket")',
      'button:contains("Add to Cart")',
      
      // Carrefour specific (based on your screenshot)
      'button:contains("Add to cart")',
      '[class*="addToCart"]',
      '[data-action*="add-to-cart"]',
      
      // General e-commerce patterns
      'button[type="submit"]',
      'form[action*="cart"] button',
      '.buy-now',
      '.purchase',
      '.shop-now'
    ];

    const hasAddToCart = this.checkAddToCartExistence(addToCartSelectors);

    if (!hasAddToCart) {
      return { isProductPage: false };
    }

    // Extract product information with improved selectors
    const productName = this.extractProductName();
    const productImage = this.extractProductImage();
    const productPrice = this.extractProductPrice();

    return {
      isProductPage: true,
      productName,
      productImage,
      productPrice
    };
  }

  private static checkAddToCartExistence(selectors: string[]): boolean {
    // First, try direct selector matching
    for (const selector of selectors) {
      if (selector.includes('contains(')) {
        // Text-based matching for complex selectors
        const textToFind = selector.match(/contains\("([^"]+)"\)/)?.[1];
        if (textToFind) {
          const buttons = document.querySelectorAll('button');
          for (const button of Array.from(buttons)) {
            const text = button.textContent?.toLowerCase() || '';
            if (text.includes(textToFind.toLowerCase())) {
              return true;
            }
          }
        }
      } else {
        // Standard selector matching
        const elements = document.querySelectorAll(selector);
        if (elements.length > 0) {
          // Check if any element looks like an add to cart button
          for (const element of Array.from(elements)) {
            const text = element.textContent?.toLowerCase() || '';
            if (text.includes('add') && (text.includes('cart') || text.includes('bag') || text.includes('basket'))) {
              return true;
            }
          }
        }
      }
    }

    // Additional checks for e-commerce patterns
    return this.checkEcommercePatterns();
  }

  private static checkEcommercePatterns(): boolean {
    // Check for common e-commerce patterns
    const patterns = [
      // Price element present
      () => document.querySelector('[class*="price"], [class*="Price"]') !== null,
      
      // Product images present
      () => document.querySelector('[class*="product-image"], [class*="productImage"]') !== null,
      
      // Quantity selector
      () => document.querySelector('[class*="quantity"], [class*="qty"]') !== null,
      
      // Product description/specs
      () => document.querySelector('[class*="description"], [class*="specification"]') !== null,
      
      // Buy now/Add to cart text anywhere on page
      () => {
        const pageText = document.body.textContent?.toLowerCase() || '';
        return pageText.includes('add to cart') || 
               pageText.includes('add to bag') || 
               pageText.includes('buy now') ||
               pageText.includes('add to basket');
      },
      
      // URL patterns
      () => {
        const url = window.location.href.toLowerCase();
        return url.includes('/p/') || 
               url.includes('/product/') || 
               url.includes('/item/') ||
               url.includes('/prod/');
      }
    ];

    // If multiple patterns match, it's likely a product page
    let score = 0;
    patterns.forEach(pattern => {
      if (pattern()) score++;
    });

    return score >= 3; // At least 3 patterns match
  }

  private static extractProductName(): string {
    const selectors = [
      // Carrefour specific
      'h1',
      '[class*="product-name"]',
      '[class*="product-title"]',
      '[class*="productName"]',
      
      // Common e-commerce selectors
      'h1[class*="product"]',
      '[data-testid*="product-name"]',
      '.product-title',
      '#product-title',
      '[itemprop="name"]',
      
      // Meta tags
      'meta[property="og:title"]'
    ];

    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) {
        if (selector.startsWith('meta')) {
          return (element as HTMLMetaElement).content || '';
        }
        const text = element.textContent?.trim();
        if (text && text.length > 0) {
          return text;
        }
      }
    }

    return document.title.replace(/[-|]?carrefour|jumia|amazon|ebay/gi, '').trim();
  }

  private static extractProductImage(): string {
    const selectors = [
      // Carrefour specific
      '[class*="product-image"]',
      '[class*="productImage"]',
      
      // Common e-commerce selectors
      '[data-testid*="product-image"]',
      '.product-image',
      '.main-image',
      'img[alt*="product"]',
      'img[src*="product"]',
      '[itemprop="image"]',
      
      // Meta tags
      'meta[property="og:image"]'
    ];

    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) {
        if (selector.startsWith('meta')) {
          return (element as HTMLMetaElement).content || '';
        }
        const src = (element as HTMLImageElement).src;
        if (src) {
          return src;
        }
      }
    }

    // Fallback to first large image
    const images = document.querySelectorAll('img');
    for (const img of Array.from(images)) {
      if (img.naturalWidth > 200 && img.naturalHeight > 200) {
        return img.src;
      }
    }

    return '';
  }

  private static extractProductPrice(): string {
    const priceSelectors = [
      // Carrefour specific
      '[class*="price"]',
      '[class*="Price"]',
      
      // Common e-commerce selectors
      '[data-testid*="price"]',
      '.product-price',
      '[class*="price"]',
      '[itemprop*="price"]',
      '.current-price',
      '.selling-price'
    ];

    for (const selector of priceSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        const priceText = element.textContent?.replace(/[^\d.,]/g, '').trim();
        if (priceText) {
          return priceText;
        }
      }
    }

    // Look for price patterns in the entire page
    const priceRegex = /[Kk][Ee][Ss]\s*(\d+[.,]\d+)|[$£€¥]?\s*(\d+[.,]\d+)/g;
    const pageText = document.body.textContent || '';
    const matches = pageText.match(priceRegex);
    
    if (matches && matches.length > 0) {
      return matches[0].replace(/[^\d.,]/g, '');
    }

    return '';
  }
}