/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/*!**************************************!*\
  !*** ./src/background/background.ts ***!
  \**************************************/

// Update extension icon based on page type
chrome.runtime.onMessage.addListener((message, sender) => {
    if (message.action === 'pageStateUpdate') {
        const path = message.isProductPage ? 'active' : 'inactive';
        chrome.action.setIcon({
            path: {
                "16": `public/icons/icon-16-${path}.png`,
                "48": `public/icons/icon-48-${path}.png`,
                "128": `public/icons/icon-128-${path}.png`
            },
            tabId: sender.tab?.id
        });
    }
});

/******/ })()
;