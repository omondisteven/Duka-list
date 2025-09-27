import { Bookmark } from '../types/types';

const STORAGE_KEY = 'ecommerce-bookmarks';

export const StorageService = {
  async getBookmarks(): Promise<Bookmark[]> {
    const result = await chrome.storage.local.get([STORAGE_KEY]);
    return result[STORAGE_KEY] || [];
  },

  async saveBookmark(bookmark: Omit<Bookmark, 'id' | 'dateAdded'>): Promise<void> {
    const bookmarks = await this.getBookmarks();
    const newBookmark: Bookmark = {
      ...bookmark,
      id: Date.now().toString(),
      dateAdded: Date.now()
    };
    
    bookmarks.unshift(newBookmark);
    await chrome.storage.local.set({ [STORAGE_KEY]: bookmarks });
  },

  async deleteBookmark(id: string): Promise<void> {
    const bookmarks = await this.getBookmarks();
    const filtered = bookmarks.filter(b => b.id !== id);
    await chrome.storage.local.set({ [STORAGE_KEY]: filtered });
  },

  async deleteMultipleBookmarks(ids: string[]): Promise<void> {
    const bookmarks = await this.getBookmarks();
    const filtered = bookmarks.filter(b => !ids.includes(b.id));
    await chrome.storage.local.set({ [STORAGE_KEY]: filtered });
  }
};