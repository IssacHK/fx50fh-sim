# fx-50FH II 模擬器

CASIO fx-50FH II 網上模擬器（非官方）。程式編寫／執行、複數、SD/REG 統計、40 科學常數、
WebCal 程式貼上即用，連 a=1000 / b=i 解碼器。

## 本機行

```bash
npm install
npm run dev
```

## 部署上 Vercel

方法一（最快，唔使 git）：

```bash
npm i -g vercel
vercel        # 第一次會問你 project 名，一路 Enter 就得
vercel --prod # 上正式線
```

方法二：推上 GitHub，喺 Vercel 網站 Import Project，framework 揀 Vite，其餘預設。

## 檔案

- `sim.jsx` — 成個模擬器（引擎 + UI，單檔）
- `entry.jsx` — React 掛載點
- `index.html` — 外殼，Tailwind 用 CDN
- `vite.config.js` / `package.json` — build 設定

## 已支援

COMP／CMPLX／SD／REG；7 個記憶 A B C D X Y M + Ans；程式全套
（`?→` `◢` `:` `Lbl`/`Goto`、`⇒` 連鎖、`While`/`WhileEnd`、`If`/`Then`/`Else`/`IfEnd`、
`For`/`To`/`Step`/`Next`、`Break`、`= ≠ > ≥ < ≤`）；統計暫存器
（`DT`、`FreqOn`/`FreqOff`、`Σx Σy Σx² Σy² Σxy maxX maxY minX minY n`）；
分數 a b/c 同 d/c；`x⁻¹ x² x³ √ ³√ ˣ√ ^ x!`；`nPr nCr`；三角連反連 hyp；
`ln`、`log`（可自訂底）、`10ˣ eˣ e π`；EXP；%；°′″；`Pol(`/`Rec(`（結果存 X、Y）；
`Rnd` `Ran#`；Fix/Sci/Norm；Deg/Rad/Gra；40 個科學常數；Re⇔Im；WebCal 貼上清潔器；
byte 估算（對 680 bytes 上限）。

## 未支援

BASE-N、REG 回歸系數（a b r x̂ ŷ）、FMLA 內置公式庫、ENG 顯示。

## 出處

程式規格同 C1 行列式程式參考 WebCal 計數機網站 <https://webcal.freetzi.com/casio.fx-50FH/>。
原站文章內容冇複製過嚟。本站與 CASIO 及香港考評局無關。byte 數係估算，考前請上真機驗。
