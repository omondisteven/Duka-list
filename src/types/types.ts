export interface Bookmark {
  id: string;
  name: string;
  url: string;
  imageUrl?: string;
  price?: string;
  dateAdded: number;
  domain: string;
}

export interface DetectionResult {
  isProductPage: boolean;
  productName?: string;
  productImage?: string;
  productPrice?: string;
}