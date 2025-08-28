#!/bin/bash

# TWDIW 靜默解密擴充套件 - 打包腳本
# 用於建立可發布的擴充套件包

set -e  # 遇到錯誤立即停止

# 顏色定義
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 函數：顯示訊息
info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1"
    exit 1
}

# 檢查必要檔案
check_required_files() {
    info "檢查必要檔案..."
    
    required_files=(
        "manifest.json"
        "content.js"
        "sodium.js"
        "background.js"
        "popup.html"
        "popup.js"
        "config.example.js"
        "LICENSE"
        "README.md"
    )
    
    for file in "${required_files[@]}"; do
        if [ ! -f "$file" ]; then
            error "缺少必要檔案: $file"
        fi
    done
    
    info "✅ 所有必要檔案都存在"
}

# 檢查是否有私鑰洩漏
check_security() {
    info "執行安全檢查..."
    
    # 檢查是否有真實私鑰
    if grep -r "MC4CAQAwBQYDK2VuBCIEI" \
        --include="*.js" \
        --include="*.json" \
        --exclude="config.example.js" \
        --exclude="README.md" \
        --exclude="test_decrypt.html" \
        --exclude="CHANGELOG.md" \
        . 2>/dev/null; then
        error "發現可能的私鑰洩漏！請移除後再打包"
    fi
    
    # 檢查 config.js 是否存在
    if [ -f "config.js" ]; then
        warn "發現 config.js 檔案，打包時將使用 config.example.js"
    fi
    
    info "✅ 安全檢查通過"
}

# 建立發布目錄
create_dist() {
    info "建立發布目錄..."
    
    # 清理舊的發布目錄
    if [ -d "dist" ]; then
        rm -rf dist
    fi
    
    mkdir -p dist
    
    # 複製必要檔案
    cp manifest.json dist/
    cp content.js dist/
    cp sodium.js dist/
    cp background.js dist/
    cp popup.html dist/
    cp popup.js dist/
    cp LICENSE dist/
    cp README.md dist/
    
    # 使用範例設定檔
    cp config.example.js dist/config.js
    
    # 複製其他文件
    if [ -f "CHANGELOG.md" ]; then
        cp CHANGELOG.md dist/
    fi
    
    if [ -f "test_decrypt.html" ]; then
        cp test_decrypt.html dist/
    fi
    
    info "✅ 檔案複製完成"
}

# 建立 ZIP 檔案
create_package() {
    info "建立擴充套件包..."
    
    # 取得版本號
    VERSION=$(grep '"version"' manifest.json | sed 's/.*: "\(.*\)".*/\1/')
    FILENAME="twdiw-decrypt-extension-v${VERSION}.zip"
    
    # 建立 ZIP 檔案
    cd dist
    zip -r "../$FILENAME" . -x "*.DS_Store" "*/.git/*"
    cd ..
    
    # 計算檔案大小
    SIZE=$(ls -lh "$FILENAME" | awk '{print $5}')
    
    info "✅ 擴充套件包建立完成"
    info "📦 檔案名稱: $FILENAME"
    info "📏 檔案大小: $SIZE"
}

# 建立 CRX 檔案（選用）
create_crx() {
    info "建立 CRX 檔案（需要私鑰）..."
    
    if [ ! -f "key.pem" ]; then
        warn "未找到 key.pem，跳過 CRX 建立"
        return
    fi
    
    # 這需要 Chrome 瀏覽器
    if command -v google-chrome &> /dev/null; then
        google-chrome --pack-extension=dist --pack-extension-key=key.pem
        info "✅ CRX 檔案建立完成"
    else
        warn "未安裝 Chrome，無法建立 CRX 檔案"
    fi
}

# 驗證打包結果
validate_package() {
    info "驗證打包結果..."
    
    # 解壓縮到暫存目錄
    TEMP_DIR=$(mktemp -d)
    unzip -q "$FILENAME" -d "$TEMP_DIR"
    
    # 驗證 manifest.json
    if python3 -m json.tool "$TEMP_DIR/manifest.json" > /dev/null 2>&1; then
        info "✅ manifest.json 格式正確"
    else
        error "manifest.json 格式錯誤"
    fi
    
    # 清理暫存目錄
    rm -rf "$TEMP_DIR"
    
    info "✅ 打包驗證完成"
}

# 顯示使用說明
show_usage() {
    echo "使用方式: $0 [選項]"
    echo ""
    echo "選項:"
    echo "  -h, --help     顯示此說明訊息"
    echo "  -c, --crx      同時建立 CRX 檔案（需要 key.pem）"
    echo "  -v, --version  顯示版本資訊"
    echo ""
    echo "範例:"
    echo "  $0             建立 ZIP 擴充套件包"
    echo "  $0 --crx       建立 ZIP 和 CRX 擴充套件包"
}

# 主程式
main() {
    echo "======================================"
    echo "TWDIW 靜默解密擴充套件 - 打包工具"
    echo "======================================"
    echo ""
    
    # 解析參數
    while [[ $# -gt 0 ]]; do
        case $1 in
            -h|--help)
                show_usage
                exit 0
                ;;
            -c|--crx)
                CREATE_CRX=true
                shift
                ;;
            -v|--version)
                VERSION=$(grep '"version"' manifest.json | sed 's/.*: "\(.*\)".*/\1/')
                echo "版本: $VERSION"
                exit 0
                ;;
            *)
                error "未知選項: $1"
                ;;
        esac
    done
    
    # 執行打包流程
    check_required_files
    check_security
    create_dist
    create_package
    
    # 選擇性建立 CRX
    if [ "$CREATE_CRX" = true ]; then
        create_crx
    fi
    
    validate_package
    
    echo ""
    echo "======================================"
    info "🎉 打包完成！"
    echo "======================================"
    echo ""
    echo "下一步："
    echo "1. 測試擴充套件：在 Chrome 中載入 dist/ 目錄"
    echo "2. 發布到 Chrome Web Store：上傳 $FILENAME"
    echo "3. 發布到 GitHub：建立 Release 並附加 $FILENAME"
}

# 執行主程式
main "$@"