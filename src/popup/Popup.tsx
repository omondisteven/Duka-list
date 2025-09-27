import React, { useState, useEffect } from 'react';
import { Bookmark } from '../types/types';
import { StorageService } from '../utils/storage';
import { BookmarkList } from './BookmarkList';

const Popup: React.FC = () => {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [currentTab, setCurrentTab] = useState<chrome.tabs.Tab | null>(null);
  const [selectedBookmarks, setSelectedBookmarks] = useState<string[]>([]);
  const [customName, setCustomName] = useState('');
  const [isProductPage, setIsProductPage] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showDuplicateDialog, setShowDuplicateDialog] = useState(false);
  const [pendingBookmark, setPendingBookmark] = useState<{name: string, url: string, domain: string} | null>(null);
  const [detectionResult, setDetectionResult] = useState<string>('');

  useEffect(() => {
    loadBookmarks();
    getCurrentTab();
  }, []);

  const loadBookmarks = async () => {
    const savedBookmarks = await StorageService.getBookmarks();
    console.log('📚 Loaded bookmarks:', savedBookmarks);
    setBookmarks(savedBookmarks);
  };

  const getCurrentTab = async () => {
    setIsLoading(true);
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      setCurrentTab(tab);
      
      if (tab.url && tab.id) {
        // Try to get detection result from content script
        try {
          const response = await chrome.tabs.sendMessage(tab.id, { action: 'detectProduct' });
          console.log('Duka-list: Content script response', response);
          
          if (response) {
            setIsProductPage(response.isProductPage);
            setDetectionResult(response.isProductPage ? 'Product page detected via content script' : 'Not a product page');
            
            if (response.isProductPage && response.productName) {
              setCustomName(response.productName);
            } else {
              setCustomName(tab.title || 'Product');
            }
          } else {
            // Fallback to URL-based detection
            fallbackDetection(tab);
          }
        } catch (error) {
          console.log('Duka-list: Content script not available, using fallback detection');
          fallbackDetection(tab);
        }
      }
    } catch (error) {
      console.error('Duka-list: Error analyzing page:', error);
      setIsProductPage(false);
      setDetectionResult('Error detecting page type');
      setCustomName(currentTab?.title || 'Product');
    }
    setIsLoading(false);
  };

  const fallbackDetection = (tab: chrome.tabs.Tab) => {
    if (!tab.url) {
      setIsProductPage(false);
      setDetectionResult('No URL available');
      return;
    }

    const url = tab.url.toLowerCase();
    const isEcommerce = 
      url.includes('carrefour') || 
      url.includes('jumia') || 
      url.includes('/p/') || 
      url.includes('/product/') || 
      url.includes('/item/');
    
    setIsProductPage(isEcommerce);
    setDetectionResult(isEcommerce ? 'Product page detected via URL' : 'Not a product page (URL fallback)');
    setCustomName(tab.title?.split('|')[0]?.split('-')[0]?.trim() || 'Product');
  };

  const extractProductNameFromTitle = (title: string | undefined): string => {
    if (!title) return 'Product';
    return title
      .replace(/\s*[-|]?\s*(carrefour|jumia|amazon|ebay|online shopping|buy now|price|kes).*/gi, '')
      .replace(/\s*[-|]?\s*$/, '')
      .trim();
  };

  const isDuplicateProduct = (productName: string): boolean => {
    const cleanInput = productName.toLowerCase().trim();
    return bookmarks.some(bookmark => 
      bookmark.name.toLowerCase().trim() === cleanInput
    );
  };

  const handleAddBookmark = async () => {
    if (!currentTab?.url || !isProductPage) return;

    const finalName = customName.trim() || currentTab.title || 'Unknown Product';
    
    if (isDuplicateProduct(finalName)) {
      setPendingBookmark({
        name: finalName,
        url: currentTab.url,
        domain: new URL(currentTab.url).hostname
      });
      setShowDuplicateDialog(true);
      return;
    }

    await addBookmark(finalName);
  };

  const addBookmark = async (productName: string) => {
    if (!currentTab?.url) return;

    await StorageService.saveBookmark({
      name: productName,
      url: currentTab.url,
      imageUrl: '',
      price: '',
      domain: new URL(currentTab.url).hostname
    });

    if (currentTab.title) {
      const newProductName = extractProductNameFromTitle(currentTab.title);
      setCustomName(newProductName);
    } else {
      setCustomName('Product');
    }
    
    await loadBookmarks();
    alert(`"${productName}" added to Duka-list!`);
    setPendingBookmark(null);
    setShowDuplicateDialog(false);
  };

  const handleDuplicateConfirm = async (shouldProceed: boolean) => {
    if (shouldProceed && pendingBookmark) {
      await addBookmark(pendingBookmark.name);
    } else {
      setPendingBookmark(null);
      setShowDuplicateDialog(false);
      setCustomName(pendingBookmark?.name || '');
    }
  };

  const deleteBookmark = async (id: string) => {
    await StorageService.deleteBookmark(id);
    loadBookmarks();
  };

  const deleteSelected = async () => {
    if (selectedBookmarks.length === 0) return;
    
    await StorageService.deleteMultipleBookmarks(selectedBookmarks);
    setSelectedBookmarks([]);
    loadBookmarks();
    alert(`Deleted ${selectedBookmarks.length} bookmarks`);
  };

  const shareSingleBookmark = async (id: string) => {
    const bookmark = bookmarks.find(b => b.id === id);
    if (bookmark) {
      const shareText = `${bookmark.name}\n${bookmark.url}`;
      await navigator.clipboard.writeText(shareText);
      alert('Bookmark copied to clipboard!');
    }
  };

  const shareMultipleBookmarks = async () => {
    if (selectedBookmarks.length === 0) return;
    
    const bookmarksToShare = bookmarks.filter(b => selectedBookmarks.includes(b.id));
    
    // Helper function to escape HTML - DEFINE THIS FIRST
    const escapeHtml = (text: string) => {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    };

    // Create HTML content for sharing
    const htmlContent = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>My Duka-list - ${bookmarksToShare.length} Products</title>
          <style>
              * {
                  margin: 0;
                  padding: 0;
                  box-sizing: border-box;
              }

              body {
                  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                  line-height: 1.6;
                  color: #333;
                  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                  min-height: 100vh;
                  padding: 20px;
              }

              .container {
                  max-width: 800px;
                  margin: 0 auto;
                  background: white;
                  border-radius: 20px;
                  box-shadow: 0 20px 40px rgba(0,0,0,0.1);
                  overflow: hidden;
              }

              .header {
                  background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%);
                  color: white;
                  padding: 30px;
                  text-align: center;
              }

              .header h1 {
                  font-size: 2.5em;
                  margin-bottom: 10px;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  gap: 15px;
              }

              .header p {
                  font-size: 1.1em;
                  opacity: 0.9;
              }

              .metadata {
                  background: #f8f9fa;
                  padding: 20px;
                  border-bottom: 1px solid #e9ecef;
                  display: flex;
                  justify-content: space-between;
                  align-items: center;
                  flex-wrap: wrap;
                  gap: 15px;
              }

              .metadata-item {
                  display: flex;
                  align-items: center;
                  gap: 8px;
                  font-size: 0.9em;
                  color: #666;
              }

              .products-section {
                  padding: 30px;
              }

              .section-title {
                  font-size: 1.5em;
                  color: #4CAF50;
                  margin-bottom: 20px;
                  display: flex;
                  align-items: center;
                  gap: 10px;
              }

              .products-grid {
                  display: grid;
                  gap: 20px;
              }

              .product-card {
                  background: #f8f9fa;
                  border: 1px solid #e9ecef;
                  border-radius: 12px;
                  padding: 20px;
                  transition: all 0.3s ease;
                  position: relative;
              }

              .product-card:hover {
                  transform: translateY(-2px);
                  box-shadow: 0 5px 15px rgba(0,0,0,0.1);
                  border-color: #4CAF50;
              }

              .product-header {
                  display: flex;
                  justify-content: space-between;
                  align-items: flex-start;
                  margin-bottom: 15px;
                  gap: 15px;
              }

              .product-title {
                  font-size: 1.2em;
                  font-weight: 600;
                  color: #2c3e50;
                  margin-bottom: 5px;
                  line-height: 1.3;
              }

              .product-link {
                  color: #4CAF50;
                  text-decoration: none;
                  font-size: 0.9em;
                  display: inline-flex;
                  align-items: center;
                  gap: 5px;
                  transition: color 0.3s ease;
              }

              .product-link:hover {
                  color: #45a049;
                  text-decoration: underline;
              }

              .product-meta {
                  display: flex;
                  gap: 15px;
                  flex-wrap: wrap;
                  margin-top: 10px;
              }

              .product-price {
                  background: #4CAF50;
                  color: white;
                  padding: 4px 12px;
                  border-radius: 20px;
                  font-weight: 600;
                  font-size: 0.9em;
              }

              .product-domain {
                  color: #666;
                  font-size: 0.9em;
                  display: flex;
                  align-items: center;
                  gap: 5px;
              }

              .product-image {
                  width: 80px;
                  height: 80px;
                  object-fit: cover;
                  border-radius: 8px;
                  border: 2px solid #e9ecef;
              }

              .footer {
                  background: #2c3e50;
                  color: white;
                  text-align: center;
                  padding: 20px;
                  margin-top: 30px;
              }

              .footer p {
                  opacity: 0.8;
                  font-size: 0.9em;
              }

              .empty-state {
                  text-align: center;
                  padding: 40px;
                  color: #666;
              }

              .empty-state .icon {
                  font-size: 4em;
                  margin-bottom: 20px;
                  opacity: 0.5;
              }

              .badge {
                  background: #ff9800;
                  color: white;
                  padding: 2px 8px;
                  border-radius: 10px;
                  font-size: 0.8em;
                  margin-left: 10px;
              }

              @media (max-width: 768px) {
                  .container {
                      margin: 10px;
                      border-radius: 15px;
                  }
                  
                  .header {
                      padding: 20px;
                  }
                  
                  .header h1 {
                      font-size: 2em;
                  }
                  
                  .metadata {
                      flex-direction: column;
                      align-items: flex-start;
                  }
                  
                  .product-header {
                      flex-direction: column;
                  }
                  
                  .product-image {
                      align-self: flex-start;
                  }
              }
          </style>
      </head>
      <body>
          <div class="container">
              <div class="header">
                  <h1>🛍️ My Duka-list</h1>
                  <p>${bookmarksToShare.length} curated product${bookmarksToShare.length !== 1 ? 's' : ''}</p>
              </div>

              <div class="metadata">
                  <div class="metadata-item">
                      <span>📅</span>
                      <span>Generated on: ${new Date().toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}</span>
                  </div>
                  <div class="metadata-item">
                      <span>📦</span>
                      <span>Total products: ${bookmarksToShare.length}</span>
                  </div>
                  <div class="metadata-item">
                      <span>👤</span>
                      <span>Shared via Duka-list Extension</span>
                  </div>
              </div>

              <div class="products-section">
                  <h2 class="section-title">
                      📋 Selected Products
                      <span class="badge">${bookmarksToShare.length}</span>
                  </h2>
                  <div class="products-grid">
                      ${bookmarksToShare.map(product => `
                          <div class="product-card">
                              <div class="product-header">
                                  <div style="flex: 1;">
                                      <div class="product-title">${escapeHtml(product.name)}</div>
                                      <a href="${product.url}" class="product-link" target="_blank" rel="noopener">
                                          🔗 View Product
                                      </a>
                                      <div class="product-meta">
                                          ${product.price ? `<span class="product-price">${escapeHtml(product.price)}</span>` : ''}
                                          <span class="product-domain">🌐 ${escapeHtml(product.domain)}</span>
                                      </div>
                                  </div>
                                  ${product.imageUrl ? `
                                      <img src="${product.imageUrl}" alt="${escapeHtml(product.name)}" class="product-image" 
                                           onerror="this.style.display='none'">
                                  ` : ''}
                              </div>
                          </div>
                      `).join('')}
                  </div>
              </div>

              <div class="footer">
                  <p>Generated with ❤️ using Duka-list Chrome Extension</p>
                  <p>Happy shopping! 🎉</p>
              </div>
          </div>
      </body>
      </html>
    `;

    try {
      // Create and download HTML file
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `duka-list-${bookmarksToShare.length}-products-${new Date().toISOString().split('T')[0]}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      alert(`📁 Duka-list HTML file generated with ${bookmarksToShare.length} products!`);
    } catch (error) {
      console.error('Error generating share file:', error);
      alert('❌ Error generating share file. Please try again.');
    }
  };

  if (isLoading) {
    return (
      <div style={{ width: '400px', padding: '20px', textAlign: 'center' }}>
        <h2>🛍️ Duka-list</h2>
        <p>Analyzing page...</p>
        <div style={{ fontSize: '24px' }}>🔍</div>
      </div>
    );
  }

  return (
    <div className="popup-container" style={{ width: '400px', minHeight: '500px', padding: '16px', position: 'relative' }}>
      {/* Duplicate Product Dialog */}
      {showDuplicateDialog && pendingBookmark && (
        <div style={{
          position: 'absolute',
          top: '0',
          left: '0',
          right: '0',
          bottom: '0',
          backgroundColor: 'rgba(0,0,0,0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          borderRadius: '10px'
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '25px',
            borderRadius: '10px',
            width: '320px',
            textAlign: 'center',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '15px' }}>⚠️</div>
            <h3 style={{ margin: '0 0 15px 0', color: '#ff9800' }}>Duplicate Product</h3>
            <p style={{ margin: '0 0 20px 0', lineHeight: '1.5' }}>
              "<strong>{pendingBookmark.name}</strong>" already exists in your Duka-list.
            </p>
            <p style={{ margin: '0 0 25px 0', fontSize: '14px', color: '#666' }}>
              Would you like to add it anyway?
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button 
                onClick={() => handleDuplicateConfirm(false)}
                style={{
                  padding: '12px 24px',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 'bold',
                  minWidth: '100px'
                }}
              >
                Cancel
              </button>
              <button 
                onClick={() => handleDuplicateConfirm(true)}
                style={{
                  padding: '12px 24px',
                  backgroundColor: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 'bold',
                  minWidth: '100px'
                }}
              >
                Add Anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
        <h2 style={{ margin: 0 }}>🛍️ Duka-list</h2>
        <div style={{ 
          padding: '5px 10px',
          backgroundColor: isProductPage ? '#4CAF50' : '#ff9800',
          color: 'white',
          borderRadius: '15px',
          fontSize: '12px',
          fontWeight: 'bold'
        }}>
          {isProductPage ? '🎯 PRODUCT' : '⚠️ NOT PRODUCT'}
        </div>
      </div>

      {/* Detection Details */}
      {detectionResult && (
        <div style={{ 
          fontSize: '10px', 
          color: '#666', 
          backgroundColor: '#f5f5f5', 
          padding: '8px', 
          borderRadius: '5px',
          marginBottom: '15px',
          borderLeft: `4px solid ${isProductPage ? '#4CAF50' : '#ff9800'}`
        }}>
          <strong>🔍 {detectionResult}</strong>
        </div>
      )}

      {/* Main Content */}
      <div style={{ 
        backgroundColor: isProductPage ? '#e8f5e8' : '#fff3cd', 
        padding: '15px', 
        borderRadius: '8px', 
        marginBottom: '20px',
        border: `2px solid ${isProductPage ? '#4CAF50' : '#ff9800'}`
      }}>
        <strong style={{ fontSize: '14px', display: 'block', marginBottom: '10px' }}>
          {isProductPage ? '🎯 PRODUCT PAGE DETECTED' : '⚠️ NOT A PRODUCT PAGE'}
        </strong>
        
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Product Name:
          </label>
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Product name..."
            style={{ 
              width: '100%', 
              padding: '10px', 
              border: '1px solid #ddd', 
              borderRadius: '5px',
              fontSize: '14px'
            }}
          />
        </div>

        <button 
          onClick={handleAddBookmark}
          disabled={!customName.trim() || !isProductPage}
          style={{ 
            width: '100%', 
            padding: '12px', 
            backgroundColor: isProductPage ? '#4CAF50' : '#ccc', 
            color: 'white', 
            border: 'none',
            borderRadius: '5px',
            fontSize: '14px',
            fontWeight: 'bold',
            cursor: (customName.trim() && isProductPage) ? 'pointer' : 'not-allowed'
          }}
        >
          {isProductPage ? '✅ Add Product to Duka-list' : '❌ Not a Product Page'}
        </button>

        {!isProductPage && (
          <div style={{ 
            marginTop: '10px', 
            padding: '8px', 
            backgroundColor: '#ffebee', 
            borderRadius: '5px',
            fontSize: '11px',
            border: '1px solid #ffcdd2'
          }}>
            ⚠️ <strong>Visit a product page with "Add to cart" button to use this extension.</strong>
          </div>
        )}
      </div>

      {/* Bulk Actions */}
      {bookmarks.length > 0 && (
        <div style={{ margin: '20px 0', padding: '15px', borderTop: '2px solid #eee' }}>
          <h4 style={{ margin: '0 0 10px 0' }}>Manage Products ({bookmarks.length})</h4>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button 
              onClick={deleteSelected}
              disabled={selectedBookmarks.length === 0}
              style={{ 
                flex: 1, 
                padding: '8px', 
                backgroundColor: selectedBookmarks.length > 0 ? '#f44336' : '#ccc',
                color: 'white', 
                border: 'none',
                borderRadius: '5px',
                cursor: selectedBookmarks.length > 0 ? 'pointer' : 'not-allowed'
              }}
            >
              🗑️ Delete ({selectedBookmarks.length})
            </button>
            <button 
              onClick={shareMultipleBookmarks}
              disabled={selectedBookmarks.length === 0}
              style={{ 
                flex: 1, 
                padding: '8px', 
                backgroundColor: selectedBookmarks.length > 0 ? '#FF9800' : '#ccc',
                color: 'white', 
                border: 'none',
                borderRadius: '5px',
                cursor: selectedBookmarks.length > 0 ? 'pointer' : 'not-allowed'
              }}
            >
              📤 Share ({selectedBookmarks.length})
            </button>
          </div>
        </div>
      )}

      {/* Bookmark List */}
      <BookmarkList
        bookmarks={bookmarks}
        selectedBookmarks={selectedBookmarks}
        onSelectionChange={setSelectedBookmarks}
        onDelete={deleteBookmark}
        onShare={shareSingleBookmark}
      />

      {/* Empty State */}
      {bookmarks.length === 0 && (
        <div style={{ textAlign: 'center', padding: '30px', color: '#666' }}>
          <div style={{ fontSize: '48px', marginBottom: '15px' }}>📚</div>
          <h3 style={{ margin: '0 0 10px 0' }}>No products bookmarked yet</h3>
          <p style={{ margin: 0, fontSize: '14px' }}>Visit a product page and click "Add to Duka-list"</p>
        </div>
      )}

      {/* Debug info - remove in production */}
      <div style={{ 
        fontSize: '10px', 
        color: '#999', 
        marginTop: '20px', 
        padding: '10px', 
        backgroundColor: '#f9f9f9',
        borderRadius: '5px'
      }}>
        <strong>Debug Info:</strong><br />
        Product Page: {isProductPage ? 'Yes' : 'No'}<br />
        Bookmark Count: {bookmarks.length}<br />
        Custom Name: "{customName}"<br />
        Dialog State: {showDuplicateDialog ? 'Visible' : 'Hidden'}<br />
        Pending Bookmark: {pendingBookmark ? pendingBookmark.name : 'None'}
      </div>
    </div>
  );
};

export default Popup;