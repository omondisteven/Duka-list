/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/*!**************************************!*\
  !*** ./src/content/contentScript.ts ***!
  \**************************************/

// Simple content script for product detection
console.log('Duka-list content script loaded');
// Function to detect product pages
const detectProductPage = () => {
    const pageText = document.body.textContent?.toLowerCase() || '';
    const pageHtml = document.documentElement.outerHTML.toLowerCase();
    // Check for add to cart buttons
    const buttons = Array.from(document.querySelectorAll('button, input[type="button"], a'));
    let hasAddToCart = false;
    for (const button of buttons) {
        const text = button.textContent?.toLowerCase() || '';
        const html = button.outerHTML.toLowerCase();
        if (text.includes('add to cart') ||
            text.includes('add to bag') ||
            text.includes('add to basket') ||
            html.includes('add-to-cart')) {
            hasAddToCart = true;
            break;
        }
    }
    // Check for price patterns
    const hasPrice = /kes\s*[\d,]+|ksh\s*[\d,]+|\$[\d,]+|\d+\s*(shillings|ksh)/i.test(pageText);
    // Check for product indicators in URL
    const isProductUrl = window.location.href.includes('/p/') ||
        window.location.href.includes('/product/') ||
        window.location.href.includes('/item/');
    const isProductPage = hasAddToCart || (hasPrice && isProductUrl);
    return {
        isProductPage,
        productName: document.title.split('|')[0].split('-')[0].trim(),
        productImage: '',
        productPrice: ''
    };
};
// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'detectProduct') {
        console.log('Duka-list: Received detection request');
        const result = detectProductPage();
        console.log('Duka-list: Detection result', result);
        sendResponse(result);
    }
    return true;
});
// Auto-detect and update extension state
function updateExtensionState() {
    const result = detectProductPage();
    console.log('Duka-list: Auto-detection', result);
    chrome.runtime.sendMessage({
        action: 'pageStateUpdate',
        isProductPage: result.isProductPage
    }).catch(err => {
        // Ignore errors when popup is not open
    });
}
// Run detection when page loads
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateExtensionState);
}
else {
    updateExtensionState();
}
// Also run when URL changes (for SPAs)
let lastUrl = location.href;
new MutationObserver(() => {
    const url = location.href;
    if (url !== lastUrl) {
        lastUrl = url;
        setTimeout(updateExtensionState, 1000);
    }
}).observe(document, { subtree: true, childList: true });

/******/ })()
;