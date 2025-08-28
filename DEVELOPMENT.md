# 開發指南

本文件提供 TWDIW 靜默解密擴充套件的技術架構和開發指引。

## 專案概述

這是一個 Chrome 擴充套件，專為處理特定的加密欄位輸入而設計。主要功能是自動攔截使用者在指定欄位的輸入，執行 CURVE25519 + ChaCha20-Poly1305 解密，並將解密後的 JSON 資料中的特定欄位值自動填入原輸入框。

## 技術架構

### 核心元件
- **manifest.json**: 擴充套件的核心配置檔案，載入 sodium.js 和 content.js
- **background.js**: 背景服務工作者，負責設定管理和跨分頁通訊
- **content.js**: 主要內容腳本，處理輸入攔截、CURVE25519解密和欄位填入邏輯
- **sodium.js**: 自製的 ChaCha20-Poly1305 JavaScript 實作庫
- **popup.html/popup.js**: 設定介面，管理私鑰和欄位ID配置
- **test_decrypt.html**: 獨立的解密測試頁面

### 加密解密流程
1. **輸入攔截**: content.js 監聽指定欄位的輸入和貼上事件
2. **資料分離**: 從 Base64 密文中提取公鑰長度、臨時公鑰、nonce 和密文
3. **金鑰交換**: 使用私鑰與臨時公鑰執行 X25519 ECDH 金鑰交換
4. **金鑰衍生**: 透過 SHA-256 從共享密鑰衍生 ChaCha20 對稱金鑰
5. **解密**: 使用 sodium.js 的 ChaCha20-Poly1305 解密密文
6. **JSON 解析**: 將明文解析為 JSON 並提取 name 欄位
7. **欄位填入**: 將 name 值填入原輸入框並顯示資訊面板

## 開發環境設定

### 載入和測試擴充套件
1. 開啟Chrome瀏覽器，進入 `chrome://extensions/`
2. 開啟「開發人員模式」
3. 點選「載入未封裝項目」，選擇此專案資料夾
4. 修改程式碼後，點選「重新載入」按鈕更新擴充套件

### 獨立解密測試
```bash
open test_decrypt.html
```
在瀏覽器中直接測試解密功能，不依賴擴充套件環境

### 除錯方法
- **背景腳本除錯**: 在 `chrome://extensions/` 中點選「檢查檢視畫面」→「背景頁面」
- **內容腳本除錯**: 在目標網頁中按F12開啟開發者工具的主控台，查看詳細的除錯計數器和解密過程
- **彈出視窗除錯**: 在彈出視窗上按右鍵選擇「檢查」

## 重要技術細節

### 加密技術實作
- **CURVE25519 金鑰交換**: 使用 Web Crypto API 的 X25519 實作 ECDH
- **ChaCha20-Poly1305 AEAD**: 自製 JavaScript 實作，因 Chrome 138 對此演算法支援有限
- **金鑰格式**: 支援 PKCS8 和 raw 格式的私鑰匯入
- **資料格式**: `[4字節公鑰長度][臨時公鑰][12字節nonce][密文+認證標籤]`

### 效能和穩定性
- 實作除錯計數器防止無限循環 (inputEvents > 100, mutationEvents > 100)
- 使用 `justSetValue` 標記避免事件循環觸發
- MutationObserver 限制最大觸發次數 (50次) 避免頁面卡住
- 定期重置除錯計數器 (每30秒) 避免無限累積

### 輸入處理邏輯
- 最小輸入長度檢查 (10字符) 過濾無效輸入
- Base64 格式初步驗證
- 支援貼上事件的剪貼簿API存取
- 自動移除網頁原生的 maxlength 限制

### 瀏覽器相容性需求
- Chrome 88+ (X25519 Web Crypto API 支援)
- Manifest V3 擴充套件規範
- 不支援 Firefox (X25519 支援有限)

## 關鍵函數說明

### content.js 主要函數
- `performCurve25519Decrypt(encryptedData)`: 主解密流程，處理完整的 ECDH + ChaCha20-Poly1305 解密
- `importPrivateKey(privateKeyBase64)`: 匯入 PKCS8 或 raw 格式的私鑰
- `performECDH(privateKey, publicKey)`: 執行 X25519 金鑰交換
- `handleInput(event)` / `handlePaste(event)`: 輸入事件處理，包含防循環邏輯
- `processInput(element)`: 核心處理邏輯，執行解密並填入結果
- `updateInfoPanel()`: 更新解密資訊顯示面板

### sodium.js 核心類別
- `ChaCha20`: ChaCha20 串流加密實作
- `Poly1305`: Poly1305 認證碼實作 (簡化版)
- `ChaCha20Poly1305`: AEAD 解密的主要介面

## 常見問題處理

### 解密失敗診斷
1. 檢查私鑰格式是否正確 (PKCS8 Base64)
2. 確認密文長度足夠 (最少需要4+32+12+16=64字節)
3. 查看 Console 除錯輸出的詳細錯誤資訊
4. 使用 `test_decrypt.html` 驗證解密邏輯

### 效能問題處理
1. 檢查除錯計數器是否觸發上限保護
2. 確認 MutationObserver 沒有無限觸發
3. 查看 `justSetValue` 標記是否正確設定

## 程式碼風格
- 所有註解使用繁體中文並符合台灣地區用語
- Console 輸出使用 `[DEBUG]` 前綴標記除錯訊息
- 錯誤處理提供詳細的中文說明
- 遵循 JavaScript 標準編碼規範