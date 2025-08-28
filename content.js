// 全域變數
// 從 config.js 載入設定，如果沒有定義則使用預設值
let settings = typeof TWDIW_CONFIG !== 'undefined' ? {
    enabled: TWDIW_CONFIG.enabled,
    fieldId: TWDIW_CONFIG.fieldId,
    privateKey: TWDIW_CONFIG.privateKey,
    triggerDelay: TWDIW_CONFIG.triggerDelay
} : {
    enabled: true,
    fieldId: '',
    privateKey: '',
    triggerDelay: 500
};

let inputTimer = null;
let targetElement = null;
let isProcessing = false;
let justSetValue = false; // 標記是否剛設定了值，避免循環處理

// 除錯計數器
let debugCounters = {
    initCalls: 0,
    setupCalls: 0,
    inputEvents: 0,
    pasteEvents: 0,
    mutationEvents: 0
};

// 定期重置除錯計數器避免無限累積
setInterval(() => {
    if (debugCounters.inputEvents > 50 || debugCounters.mutationEvents > 100) {
        console.log('[DEBUG] 重置除錯計數器:', debugCounters);
        debugCounters = {
            initCalls: 0,
            setupCalls: 0,
            inputEvents: 0,
            pasteEvents: 0,
            mutationEvents: 0
        };
    }
}, 30000); // 每30秒檢查一次

// 初始化
console.log('=== TWDIW Content Script 開始載入 ===');

// 檢查是否有從 config.js 載入設定
if (typeof TWDIW_CONFIG !== 'undefined') {
    console.log('[CONFIG] 使用 config.js 中的設定');
    console.log('[CONFIG] 目標欄位 ID:', settings.fieldId);
    console.log('[CONFIG] 私鑰狀態:', settings.privateKey ? '已設定' : '未設定');
} else {
    console.log('[CONFIG] 使用預設設定（可透過彈出視窗設定）');
}

init();

function init() {
    debugCounters.initCalls++;
    console.log(`[DEBUG] init() 被調用 ${debugCounters.initCalls} 次`);
    
    // 載入設定
    loadSettings();
    
    // 監聽來自popup的訊息
    chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
        if (request.action === 'updateSettings') {
            console.log('[DEBUG] 收到設定更新訊息');
            // 如果使用 config.js，只更新非配置檔中的設定
            if (typeof TWDIW_CONFIG !== 'undefined' && TWDIW_CONFIG.fieldId && TWDIW_CONFIG.privateKey) {
                console.log('[CONFIG] 使用 config.js 設定，忽略彈出視窗的 fieldId 和 privateKey');
                settings.enabled = request.settings.enabled;
                settings.triggerDelay = request.settings.triggerDelay;
            } else {
                settings = request.settings;
            }
            setupFieldListener();
        }
    });
}

function loadSettings() {
    // 如果已經從 config.js 載入且有完整設定，直接使用
    if (typeof TWDIW_CONFIG !== 'undefined' && settings.fieldId && settings.privateKey) {
        console.log('[CONFIG] 使用 config.js 設定，跳過 chrome.storage');
        setupFieldListener();
        return;
    }
    
    // 否則從 chrome.storage 載入（保留彈出視窗設定功能）
    chrome.storage.sync.get({
        enabled: true,
        fieldId: '',
        privateKey: '',
        triggerDelay: 500
    }, function(loadedSettings) {
        // 優先使用 config.js 的設定，如果沒有才使用 chrome.storage
        if (typeof TWDIW_CONFIG !== 'undefined') {
            settings.enabled = TWDIW_CONFIG.enabled !== undefined ? TWDIW_CONFIG.enabled : loadedSettings.enabled;
            settings.fieldId = TWDIW_CONFIG.fieldId || loadedSettings.fieldId;
            settings.privateKey = TWDIW_CONFIG.privateKey || loadedSettings.privateKey;
            settings.triggerDelay = TWDIW_CONFIG.triggerDelay !== undefined ? TWDIW_CONFIG.triggerDelay : loadedSettings.triggerDelay;
        } else {
            settings = loadedSettings;
        }
        setupFieldListener();
    });
}

function setupFieldListener() {
    debugCounters.setupCalls++;
    console.log(`[DEBUG] setupFieldListener() 被調用 ${debugCounters.setupCalls} 次`);
    console.log(`[DEBUG] 設定狀態: enabled=${settings.enabled}, fieldId='${settings.fieldId}'`);
    
    // 移除舊的監聽器
    if (targetElement) {
        console.log('[DEBUG] 移除舊的事件監聽器');
        targetElement.removeEventListener('input', handleInput);
        targetElement.removeEventListener('paste', handlePaste);
        targetElement = null;
    }

    if (!settings.enabled || !settings.fieldId) {
        console.log('[DEBUG] 功能未啟用或未設定欄位ID，跳過設定');
        return;
    }

    // 尋找目標元素
    targetElement = document.getElementById(settings.fieldId);
    console.log(`[DEBUG] 尋找目標元素 '${settings.fieldId}':`, targetElement ? '找到' : '未找到');
    
    if (!targetElement) {
        console.log('[DEBUG] 設定MutationObserver等待元素出現');
        // 如果元素不存在，設定觀察器等待元素出現
        // 增加防護機制避免無限觸發
        let mutationCount = 0;
        const MAX_MUTATIONS = 50;
        
        const observer = new MutationObserver(function(mutations) {
            mutationCount++;
            debugCounters.mutationEvents++;
            
            // 防止過度觸發
            if (mutationCount > MAX_MUTATIONS) {
                console.log('[WARN] MutationObserver達到最大觸發次數，強制停止');
                observer.disconnect();
                return;
            }
            
            if (debugCounters.mutationEvents % 10 === 0) {
                console.log(`[DEBUG] MutationObserver 觸發 ${debugCounters.mutationEvents} 次`);
            }
            
            targetElement = document.getElementById(settings.fieldId);
            if (targetElement) {
                console.log('[DEBUG] MutationObserver找到目標元素，停止觀察');
                observer.disconnect();
                attachEventListeners();
            }
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    } else {
        attachEventListeners();
    }
}

function attachEventListeners() {
    if (!targetElement) return;

    // 強制移除長度限制和相關屬性
    forceRemoveLengthRestrictions();
    
    // 添加視覺提示
    addVisualIndicator();
}

// 強制移除所有長度限制
function forceRemoveLengthRestrictions() {
    if (!targetElement) return;
    
    console.log('正在移除輸入長度限制...');
    
    // 移除HTML屬性
    targetElement.removeAttribute('maxlength');
    targetElement.removeAttribute('maxLength');
    targetElement.removeAttribute('size');
    
    // 設定很大的maxLength值
    targetElement.maxLength = 999999;
    
    // 停用元素替換以避免觸發過多MutationObserver事件
    // const newElement = targetElement.cloneNode(true);
    // targetElement.parentNode.replaceChild(newElement, targetElement);
    // targetElement = newElement;
    
    // 禁用原始網頁的updateCounter函數
    if (typeof window.updateCounter === 'function') {
        window.updateCounter = function() {
            console.log('updateCounter被停用');
            // 不執行任何操作
        };
    }
    
    // 重新添加我們的事件監聽器
    targetElement.addEventListener('input', handleInput);
    targetElement.addEventListener('paste', handlePaste);
    
    // 暫時停用屬性監控避免過度觸發
    // const observer = new MutationObserver(function(mutations) {
    //     mutations.forEach(function(mutation) {
    //         if (mutation.type === 'attributes' && 
    //             (mutation.attributeName === 'maxlength' || mutation.attributeName === 'maxLength')) {
    //             console.log('偵測到maxlength屬性被重新設定，立即移除');
    //             targetElement.removeAttribute('maxlength');
    //             targetElement.removeAttribute('maxLength');
    //             targetElement.maxLength = 999999;
    //         }
    //     });
    // });
    // 
    // observer.observe(targetElement, {
    //     attributes: true,
    //     attributeFilter: ['maxlength', 'maxLength']
    // });
    
    console.log('長度限制已移除，持續監控中');
}

function handleInput(event) {
    debugCounters.inputEvents++;
    
    // 防止過度觸發
    if (debugCounters.inputEvents > 100) {
        console.log('[WARN] handleInput過度觸發，暫時停止處理');
        return;
    }
    
    if (debugCounters.inputEvents % 5 === 0) {
        console.log(`[DEBUG] handleInput 觸發 ${debugCounters.inputEvents} 次`);
    }
    
    if (isProcessing) {
        console.log('[DEBUG] 正在處理中，跳過input事件');
        return;
    }
    
    // 如果剛設定了值，忽略這次input事件
    if (justSetValue) {
        console.log('[DEBUG] 忽略剛設定值後的input事件');
        justSetValue = false;
        return;
    }
    
    // 記錄觸發時的輸入長度
    console.log(`[DEBUG] handleInput觸發，當前輸入長度: ${event.target.value.length}`);
    if (event.target.value.length > 0 && event.target.value.length < 100) {
        console.log(`[DEBUG] 輸入內容: "${event.target.value}"`);
    }
    
    // 簡化輸入處理邏輯，只保留最基本的檢查
    if (event.target.value.length < 10) {
        console.log('輸入太短，跳過處理');
        return;
    }
    
    // 如果輸入不是以Base64字元開頭，且長度很短，很可能是解密後的結果
    if (event.target.value.length < 50 && !/^[A-Za-z0-9+/]/.test(event.target.value)) {
        console.log('偵測到可能是解密後的結果，跳過處理');
        return;
    }
    
    // 設定處理定時器
    clearTimeout(inputTimer);
    inputTimer = setTimeout(() => {
        console.log('觸發處理，當前輸入長度:', event.target.value.length);
        processInput(event.target);
    }, settings.triggerDelay);
}

function handlePaste(event) {
    debugCounters.pasteEvents++;
    
    if (isProcessing) return;
    
    console.log(`[DEBUG] handlePaste觸發 ${debugCounters.pasteEvents} 次`);
    
    // 嘗試從剪貼簿直接獲取資料
    if (event.clipboardData && event.clipboardData.getData) {
        try {
            const pastedData = event.clipboardData.getData('text');
            console.log('從剪貼簿獲取的資料長度:', pastedData.length);
            console.log('從剪貼簿獲取的資料:', pastedData);
            
            // 如果成功獲取剪貼簿資料，直接處理
            if (pastedData && pastedData.trim()) {
                // 阻止預設貼上行為
                event.preventDefault();
                
                // 手動設定欄位值
                event.target.value = pastedData;
                
                // 立即處理
                setTimeout(() => {
                    processInput(event.target);
                }, 10);
                return;
            }
        } catch (clipboardError) {
            console.log('無法直接獲取剪貼簿資料:', clipboardError);
        }
    }
    
    // 備用方案：等待貼上完成後再處理
    setTimeout(() => {
        console.log('貼上處理延遲觸發，當前輸入長度:', event.target.value.length);
        processInput(event.target);
    }, 200); // 增加延遲到200ms
}

async function processInput(element) {
    if (isProcessing || !element.value.trim()) return;
    
    // 簡化輸入長度檢查，放寬限制
    if (element.value.trim().length < 10) {
        console.log('輸入太短，跳過處理:', element.value);
        return;
    }
    
    isProcessing = true;
    
    try {
        // 抓取使用者輸入的原始資料
        const originalValue = element.value;
        
        // 記錄原始輸入用於除錯
        console.log('原始輸入長度:', originalValue.length);
        console.log('原始輸入內容:', originalValue);
        
        // 更新資訊面板 - 顯示密文
        updateInfoPanel(originalValue, null, null);
        
        // 立即清空欄位（不觸發event避免循環）
        justSetValue = true; // 設定標記避免觸發循環
        element.value = '';
        
        // 暫時不觸發事件避免循環
        // element.dispatchEvent(new Event('input', { bubbles: true }));
        // element.dispatchEvent(new Event('change', { bubbles: true }));
        
        // 顯示處理中提示
        showTransformNotification('正在處理資料...');
        
        // 直接執行 CURVE25519 解密
        console.log('[DEBUG] 開始執行 CURVE25519 解密');
        console.log('[DEBUG] 私鑰設定狀態:', settings.privateKey ? '已設定' : '未設定');
        
        const transformedValue = await performTransform(originalValue);
        console.log('[DEBUG] CURVE25519解密完成，結果長度:', transformedValue ? transformedValue.length : 0);
        
        // 如果解密成功且有結果
        if (transformedValue && transformedValue.trim()) {
            // 解析JSON並提取name欄位
                setTimeout(() => {
                    try {
                        // 嘗試解析JSON
                        const jsonData = JSON.parse(transformedValue);
                        console.log('解密結果JSON:', jsonData);
                        
                        // 更新資訊面板 - 顯示明文
                        updateInfoPanel(null, transformedValue, null);
                        
                        console.log('CURVE25519解密結果:', transformedValue);
                        
                        // 如果有name欄位，填入當前輸入框
                        if (jsonData.name) {
                            console.log('提取到name欄位:', jsonData.name);
                            
                            // 設定標記，避免觸發循環處理
                            justSetValue = true;
                            
                            // 填入name值到當前輸入框
                            element.value = jsonData.name;
                            
                            // 暫時不觸發事件避免循環
                            // setTimeout(() => {
                            //     element.dispatchEvent(new Event('change', { bubbles: true }));
                            // }, 50);
                            
                            // 更新資訊面板 - 顯示提取的name
                            updateInfoPanel(null, null, jsonData.name);
                            
                            // 顯示完成提示
                            showTransformNotification(`✓ 解密完成，已填入name: ${jsonData.name}`);
                        } else {
                            console.log('JSON中沒有找到name欄位');
                            // 更新資訊面板 - 沒有找到name
                            updateInfoPanel(null, null, '');
                            showTransformNotification('✓ 解密完成，但未找到name欄位');
                        }
                        
                    } catch (parseError) {
                        console.log('解密結果不是有效JSON，直接顯示:', parseError);
                        console.log('原始解密結果:', transformedValue);
                        console.log('解密結果長度:', transformedValue.length);
                        console.log('解密結果十六進制:', Array.from(new TextEncoder().encode(transformedValue)).map(b => b.toString(16).padStart(2, '0')).join(' '));
                        
                        // 更新資訊面板 - 顯示非JSON明文
                        updateInfoPanel(null, transformedValue, null);
                        
                        console.log('CURVE25519解密結果（非JSON）:', transformedValue);
                        
                        // 更新資訊面板 - 說明不是JSON格式
                        updateInfoPanel(null, null, 'N/A (非JSON格式)');
                        
                        showTransformNotification('✓ 解密完成，非JSON格式');
                    }
                }, 100);
        } else {
            // 如果轉換失敗或沒有結果，顯示提示但不恢復原始輸入
            showTransformNotification('已抓取輸入資料');
        }
        
    } catch (error) {
        console.error('處理錯誤:', error);
        showErrorNotification(error.message);
        
        // 如果發生錯誤，欄位保持清空狀態
        element.value = '';
    } finally {
        isProcessing = false;
    }
}

async function performTransform(input) {
    // 直接執行 CURVE25519 解密
    console.log('[DEBUG] 開始執行 CURVE25519 解密');
    try {
        return await performCurve25519Decrypt(input);
    } catch (e) {
        throw new Error(`CURVE25519解密錯誤: ${e.message}`);
    }
}

// CURVE25519解密功能 - 根據Java ECCService實作
async function performCurve25519Decrypt(encryptedData) {
    // 檢查是否有設定私鑰
    if (!settings.privateKey) {
        throw new Error('未設定私鑰');
    }
    
    // 檢查瀏覽器是否支援X25519和ChaCha20-Poly1305
    try {
        await crypto.subtle.generateKey(
            {
                name: 'X25519'
            },
            false,
            ['deriveBits']
        );
        console.log('X25519支援確認');
    } catch (error) {
        throw new Error('瀏覽器不支援X25519演算法，請使用支援Web Crypto API X25519的瀏覽器');
    }
    
    // 檢查JavaScript ChaCha20-Poly1305庫
    if (typeof window.ChaCha20Poly1305 === 'undefined') {
        throw new Error('ChaCha20Poly1305 JavaScript庫未載入，請檢查sodium.js是否正確載入');
    }
    console.log('JavaScript ChaCha20-Poly1305庫已載入');
    
    try {
        // 1. Base64解碼取得原始加密資料
        console.log('準備解密，encryptedData長度:', encryptedData.length);
        console.log('encryptedData內容:', encryptedData);
        
        const input = base64ToUint8Array(encryptedData);
        
        // 2. 載入私鑰
        const privateKey = await importPrivateKey(settings.privateKey);
        
        // 3. 分離ephemeral公鑰長度、公鑰、nonce、密文
        const keyLengthBytes = input.slice(0, 4);
        const ephemeralPubKeyLength = bytesToInt(keyLengthBytes);
        
        console.log('解密除錯資訊:');
        console.log('總輸入長度:', input.length);
        console.log('ephemeral公鑰長度:', ephemeralPubKeyLength);
        
        // 驗證資料長度是否合理
        const expectedMinLength = 4 + ephemeralPubKeyLength + 12; // 4字節長度 + 公鑰 + 12字節nonce
        if (input.length < expectedMinLength) {
            throw new Error(`加密資料長度不足，預期至少${expectedMinLength}字節，實際${input.length}字節`);
        }
        
        let offset = 4;
        const ephemeralPubKeyBytes = input.slice(offset, offset + ephemeralPubKeyLength);
        offset += ephemeralPubKeyLength;
        
        const nonce = input.slice(offset, offset + 12); // NONCE_LENGTH = 12
        offset += 12;
        
        const ciphertext = input.slice(offset);
        
        console.log('nonce長度:', nonce.length);
        console.log('密文長度:', ciphertext.length);
        
        // 4. 還原臨時公鑰
        const ephemeralPublicKey = await importPublicKey(ephemeralPubKeyBytes);
        
        // 5. ECDH金鑰交換，重建共享金鑰
        const sharedSecret = await performECDH(privateKey, ephemeralPublicKey);
        
        // 6. 使用KDF衍生對稱金鑰
        const symmetricKey = await deriveKey(sharedSecret);
        
        // 7. 使用ChaCha20-Poly1305解密
        const decryptedBytes = await decryptWithChaCha20Poly1305(ciphertext, symmetricKey, nonce);
        
        // 回傳明文
        const plaintext = new TextDecoder('utf-8').decode(decryptedBytes);
        console.log('解密完成，明文長度:', plaintext.length);
        console.log('明文內容:', plaintext);
        console.log('明文十六進制:', Array.from(new TextEncoder().encode(plaintext)).map(b => b.toString(16).padStart(2, '0')).join(' '));
        return plaintext;
        
    } catch (error) {
        console.error('解密錯誤詳情:', error);
        throw new Error(`解密失敗: ${error.message}`);
    }
}

// 匯入私鑰（從Base64 PKCS8格式）
async function importPrivateKey(privateKeyBase64) {
    try {
        const keyData = base64ToUint8Array(privateKeyBase64);
        return await crypto.subtle.importKey(
            'pkcs8',
            keyData,
            {
                name: 'X25519'
            },
            false,
            ['deriveBits', 'deriveKey'] // 添加deriveBits權限
        );
    } catch (error) {
        throw new Error(`私鑰匯入失敗: ${error.message}`);
    }
}

// 匯入公鑰（從位元組陣列）
async function importPublicKey(publicKeyBytes) {
    try {
        console.log('嘗試匯入公鑰，長度:', publicKeyBytes.length);
        
        // 首先嘗試SPKI格式
        try {
            return await crypto.subtle.importKey(
                'spki',
                publicKeyBytes,
                {
                    name: 'X25519'
                },
                false,
                [] // X25519公鑰通常不需要特定的usages
            );
        } catch (spkiError) {
            console.log('SPKI格式失敗，嘗試raw格式:', spkiError.message);
            
            // 如果SPKI格式失敗，可能是原始格式（32 bytes）
            if (publicKeyBytes.length === 32) {
                return await crypto.subtle.importKey(
                    'raw',
                    publicKeyBytes,
                    {
                        name: 'X25519'
                    },
                    false,
                    []
                );
            }
            
            // 如果長度不是32，可能需要從SPKI中提取原始公鑰
            // X25519 SPKI格式：約44字節總長度，最後32字節是公鑰
            if (publicKeyBytes.length > 32) {
                console.log('嘗試從SPKI中提取原始公鑰');
                const rawKeyBytes = publicKeyBytes.slice(-32);
                return await crypto.subtle.importKey(
                    'raw',
                    rawKeyBytes,
                    {
                        name: 'X25519'
                    },
                    false,
                    []
                );
            }
            
            throw spkiError;
        }
    } catch (error) {
        console.error('公鑰匯入詳細錯誤:', error);
        console.error('公鑰位元組長度:', publicKeyBytes.length);
        console.error('公鑰前10位元組:', Array.from(publicKeyBytes.slice(0, 10)).map(b => b.toString(16).padStart(2, '0')).join(' '));
        throw new Error(`公鑰匯入失敗: ${error.message}`);
    }
}

// 執行ECDH金鑰交換
async function performECDH(privateKey, publicKey) {
    try {
        // 使用X25519進行ECDH金鑰交換，直接取得共享密鑰
        const sharedSecret = await crypto.subtle.deriveBits(
            {
                name: 'X25519',
                public: publicKey
            },
            privateKey,
            256 // 256 bits = 32 bytes
        );
        return new Uint8Array(sharedSecret);
    } catch (error) {
        throw new Error(`ECDH金鑰交換失敗: ${error.message}`);
    }
}

// 使用KDF衍生對稱金鑰
async function deriveKey(sharedSecret) {
    try {
        // 使用SHA-256作為KDF（對應Java的實作）
        const derivedKeyData = await crypto.subtle.digest('SHA-256', sharedSecret);
        
        // 取前32位元組作為ChaCha20金鑰
        const symmetricKeyData = new Uint8Array(derivedKeyData.slice(0, 32));
        
        console.log('使用JavaScript ChaCha20-Poly1305庫');
        console.log('衍生金鑰長度:', symmetricKeyData.length);
        
        // 返回原始金鑰資料，不使用Web Crypto API
        return symmetricKeyData;
    } catch (error) {
        throw new Error(`金鑰衍生失敗: ${error.message}`);
    }
}

// 使用JavaScript ChaCha20-Poly1305解密
async function decryptWithChaCha20Poly1305(ciphertext, key, nonce) {
    try {
        console.log('使用JavaScript ChaCha20-Poly1305庫進行解密');
        console.log('密文長度:', ciphertext.length);
        console.log('金鑰長度:', key.length);
        console.log('Nonce長度:', nonce.length);
        
        // 檢查ChaCha20Poly1305類是否可用
        if (typeof window.ChaCha20Poly1305 === 'undefined') {
            throw new Error('ChaCha20Poly1305庫未載入');
        }
        
        // 使用我們的JavaScript實作進行解密
        const decryptedData = window.ChaCha20Poly1305.decrypt(key, nonce, ciphertext);
        
        console.log('JavaScript解密完成，明文長度:', decryptedData.length);
        return decryptedData;
    } catch (error) {
        console.error('ChaCha20-Poly1305解密錯誤:', error);
        throw new Error(`ChaCha20-Poly1305解密失敗: ${error.message}`);
    }
}

// 將4位元組陣列轉換為整數（對應Java的bytesToInt）
function bytesToInt(bytes) {
    return ((bytes[0] & 0xFF) << 24) |
           ((bytes[1] & 0xFF) << 16) |
           ((bytes[2] & 0xFF) << 8) |
           (bytes[3] & 0xFF);
}

// 將整數轉換為4位元組陣列（對應Java的intToBytes）
function intToBytes(value) {
    return new Uint8Array([
        (value >> 24) & 0xFF,
        (value >> 16) & 0xFF,
        (value >> 8) & 0xFF,
        value & 0xFF
    ]);
}

// Base64轉Uint8Array輔助函數
function base64ToUint8Array(base64String) {
    try {
        const binaryString = atob(base64String);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes;
    } catch (error) {
        throw new Error('無效的Base64格式');
    }
}

// Uint8Array轉Base64輔助函數
function uint8ArrayToBase64(bytes) {
    let binaryString = '';
    for (let i = 0; i < bytes.length; i++) {
        binaryString += String.fromCharCode(bytes[i]);
    }
    return btoa(binaryString);
}

function addVisualIndicator() {
    if (!targetElement || targetElement.dataset.transformIndicator) return;
    
    targetElement.dataset.transformIndicator = 'true';
    targetElement.style.boxShadow = '0 0 3px #4CAF50';
    targetElement.title = '此欄位已啟用自動轉換';
    
    // 創建提示區域
    createInfoPanel();
}

// 創建資訊提示面板
function createInfoPanel() {
    // 檢查是否已經存在提示面板
    const existingPanel = document.getElementById('twdiw-crypto-info-panel');
    if (existingPanel) {
        existingPanel.remove();
    }
    
    // 創建提示面板
    const infoPanel = document.createElement('div');
    infoPanel.id = 'twdiw-crypto-info-panel';
    infoPanel.style.cssText = `
        margin-top: 10px;
        padding: 15px;
        background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
        border: 2px solid #28a745;
        border-radius: 8px;
        font-family: 'Courier New', monospace;
        font-size: 12px;
        line-height: 1.4;
        color: #333;
        box-shadow: 0 2px 10px rgba(40, 167, 69, 0.1);
        max-width: 600px;
        word-wrap: break-word;
        display: none;
    `;
    
    infoPanel.innerHTML = `
        <div style="background: #28a745; color: white; padding: 8px; margin: -15px -15px 10px -15px; border-radius: 6px 6px 0 0; font-weight: bold; text-align: center;">
            🔐 TWDIW 加密解密資訊面板
        </div>
        
        <div style="margin-bottom: 10px;">
            <strong style="color: #dc3545;">📝 程式功能說明：</strong><br>
            <span style="color: #6c757d;">
                本程式會自動攔截此輸入框的加密資料，使用CURVE25519+ChaCha20-Poly1305進行解密，
                然後從解密後的JSON中提取 <code style="background: #fff3cd; padding: 2px 4px; border-radius: 3px;">name</code> 欄位的值並自動填入此輸入框。
            </span>
        </div>
        
        <div style="margin-bottom: 10px;">
            <strong style="color: #dc3545;">🔒 原始密文 (Base64)：</strong><br>
            <div id="original-ciphertext" style="background: #fff3cd; padding: 8px; border-radius: 4px; margin-top: 5px; border-left: 4px solid #ffc107; font-size: 11px; max-height: 80px; overflow-y: auto;">
                等待加密資料輸入...
            </div>
        </div>
        
        <div style="margin-bottom: 10px;">
            <strong style="color: #28a745;">🔓 解密明文 (JSON)：</strong><br>
            <div id="decrypted-plaintext" style="background: #d4edda; padding: 8px; border-radius: 4px; margin-top: 5px; border-left: 4px solid #28a745; font-size: 11px; max-height: 100px; overflow-y: auto;">
                等待解密完成...
            </div>
        </div>
        
        <div style="margin-bottom: 10px;">
            <strong style="color: #6f42c1;">📋 提取資料：</strong><br>
            <div id="extracted-data" style="background: #e2e3f3; padding: 8px; border-radius: 4px; margin-top: 5px; border-left: 4px solid #6f42c1; font-size: 11px;">
                等待資料提取...
            </div>
        </div>
        
        <div style="text-align: center; margin-top: 15px; padding-top: 10px; border-top: 1px solid #dee2e6;">
            <small style="color: #6c757d;">
                🤖 由 <strong>TWDIW Silent Decrypt</strong> Chrome 擴充套件提供
                <br>⚡ 使用 JavaScript ChaCha20-Poly1305 加密庫
            </small>
        </div>
    `;
    
    // 將面板插入到目標元素之後
    if (targetElement.parentNode) {
        targetElement.parentNode.insertBefore(infoPanel, targetElement.nextSibling);
    }
}

// 更新資訊面板
function updateInfoPanel(ciphertext = null, plaintext = null, extractedName = null) {
    const panel = document.getElementById('twdiw-crypto-info-panel');
    if (!panel) return;
    
    // 顯示面板
    panel.style.display = 'block';
    
    // 更新密文
    if (ciphertext) {
        const ciphertextElement = document.getElementById('original-ciphertext');
        if (ciphertextElement) {
            const truncated = ciphertext.length > 200 ? 
                ciphertext.substring(0, 200) + '...[截斷，總長度: ' + ciphertext.length + ' 字元]' : 
                ciphertext;
            ciphertextElement.textContent = truncated;
        }
    }
    
    // 更新明文
    if (plaintext) {
        const plaintextElement = document.getElementById('decrypted-plaintext');
        if (plaintextElement) {
            try {
                // 嘗試格式化JSON
                const jsonObj = JSON.parse(plaintext);
                plaintextElement.textContent = JSON.stringify(jsonObj, null, 2);
            } catch (e) {
                plaintextElement.textContent = plaintext;
            }
        }
    }
    
    // 更新提取資料
    if (extractedName !== null) {
        const extractedElement = document.getElementById('extracted-data');
        if (extractedElement) {
            if (extractedName) {
                extractedElement.innerHTML = `
                    從JSON中提取 <code style="background: #fff; padding: 2px 4px; border-radius: 3px; color: #6f42c1;">name</code> 欄位值: 
                    <strong style="color: #28a745;">"${extractedName}"</strong>
                    <br><small style="color: #6c757d;">✓ 已自動填入輸入框</small>
                `;
            } else {
                extractedElement.innerHTML = `
                    <span style="color: #dc3545;">❌ 未找到 name 欄位</span>
                `;
            }
        }
    }
}

function showTransformNotification(message = '✓ 資料已轉換') {
    const notification = createNotification(message, 'success');
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 2000);
}

function showErrorNotification(message) {
    const notification = createNotification(`✗ ${message}`, 'error');
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

function createNotification(message, type) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 10px 15px;
        border-radius: 5px;
        color: white;
        font-family: Arial, sans-serif;
        font-size: 14px;
        z-index: 10000;
        box-shadow: 0 2px 10px rgba(0,0,0,0.2);
        ${type === 'success' ? 'background-color: #4CAF50;' : 'background-color: #f44336;'}
    `;
    notification.textContent = message;
    return notification;
}

// 全域觀察器，避免重複創建
let globalPageObserver = null;

// 當頁面內容變更時重新檢查
function initGlobalObserver() {
    if (globalPageObserver) {
        console.log('[DEBUG] 停用舊的全域觀察器');
        globalPageObserver.disconnect();
    }
    
    console.log('[DEBUG] 啟用全域頁面觀察器');
    globalPageObserver = new MutationObserver(function(mutations) {
        debugCounters.mutationEvents++;
        
        if (debugCounters.mutationEvents % 20 === 0) {
            console.log(`[DEBUG] 全域MutationObserver 觸發 ${debugCounters.mutationEvents} 次`);
        }
        
        // 限制過度觸發
        if (debugCounters.mutationEvents > 1000) {
            console.log('[DEBUG] MutationObserver觸發過多，強制停止');
            globalPageObserver.disconnect();
            return;
        }
        
        if (settings.enabled && settings.fieldId && !targetElement) {
            const element = document.getElementById(settings.fieldId);
            if (element) {
                console.log('[DEBUG] 全域觀察器找到目標元素');
                setupFieldListener();
            }
        }
    });

    globalPageObserver.observe(document.body, {
        childList: true,
        subtree: true
    });
}

// 初始化全域觀察器
initGlobalObserver();