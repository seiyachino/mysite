# 電池冷却シミュレータ

`index.html` をブラウザで開くと動きます(ビルド不要)。

- `model.js`: 流量・圧損・冷凍サイクル・温度の計算。諸元は `DEFAULTS` と `FIX`、機器の基準圧損は `sideL` / `sideH`
- `app.js`: 回路図、操作、グラフ
- `model.test.js`: 圧力収支と熱収支の確認(`node model.test.js`)

諸元は一般的な乗用EVを想定した仮の値です。前提はページ下部の「計算の前提」にあります。
