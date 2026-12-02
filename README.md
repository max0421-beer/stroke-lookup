# 筆劃輸入查詢（Bihua Stroke Lookup PWA）

繁體中文介面的離線筆畫輸入法查詢工具：輸入繁/簡中文，顯示 **iPhone 筆畫鍵盤** 與 **Gboard 筆畫鍵盤** 的鍵序、數字碼（1–5）與筆數；支援安裝到主畫面（PWA）。

## 本地執行

```bash
npm install
npm run data    # 從 rime-stroke 下載並生成分片 JSON（已提交則可略過）
npm run dev     # http://127.0.0.1:4317
npm run build && npm run preview
npm test
```

## 資料來源與授權

- [rime-stroke](https://github.com/rime/rime-stroke) `stroke.dict.yaml`（h/s/p/n/z → 橫豎撇點折）
- 字典註記：主碼來源 CNS11643 全字庫；附碼與擴充見上游 README
- 請在上游 repo 查閱 Rime 方案及資料授權條款

## 鍵盤對照

| 數字 | 筆畫 | iPhone | Gboard |
|------|------|--------|--------|
| 1 | 橫 | 一 | 一 |
| 2 | 豎 | 丨 | 丨 |
| 3 | 撇 | 丿 | 丿 |
| 4 | 點 | 丶 | 丶 |
| 5 | 折 | 乛 | 乛（通配 * 兩平台皆有） |

兩平台五鍵 1–5 字形一致；較舊版 iOS 曾以 **ㄥ** 表示折筆，現版 iOS 與 Gboard 皆為 **乛**。

### 門部筆畫序

rime 將「門」編為 **25112511**，實機筆畫鍵盤（iPhone、Gboard）為 **51122511**。對 Unicode 部首 169（門）及同系的 聞、悶、問 等字，查詢結果會把鍵盤序列在第一位，rime 原序仍列為備選變體。

## 限制

- 同一字多筆畫序列時會列出多個變體（如 必、我）
- 筆順以字典為準，未必與所有地區教材一致
- 罕用字可能無資料