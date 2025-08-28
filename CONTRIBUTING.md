# 貢獻指南

感謝您有興趣為 TWDIW 靜默解密擴充套件做出貢獻！我們歡迎所有形式的貢獻，包括錯誤回報、功能建議、文件改善和程式碼提交。

## 目錄

- [行為準則](#行為準則)
- [如何貢獻](#如何貢獻)
- [開發環境設定](#開發環境設定)
- [提交指南](#提交指南)
- [程式碼風格](#程式碼風格)
- [測試要求](#測試要求)
- [文件規範](#文件規範)
- [安全注意事項](#安全注意事項)

## 行為準則

### 我們的承諾

為了營造開放和友善的環境，我們承諾：
- 尊重所有參與者
- 接受建設性的批評
- 專注於對社群最有利的事情
- 對其他社群成員表示同理心

### 不可接受的行為

- 使用性暗示的語言或圖像
- 人身攻擊或政治攻擊
- 公開或私下騷擾
- 未經許可發布他人的私人資訊

## 如何貢獻

### 回報錯誤

1. **檢查現有 Issues**：確認問題尚未被回報
2. **建立新 Issue**：使用錯誤回報模板
3. **提供詳細資訊**：
   - 環境資訊（Chrome 版本、作業系統）
   - 重現步驟
   - 預期行為與實際行為
   - 錯誤訊息或截圖
   - Console 錯誤日誌

### 建議新功能

1. **檢查現有建議**：避免重複提案
2. **建立功能請求 Issue**
3. **說明**：
   - 功能描述
   - 使用案例
   - 可能的實作方式
   - 對現有功能的影響

### 提交程式碼

1. **Fork 專案**
2. **建立功能分支**：
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. **進行修改**
4. **提交變更**：
   ```bash
   git commit -m '新增: 令人驚豔的功能'
   ```
5. **推送到分支**：
   ```bash
   git push origin feature/amazing-feature
   ```
6. **建立 Pull Request**

## 開發環境設定

### 必要工具

- Chrome 瀏覽器 88+
- Git
- 文字編輯器（推薦 VS Code）
- Node.js（選用，用於打包工具）

### 設定步驟

1. **Clone 儲存庫**：
   ```bash
   git clone https://github.com/your-username/twdiw-decrypt.git
   cd twdiw-decrypt
   ```

2. **複製設定檔**：
   ```bash
   cp config.example.js config.js
   ```

3. **載入擴充套件**：
   - 開啟 `chrome://extensions/`
   - 啟用開發人員模式
   - 載入未封裝項目

4. **開始開發**

## 提交指南

### Commit 訊息格式

我們使用約定式提交（Conventional Commits）：

```
<類型>: <簡短描述>

[選用的詳細描述]

[選用的頁腳]
```

#### 類型

- `feat`：新功能
- `fix`：錯誤修正
- `docs`：文件更新
- `style`：格式調整（不影響功能）
- `refactor`：重構（不新增功能或修正錯誤）
- `test`：新增測試
- `chore`：維護工作

#### 範例

```bash
feat: 新增多語言支援

- 支援英文、繁體中文、簡體中文
- 自動偵測瀏覽器語言
- 新增語言切換選項

Closes #123
```

### Pull Request 準則

1. **標題清晰**：簡潔說明變更內容
2. **描述完整**：
   - 變更原因
   - 實作方式
   - 測試結果
   - 相關 Issue 編號
3. **程式碼審查**：回應所有審查意見
4. **測試通過**：確保所有測試都通過

## 程式碼風格

### JavaScript 規範

```javascript
// 良好範例
function processEncryptedData(data) {
    // 驗證輸入資料
    if (!data || typeof data !== 'string') {
        throw new Error('無效的輸入資料');
    }
    
    // 執行解密
    const decrypted = performDecryption(data);
    
    // 返回結果
    return decrypted;
}

// 避免
function process(d) {
    if(!d) throw 'error';
    return decrypt(d);
}
```

### 命名規範

- **變數和函數**：使用駝峰式命名 `camelCase`
- **常數**：使用全大寫蛇形命名 `CONSTANT_NAME`
- **類別**：使用帕斯卡命名 `PascalCase`
- **檔案**：使用小寫蛇形命名 `file_name.js`

### 註解規範

```javascript
/**
 * 執行 CURVE25519 解密
 * @param {string} encryptedData - Base64 編碼的加密資料
 * @param {string} privateKey - Base64 編碼的私鑰
 * @returns {Promise<string>} 解密後的明文
 * @throws {Error} 解密失敗時拋出錯誤
 */
async function performCurve25519Decrypt(encryptedData, privateKey) {
    // 實作內容
}
```

## 測試要求

### 測試類型

1. **功能測試**：
   - 正常情況測試
   - 邊界條件測試
   - 錯誤處理測試

2. **安全測試**：
   - 輸入驗證測試
   - XSS 防護測試
   - 資料洩漏測試

3. **相容性測試**：
   - 不同 Chrome 版本
   - 不同作業系統
   - 不同網頁環境

### 測試檢查清單

- [ ] 所有現有測試通過
- [ ] 新功能有對應測試
- [ ] 測試覆蓋率達到 80%
- [ ] 無 Console 錯誤
- [ ] 效能沒有明顯下降

## 文件規範

### 程式碼文件

- 所有公開 API 都需要 JSDoc 註解
- 複雜邏輯需要內聯註解
- 更新相關的 README 章節

### 使用文件

- 新功能需要使用說明
- 更新快速開始指南
- 必要時新增範例

### 變更記錄

- 更新 CHANGELOG.md
- 遵循 Keep a Changelog 格式
- 清楚說明破壞性變更

## 安全注意事項

### 絕對禁止

- ❌ 提交真實的私鑰或密碼
- ❌ 包含任何敏感資料
- ❌ 硬編碼認證資訊
- ❌ 繞過安全檢查

### 安全最佳實踐

- ✅ 驗證所有輸入
- ✅ 使用安全的加密方法
- ✅ 遵循最小權限原則
- ✅ 定期更新相依套件

### 發現安全漏洞

如果您發現安全漏洞：
1. **不要**公開披露
2. 發送郵件至 security@example.com
3. 等待回應（通常 48 小時內）
4. 協助驗證修復

## 獲得幫助

### 資源

- [專案 Wiki](https://github.com/your-repo/wiki)
- [討論區](https://github.com/your-repo/discussions)
- [常見問題](README.md#疑難排解)

### 聯絡方式

- Issue Tracker：技術問題
- Email：一般詢問
- Discord：即時討論

## 感謝

感謝所有貢獻者讓這個專案變得更好！

### 貢獻者名單

查看 [Contributors](https://github.com/your-repo/graphs/contributors)

### 特別感謝

- sodium.js 的原作者
- Chrome Extension 社群
- 所有測試者和使用者

---

**注意**：本指南可能會更新，請定期查看最新版本。