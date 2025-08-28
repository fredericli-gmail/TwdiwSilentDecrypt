// ====================================================
// TWDIW 靜默解密擴充套件 - 設定檔範本
// ====================================================
// 請複製此檔案為 config.js 並填入您的設定值
// 注意：請勿將包含真實私鑰的 config.js 提交到版本控制

// 擴充套件設定物件
const TWDIW_CONFIG = {
    
    // ==================== 基本設定 ====================
    
    // 是否啟用擴充套件功能
    enabled: true,
    
    // 要監控的輸入欄位 ID
    // 請填入網頁上要攔截輸入的欄位 ID
    fieldId: 'your-input-field-id',  // 請替換為實際的欄位 ID
    
    // ==================== 解密設定 ====================
    
    // CURVE25519 私鑰 (Base64 格式)
    // 請在這裡貼上您的私鑰
    privateKey: 'YOUR_BASE64_PRIVATE_KEY_HERE',  // 請替換為您的私鑰
    
    // ==================== 進階設定 ====================
    
    // 觸發延遲時間（毫秒）
    // 使用者停止輸入多久後才開始處理
    triggerDelay: 500,
    
    // 是否顯示除錯訊息
    // 設定為 true 可在 Console 中看到詳細的除錯資訊
    debug: true,
    
    // 是否顯示解密資訊面板
    // 設定為 true 會在網頁上顯示解密狀態資訊
    showInfoPanel: true,
    
    // ==================== 自動填入設定 ====================
    
    // 解密後要提取的 JSON 欄位名稱
    // 解密結果如果是 JSON，會自動提取這個欄位的值填入輸入框
    extractField: 'name',  // 預設提取 'name' 欄位
    
    // 是否自動清空輸入欄位
    // 設定為 true 會在偵測到密文後立即清空欄位
    autoClearInput: true,
    
    // ==================== 安全設定 ====================
    
    // 最小輸入長度限制
    // 輸入內容少於這個長度時不會處理（避免誤觸發）
    minInputLength: 10,
    
    // 最大處理次數限制
    // 防止無限循環，超過次數後停止處理
    maxProcessCount: 100
};

// 設定驗證函數
function validateConfig() {
    const errors = [];
    
    // 檢查必要欄位
    if (!TWDIW_CONFIG.fieldId || TWDIW_CONFIG.fieldId === 'your-input-field-id') {
        errors.push('請設定目標欄位 ID (fieldId)');
    }
    
    if (!TWDIW_CONFIG.privateKey || TWDIW_CONFIG.privateKey === 'YOUR_BASE64_PRIVATE_KEY_HERE') {
        errors.push('請設定私鑰 (privateKey)');
    }
    
    // 檢查私鑰格式
    if (TWDIW_CONFIG.privateKey && !isValidBase64(TWDIW_CONFIG.privateKey)) {
        errors.push('私鑰格式不正確，請確認為有效的 Base64 字串');
    }
    
    // 如果有錯誤，在控制台顯示
    if (errors.length > 0) {
        console.error('=== TWDIW 設定檔錯誤 ===');
        errors.forEach(error => console.error(`❌ ${error}`));
        console.error('========================');
        return false;
    }
    
    if (TWDIW_CONFIG.debug) {
        console.log('=== TWDIW 設定檔載入成功 ===');
        console.log('目標欄位 ID:', TWDIW_CONFIG.fieldId);
        console.log('私鑰已設定:', TWDIW_CONFIG.privateKey ? '是' : '否');
        console.log('觸發延遲:', TWDIW_CONFIG.triggerDelay, 'ms');
        console.log('============================');
    }
    
    return true;
}

// Base64 格式驗證輔助函數
function isValidBase64(str) {
    // 移除空白和換行
    const cleaned = str.replace(/\s/g, '');
    // Base64 正則表達式
    const base64Regex = /^[A-Za-z0-9+/]*={0,2}$/;
    
    // 檢查格式
    if (!base64Regex.test(cleaned)) {
        return false;
    }
    
    // 檢查長度是否為 4 的倍數
    if (cleaned.length % 4 !== 0) {
        return false;
    }
    
    return true;
}

// 執行設定驗證
if (typeof window !== 'undefined') {
    // 在瀏覽器環境中執行驗證
    validateConfig();
}

// 匯出設定（供 content.js 使用）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TWDIW_CONFIG;
}