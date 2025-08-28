# 更新日誌

此專案的所有重要變更都會記錄在此文件中。

格式基於 [Keep a Changelog](https://keepachangelog.com/zh-TW/1.0.0/)，
版本編號遵循 [Semantic Versioning](https://semver.org/lang/zh-TW/)。

## [Unreleased]

### 計畫中
- 支援更多加密演算法
- 新增單元測試和整合測試
- 支援批量解密功能
- 改善錯誤訊息的友善度

## [1.0.0] - 2025-01-01

### 新增
- 初始版本發布
- 支援 CURVE25519 + ChaCha20-Poly1305 解密
- 自動攔截並處理指定欄位的加密輸入
- 智慧 JSON 欄位提取功能
- 即時解密資訊面板顯示
- 雙重設定方式（config.js 和彈出視窗）
- 防止無限循環的保護機制
- 詳細的除錯訊息輸出
- 完整的使用文件和範例

### 安全性
- 實作輸入驗證機制
- 私鑰本地儲存，不傳輸到遠端
- 自動清除輸入欄位中的密文

### 文件
- 完整的 README.md 說明文件
- 詳細的檔案結構說明
- 測試資料和快速開始指南
- 開發指南文件

## [0.9.0] - 2024-12-20 (Beta)

### 新增
- 基本的 CURVE25519 解密功能
- 簡單的設定介面
- sodium.js ChaCha20-Poly1305 實作

### 已知問題
- 頁面可能會卡住
- 輸入事件可能無限觸發

## [0.8.0] - 2024-12-15 (Alpha)

### 新增
- 專案初始架構
- Chrome Extension Manifest V3 設定
- 基本的內容腳本框架

---

## 版本說明

### 版本編號規則
- **主版本號**：當做了不相容的 API 修改
- **次版本號**：當做了向下相容的功能性新增
- **修訂號**：當做了向下相容的問題修正

### 版本狀態
- **Alpha**：內部測試版本
- **Beta**：公開測試版本
- **Release**：正式發布版本

### 標籤說明
- `新增`：新功能
- `修改`：現有功能的變更
- `棄用`：即將移除的功能
- `移除`：已移除的功能
- `修正`：錯誤修正
- `安全性`：安全性相關更新

## 維護者

- 主要開發者：TWDIW Team
- 貢獻者：查看 [Contributors](https://github.com/your-repo/contributors)

## 相關連結

- [專案首頁](https://github.com/your-repo)
- [問題回報](https://github.com/your-repo/issues)
- [版本發布](https://github.com/your-repo/releases)