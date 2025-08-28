document.addEventListener('DOMContentLoaded', function() {
    // 檢查是否有載入 config.js
    if (typeof TWDIW_CONFIG !== 'undefined') {
        console.log('[POPUP] 成功載入 config.js 設定');
        console.log('[POPUP] fieldId:', TWDIW_CONFIG.fieldId);
        console.log('[POPUP] privateKey 狀態:', TWDIW_CONFIG.privateKey ? '已設定' : '未設定');
    } else {
        console.log('[POPUP] 未找到 config.js，使用 chrome.storage');
    }
    
    const enableToggle = document.getElementById('enableToggle');
    const fieldIdInput = document.getElementById('fieldId');
    // 移除轉換類型相關的元素引用，因為現在只使用 CURVE25519 解密
    const privateKeyTextarea = document.getElementById('privateKey');
    const triggerDelayInput = document.getElementById('triggerDelay');
    const saveButton = document.getElementById('saveButton');
    const testButton = document.getElementById('testButton');
    const statusDiv = document.getElementById('status');

    // 載入已儲存的設定
    loadSettings();

    // 不需要監聽轉換類型變更，因為現在固定使用 CURVE25519 解密

    // 儲存設定
    saveButton.addEventListener('click', function() {
        // 如果使用 config.js，只儲存可編輯的設定
        let settings;
        
        if (typeof TWDIW_CONFIG !== 'undefined' && (TWDIW_CONFIG.fieldId || TWDIW_CONFIG.privateKey)) {
            // 使用 config.js 的值，但允許更新其他設定
            settings = {
                enabled: enableToggle.checked,
                fieldId: TWDIW_CONFIG.fieldId || fieldIdInput.value.trim(),
                privateKey: TWDIW_CONFIG.privateKey || privateKeyTextarea.value.trim(),
                triggerDelay: parseInt(triggerDelayInput.value) || 500
            };
            
            if (TWDIW_CONFIG.fieldId && TWDIW_CONFIG.privateKey) {
                showStatus('使用 config.js 設定，僅更新啟用狀態和觸發延遲', 'success');
            }
        } else {
            settings = {
                enabled: enableToggle.checked,
                fieldId: fieldIdInput.value.trim(),
                privateKey: privateKeyTextarea.value.trim(),
                triggerDelay: parseInt(triggerDelayInput.value) || 500
            };
            
            if (!settings.fieldId) {
                showStatus('請輸入欄位ID', 'error');
                return;
            }
            
            if (!settings.privateKey) {
                showStatus('請輸入私鑰', 'error');
                return;
            }
        }

        chrome.storage.sync.set(settings, function() {
            showStatus('設定已儲存', 'success');
            
            // 通知所有分頁重新載入設定
            chrome.tabs.query({}, function(tabs) {
                tabs.forEach(tab => {
                    chrome.tabs.sendMessage(tab.id, {
                        action: 'updateSettings',
                        settings: settings
                    }).catch(() => {
                        // 忽略錯誤，可能是某些分頁無法接收訊息
                    });
                });
            });
        });
    });

    // 測試 CURVE25519 解密
    testButton.addEventListener('click', function() {
        const testInput = prompt('請輸入要解密的 Base64 資料：');
        if (testInput === null) return;

        const privateKey = privateKeyTextarea.value.trim();

        if (!privateKey) {
            showStatus('請先輸入私鑰', 'error');
            return;
        }

        // CURVE25519 解密需要在 content script 中實作
        showStatus('CURVE25519 解密功能需要在實際網頁中測試', 'error');
    });

    function loadSettings() {
        // 優先從 config.js 載入設定
        if (typeof TWDIW_CONFIG !== 'undefined') {
            console.log('使用 config.js 的設定');
            enableToggle.checked = TWDIW_CONFIG.enabled;
            fieldIdInput.value = TWDIW_CONFIG.fieldId;
            privateKeyTextarea.value = TWDIW_CONFIG.privateKey;
            triggerDelayInput.value = TWDIW_CONFIG.triggerDelay;
            
            // 如果 config.js 有設定，禁用輸入框並提示
            if (TWDIW_CONFIG.fieldId) {
                fieldIdInput.disabled = true;
                fieldIdInput.title = '此值已在 config.js 中設定';
            }
            if (TWDIW_CONFIG.privateKey) {
                privateKeyTextarea.disabled = true;
                privateKeyTextarea.title = '此值已在 config.js 中設定';
            }
        } else {
            // 如果沒有 config.js，從 chrome.storage 載入
            chrome.storage.sync.get({
                enabled: true,
                fieldId: '',
                privateKey: '',
                triggerDelay: 500
            }, function(settings) {
                enableToggle.checked = settings.enabled;
                fieldIdInput.value = settings.fieldId;
                privateKeyTextarea.value = settings.privateKey;
                triggerDelayInput.value = settings.triggerDelay;
            });
        }
    }

    function showStatus(message, type) {
        statusDiv.textContent = message;
        statusDiv.className = `status ${type}`;
        statusDiv.style.display = 'block';
        
        setTimeout(() => {
            statusDiv.style.display = 'none';
        }, 3000);
    }

    // 移除 performTransform 函數，因為現在只使用 CURVE25519 解密
    // CURVE25519 解密邏輯在 content.js 中實作
});