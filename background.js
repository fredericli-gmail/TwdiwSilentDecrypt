// 背景腳本 - 處理擴充套件的核心邏輯

// 當擴充套件安裝時設定預設值
chrome.runtime.onInstalled.addListener(function() {
    chrome.storage.sync.set({
        enabled: true,
        fieldId: '',
        privateKey: '',
        triggerDelay: 500
    });
});

// 監聽來自content script的訊息
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    if (request.action === 'getSettings') {
        chrome.storage.sync.get(null, function(settings) {
            sendResponse(settings);
        });
        return true; // 保持訊息通道開啟
    }
});

// 當分頁更新時，重新注入content script（如果需要）
chrome.tabs.onUpdated.addListener(function(tabId, changeInfo, tab) {
    if (changeInfo.status === 'complete' && tab.url && !tab.url.startsWith('chrome://')) {
        chrome.storage.sync.get(['enabled'], function(settings) {
            if (settings.enabled) {
                // 確保content script已載入
                chrome.scripting.executeScript({
                    target: { tabId: tabId },
                    files: ['content.js']
                }).catch(() => {
                    // 忽略錯誤，可能是特殊頁面無法注入
                });
            }
        });
    }
});