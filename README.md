# TWDIW 靜默解密擴充套件

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Chrome](https://img.shields.io/badge/Chrome-88%2B-yellow)
![Manifest](https://img.shields.io/badge/Manifest-V3-orange)
![Security](https://img.shields.io/badge/security-CURVE25519-red)
![Build](https://img.shields.io/github/actions/workflow/status/your-repo/twdiw-decrypt/ci.yml?branch=main)

> ⚠️ **安全警告**：本專案包含加密解密功能，請確保：
> - **絕對不要**將真實私鑰提交到公開儲存庫
> - **務必使用** `config.example.js` 作為範本，將真實設定保存在 `config.js`
> - **定期更換**金鑰對，確保安全性
> - **僅在受信任**的環境中使用此擴充套件

## 專案簡介

此 Chrome 擴充套件專為處理特定的加密欄位輸入而設計，能夠自動攔截使用者在指定欄位的輸入，執行 CURVE25519 + ChaCha20-Poly1305 解密，並將解密後的 JSON 資料中的特定欄位值自動填入原輸入框。

## 功能特色

- 🔐 **CURVE25519 橢圓曲線解密**: 使用 X25519 進行 ECDH 金鑰交換
- 🛡️ **ChaCha20-Poly1305 認證加密**: 確保資料完整性和機密性
- 🎯 **智慧欄位偵測**: 自動偵測指定欄位並攔截輸入
- 📋 **自動資料提取**: 解密後自動提取 JSON 中的 name 欄位
- 🖥️ **即時資訊顯示**: 提供詳細的加密/解密過程資訊
- 🚫 **輸入後清除**: 保護原始加密資料不被留存

## 加密解密流程

### 加密端流程 (Java)
```
明文資料 → JSON格式 → ChaCha20-Poly1305加密 → Base64編碼 → 最終密文
```

1. **資料準備**: 將資料組織成 JSON 格式
   ```json
   {
     "totp": "171793",
     "phone": "951", 
     "hmac": "Cz3qAzvggnrjsDyDyOal3tUe4aZMEzZ7Tu7JXO2fb5I=",
     "name": "李長恩"
   }
   ```

2. **金鑰交換**: 
   - 生成臨時 X25519 金鑰對
   - 使用接收方公鑰執行 ECDH 金鑰交換
   - 透過 SHA-256 衍生對稱金鑰

3. **對稱加密**:
   - 使用 ChaCha20-Poly1305 AEAD 加密 JSON 資料
   - 生成 12 位元組隨機 nonce
   - 產生認證標籤確保資料完整性

4. **資料封裝**:
   ```
   [4字節公鑰長度][臨時公鑰][12字節nonce][密文+認證標籤]
   ```

5. **Base64 編碼**: 將二進位資料轉換為可傳輸的文字格式

### 解密端流程 (JavaScript)
```
Base64密文 → 二進位解碼 → 資料分離 → ECDH金鑰交換 → ChaCha20-Poly1305解密 → JSON解析 → 欄位提取
```

1. **輸入攔截**: 監聽指定欄位的使用者輸入
2. **Base64 解碼**: 將文字格式轉換回二進位資料
3. **資料分離**: 
   - 提取臨時公鑰長度 (4 字節)
   - 提取臨時公鑰
   - 提取 nonce (12 字節)  
   - 提取密文和認證標籤
4. **金鑰重建**: 使用私鑰與臨時公鑰執行 ECDH 重建共享密鑰
5. **對稱解密**: 使用 ChaCha20-Poly1305 解密資料
6. **JSON 解析**: 將明文轉換為 JavaScript 物件
7. **欄位填入**: 提取 name 欄位值並填入原輸入框

## 安裝步驟

### 1. 下載專案
```bash
git clone <repository-url>
cd TwdiwSilentDecrypt
```

### 2. 載入擴充套件
1. 開啟 Chrome 瀏覽器
2. 前往 `chrome://extensions/`
3. 開啟右上角的「開發人員模式」
4. 點擊「載入未封裝項目」
5. 選擇專案資料夾

### 3. 設定擴充套件

#### 方法一：使用 config.js 設定檔（推薦）
1. 開啟專案資料夾中的 `config.js` 檔案
2. 修改以下設定：
   ```javascript
   // 要監控的輸入欄位 ID
   fieldId: 'your-input-field-id',
   
   // CURVE25519 私鑰 (Base64 格式)
   privateKey: 'your-base64-private-key',
   ```
3. 儲存檔案後，重新載入擴充套件

#### 方法二：使用彈出視窗介面
1. 點擊擴充套件圖示開啟設定面板
2. 填入目標欄位的 HTML ID
3. 輸入你的 CURVE25519 私鑰 (PKCS8 格式)
4. 點擊「儲存設定」

> **注意**：如果同時設定了 config.js 和彈出視窗，會優先使用 config.js 的設定

## 快速開始 - 測試範例

### 測試資料
以下是一組**僅供測試用途**的資料，可以立即使用來驗證擴充套件功能：

> ⚠️ **注意**：以下私鑰僅供測試使用，請勿用於生產環境

| 項目 | 值 |
|------|-----|
| **測試私鑰** | `MC4CAQAwBQYDK2VuBCIEIL8zMrOFu+sb8J3pWKneuHaV2/k6cF+a/RXRyEzxvMbW` |
| **測試密文** | `AAAALDAqMAUGAytlbgMhABQjzqVmjnXIAol8kFI3hvi5eeEU+VDaQE3oYSUdcpUaCYp0vGzePJRbKqWcnEmxF2LgZwsmK6qe/sXNs3Rz1dhRaStKHdxzKiGOwH03+ABOVmq7GZWDm5cOkbiqsfpJdxN92ZF/LzIQC8hoFy1O` |
| **目標欄位ID** | `nameInput` |
| **預期解密結果** | 包含 name 欄位的 JSON |

### 快速設定步驟

#### 步驟 1：設定 config.js
1. 複製 `config.example.js` 為 `config.js`
2. 修改以下設定：
```javascript
const TWDIW_CONFIG = {
    enabled: true,
    fieldId: 'nameInput',  // 設定目標欄位 ID
    privateKey: '您的私鑰',  // 貼上私鑰（測試可用上方提供的測試私鑰）
    triggerDelay: 500,
    // ... 其他設定保持預設即可
};
```

#### 步驟 2：載入擴充套件
1. 開啟 Chrome 瀏覽器，前往 `chrome://extensions/`
2. 開啟「開發人員模式」
3. 點擊「載入未封裝項目」，選擇 `TwdiwSilentDecrypt` 資料夾
4. 確認擴充套件已成功載入

#### 步驟 3：測試解密功能

**方法一：使用專案內的測試頁面**
1. 在瀏覽器開啟 `/index.html`（專案根目錄的測試頁面）
2. 頁面會顯示一個姓名輸入欄位（ID 為 `nameInput`）
3. 將測試密文貼入輸入框：
   ```
   AAAALDAqMAUGAytlbgMhABQjzqVmjnXIAol8kFI3hvi5eeEU+VDaQE3oYSUdcpUaCYp0vGzePJRbKqWcnEmxF2LgZwsmK6qe/sXNs3Rz1dhRaStKHdxzKiGOwH03+ABOVmq7GZWDm5cOkbiqsfpJdxN92ZF/LzIQC8hoFy1O
   ```
4. 擴充套件會自動：
   - 攔截輸入的密文
   - 執行 CURVE25519 解密
   - 提取 JSON 中的 name 欄位
   - 將解密後的姓名填入輸入框

**方法二：在任何網頁測試**
1. 找任何有 `<input id="nameInput">` 的網頁
2. 或在瀏覽器 Console 執行以下程式碼建立測試欄位：
   ```javascript
   // 在任何網頁的 Console 中執行
   var input = document.createElement('input');
   input.id = 'nameInput';
   input.type = 'text';
   input.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:400px;height:40px;font-size:16px;padding:10px;border:2px solid #667eea;border-radius:5px;z-index:9999';
   input.placeholder = '貼上密文測試解密';
   document.body.appendChild(input);
   ```
3. 貼上測試密文即可看到解密效果

### 預期結果
當貼上密文後，你應該會看到：
1. 輸入框短暫清空（攔截密文）
2. 顯示「正在處理資料...」提示
3. 輸入框自動填入解密後的姓名
4. 輸入框下方顯示詳細的解密資訊面板

### 驗證成功的標誌
- ✅ Console 顯示「[CONFIG] 使用 config.js 中的設定」
- ✅ Console 顯示「[DEBUG] 開始執行 CURVE25519 解密」
- ✅ 輸入框顯示解密後的姓名
- ✅ 資訊面板顯示完整的解密過程

## 使用方式

### 基本操作
1. 開啟包含目標輸入欄位的網頁
2. 確保擴充套件已正確設定欄位 ID
3. 在目標欄位中貼上 Base64 編碼的密文
4. 擴充套件將自動：
   - 攔截並清除原始輸入
   - 執行解密處理
   - 提取 name 欄位值
   - 將 name 值填入原輸入框
   - 在輸入框下方顯示詳細資訊

### 資訊面板說明
解密完成後，輸入框下方會顯示資訊面板：
- **原始密文**: 顯示被攔截的 Base64 密文
- **解密明文**: 顯示完整的 JSON 明文
- **提取值**: 顯示填入輸入框的 name 欄位值
- **說明文字**: 解釋目前程式的處理邏輯

## 設定參數

### config.js 設定檔說明
```javascript
const TWDIW_CONFIG = {
    // 基本設定
    enabled: true,              // 是否啟用擴充套件
    fieldId: '',                // 目標欄位 ID（必填）
    privateKey: '',             // CURVE25519 私鑰（必填）
    
    // 進階設定
    triggerDelay: 500,          // 觸發延遲（毫秒）
    debug: true,                // 顯示除錯訊息
    showInfoPanel: true,        // 顯示資訊面板
    
    // 自動填入設定
    extractField: 'name',       // 要提取的 JSON 欄位
    autoClearInput: true,       // 自動清空輸入
    
    // 安全設定
    minInputLength: 10,         // 最小輸入長度
    maxProcessCount: 100        // 最大處理次數
};
```

### 必要設定
- **fieldId**: 目標輸入欄位的 HTML ID 屬性
- **privateKey**: CURVE25519 私鑰 (PKCS8 Base64 格式)

### 可選設定  
- **triggerDelay**: 輸入後延遲處理時間（預設 500ms）
- **debug**: 是否在 Console 顯示除錯訊息
- **extractField**: 解密後要提取的 JSON 欄位名稱（預設 'name'）

## 技術規格

### 支援的演算法
- **金鑰交換**: X25519 (CURVE25519)
- **對稱加密**: ChaCha20-Poly1305 AEAD
- **金鑰衍生**: SHA-256 KDF
- **資料編碼**: Base64

### 瀏覽器需求
- Chrome 88+ (支援 Web Crypto API X25519)
- 支援 Manifest V3 擴充套件

### 相容性
- ✅ Chrome 88+
- ✅ Edge 88+
- ❌ Firefox (X25519 支援有限)
- ❌ Safari (Web Crypto API 支援不完整)

## 檔案結構與說明

```
TwdiwSilentDecrypt/
├── manifest.json          # Chrome 擴充套件核心設定檔
├── config.js              # 使用者設定檔（可編輯）
├── content.js             # 主要內容腳本
├── sodium.js              # ChaCha20-Poly1305 加密演算法實作
├── popup.html             # 彈出視窗介面 HTML
├── popup.js               # 彈出視窗邏輯處理
├── background.js          # 背景服務腳本
├── test_decrypt.html      # 獨立測試頁面
├── DEVELOPMENT.md         # 開發指南文件
└── README.md              # 本說明文件
```

### 檔案詳細說明

#### 核心設定檔

**manifest.json**
- **用途**：Chrome 擴充套件的主要設定檔，定義擴充套件的基本資訊和權限
- **主要功能**：
  - 定義擴充套件名稱、版本、描述
  - 設定所需權限（activeTab, storage, scripting）
  - 指定內容腳本載入順序（config.js → sodium.js → content.js）
  - 設定彈出視窗和背景服務
  - 定義可存取資源（web_accessible_resources）

**config.js**
- **用途**：集中管理所有使用者可調整的設定參數
- **主要設定項**：
  - `fieldId`：要監控的輸入欄位 ID
  - `privateKey`：CURVE25519 私鑰（Base64 格式）
  - `enabled`：是否啟用擴充套件
  - `triggerDelay`：觸發處理的延遲時間
  - `debug`：是否顯示除錯訊息
  - `extractField`：要從 JSON 提取的欄位名稱
- **使用方式**：直接編輯此檔案即可調整設定，無需透過介面

#### 內容處理腳本

**content.js**
- **用途**：擴充套件的核心邏輯處理，在網頁上執行
- **主要功能**：
  - 監聽指定欄位的輸入事件（input、paste）
  - 攔截使用者輸入的密文
  - 呼叫解密函數處理 Base64 密文
  - 解析解密後的 JSON 資料
  - 自動填入 name 欄位到輸入框
  - 顯示解密資訊面板
  - 防止輸入事件無限循環的保護機制
- **關鍵函數**：
  - `setupFieldListener()`：設定欄位監聽器
  - `handleInput()`/`handlePaste()`：處理輸入事件
  - `processInput()`：主要處理邏輯
  - `performCurve25519Decrypt()`：執行 CURVE25519 解密

**sodium.js**
- **用途**：提供 ChaCha20-Poly1305 AEAD 加密演算法的 JavaScript 實作
- **主要功能**：
  - ChaCha20 串流加密實作
  - Poly1305 MAC 認證碼計算
  - AEAD（認證加密）解密功能
- **關鍵類別**：
  - `ChaCha20`：ChaCha20 加密演算法
  - `Poly1305`：Poly1305 MAC 演算法
  - `ChaCha20Poly1305`：組合的 AEAD 實作
- **為何需要**：Chrome 138 之前對 ChaCha20-Poly1305 的原生支援有限

#### 使用者介面

**popup.html**
- **用途**：擴充套件的設定介面 HTML 結構
- **介面元素**：
  - 啟用/停用開關
  - 目標欄位 ID 輸入框（使用 config.js 時自動禁用）
  - 私鑰輸入區域（使用 config.js 時自動禁用）
  - 觸發延遲設定
  - 儲存按鈕和測試按鈕
  - 狀態訊息顯示區
- **特色**：簡潔的 Material Design 風格介面

**popup.js**
- **用途**：處理彈出視窗的互動邏輯
- **主要功能**：
  - 載入並顯示當前設定（優先從 config.js）
  - 儲存使用者設定到 chrome.storage
  - 驗證輸入資料的有效性
  - 通知所有分頁更新設定
  - 顯示操作狀態訊息
- **設定優先順序**：config.js > chrome.storage

#### 背景服務

**background.js**
- **用途**：在背景執行的服務腳本，管理擴充套件生命週期
- **主要功能**：
  - 擴充套件安裝時初始化預設設定
  - 處理來自內容腳本的訊息
  - 當分頁更新時重新注入內容腳本
  - 跨分頁的設定同步
- **事件處理**：
  - `chrome.runtime.onInstalled`：安裝時初始化
  - `chrome.runtime.onMessage`：訊息通訊
  - `chrome.tabs.onUpdated`：分頁更新時重注入

#### 測試與文件

**test_decrypt.html**
- **用途**：獨立的解密功能測試頁面
- **主要功能**：
  - 提供獨立測試環境（不依賴擴充套件）
  - 包含測試用的輸入欄位
  - 載入 sodium.js 進行解密測試
  - 顯示解密過程的詳細資訊
- **使用場景**：開發除錯、功能驗證、問題診斷

### 檔案載入順序

1. **manifest.json** 定義載入規則
2. **config.js** 首先載入（提供設定）
3. **sodium.js** 第二載入（提供加密函數）
4. **content.js** 最後載入（使用前兩者）
5. **background.js** 獨立在背景執行
6. **popup.html/js** 使用者點擊時載入

### 資料流程

```
使用者輸入密文
    ↓
content.js 攔截
    ↓
讀取 config.js 設定
    ↓
使用 sodium.js 解密
    ↓
提取 JSON name 欄位
    ↓
填入輸入框
```

## 安全考量

### 資料保護
- 原始密文在解密後立即從輸入欄位清除
- 私鑰儲存在瀏覽器本地，不會傳輸到遠端
- 解密過程完全在本地執行，無網路傳輸

### 金鑰管理
- 請妥善保管你的 CURVE25519 私鑰
- 建議定期更換金鑰對
- 不要在不信任的環境中使用此擴充套件

### 使用限制
- 僅適用於指定的加密格式和流程
- 需要對應的 Java 端加密實作
- 不支援其他加密演算法

## 疑難排解

### 常見問題

**Q: 解密失敗，顯示「私鑰匯入失敗」**
A: 確認私鑰格式為 PKCS8 Base64 編碼，且沒有包含 PEM 標頭

**Q: 網頁卡住或無回應**  
A: 檢查瀏覽器 Console 是否有錯誤訊息，重新載入擴充套件

**Q: 找不到 name 欄位**
A: 確認解密後的 JSON 格式正確，且包含 name 屬性

**Q: 輸入被立即清除但沒有填入解密值**
A: 檢查 Console 除錯訊息，確認欄位 ID 設定正確

**Q: 擴充套件沒有反應**
A: 
1. 確認 config.js 中的 `enabled: true`
2. 確認 `fieldId` 與網頁上的 input ID 相符
3. 檢查 Console 是否有「[CONFIG] 使用 config.js 中的設定」訊息
4. 重新載入擴充套件（chrome://extensions/ → 重新載入）

**Q: 如何確認私鑰和密文是否匹配？**
A: 使用提供的測試資料（私鑰和密文）進行測試，如果能成功解密，表示擴充套件運作正常

### 除錯模式
開啟 Chrome 開發者工具 Console 查看詳細除錯訊息：
- 輸入攔截狀態
- 解密過程各階段結果  
- 錯誤訊息和堆疊追蹤
- 效能監控資訊

## 開發資訊

### 測試
專案包含獨立測試頁面 `test_decrypt.html`，可在瀏覽器中直接測試解密功能：
```bash
open test_decrypt.html
```

### 除錯
內建詳細的 Console 除錯輸出，包括：
- 事件觸發計數
- 解密過程追蹤
- 錯誤詳細資訊
- 效能監控

### 版本歷史
- v1.0: 基礎 CURVE25519 解密功能
- v1.1: 新增資訊面板和使用者體驗改善
- v1.2: 修正頁面卡住問題和輸入過濾邏輯

## 授權條款

本專案僅供學習和內部使用，請勿用於商業目的或惡意用途。

## 聯絡資訊

如有問題或建議，請透過專案 Issue 回報。

## 版本資訊

**當前版本**：1.0.0  
**最後更新**：2025 年 1 月

### 版本歷史
- v1.0.0 - 初始版本，支援 CURVE25519 + ChaCha20-Poly1305 解密

## 授權條款

本專案採用 [MIT License](LICENSE) 授權

## 貢獻指南

歡迎提交 Issue 和 Pull Request！請遵循以下原則：
1. 確保程式碼包含充分的註解
2. 遵循現有的程式碼風格
3. 提交前進行完整測試
4. 不要包含任何私鑰或敏感資訊

## 安全政策

如發現安全漏洞，請透過私人管道聯繫維護者，避免公開披露。

## 免責聲明

本工具僅供學習和內部使用，使用者需自行承擔使用風險。作者不對因使用本工具造成的任何損失負責。

---

**⚠️ 重要提醒**: 此工具處理敏感的加密資料，請確保在安全的環境中使用，並妥善保管相關金鑰。