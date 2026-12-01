/* fx-50FH II home page: the calculator, its four program slots, and one-tap loading of this site's programs.
   The maths lives in engine.js (window.FX). */
(() => {
  'use strict';
  const FX = window.FX;
  const C = FX.C;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = (...a) => a.join('\n');
  const MAXSTEPS = 680;
  const STORE = 'fx50fh.home.v1';

  // ---------- this site's programs ----------
  const TRI_IN = (v, i) => ['頂點 A：(x, y) 入做 x + yi，i 係 ENG', '頂點 B', '頂點 C'][i] || '';
  const TRI_HOW = 'A? B? C? 入三個頂點，每點 (x, y) 入做 x + yi（i 係 ENG，例如 (4, −3) 撳 4 − 3 ENG）。出嘅點都係 x + yi：畫面先出 x，角落見到 R⇔I 就撳 SHIFT EXE 睇 y。';
  const TRI_ERR = '三點共線或者有兩點重複，唔係三角形。';
  const M2 = new Set(['elim', 'det', 'deriv']); // cards shown under M2; everything else is Core
  const LIB = [
    {
      id: 'locus', card: 'locus', name: '軌跡', mode: 'COMP', page: '/locus/',
      short: '與兩點、或者與兩條直線等距嘅點，出 y = mx + c。',
      how: 'M? 入 0：與兩點等距，跟住入 x₁、y₁、x₂、y₂。入 1：與兩條直線等距，兩條線先寫成 ax + by + c = 0，再入 a₁、b₁、c₁、a₂、b₂、c₂。出 m 同 c，答案係 y = mx + c。',
      text: L('Norm 1:', '?→M:', '?→A:', '?→B:', '?→C:', '?→D:', 'M=0⇒Goto 1:', '?→X:', '?→Y:', '√((A²+B²)÷(D²+X²→M:', 'AX=BD⇒−B÷X→M:', 'Lbl 2:', '−M→M:',
        '−(A+MD)÷(B+MX◢', '−(C+MY)÷(B+MX◢', 'AX=BD⇒Goto 9:', '0>M⇒Goto 2:', 'Goto 9:', 'Lbl 1:', '(A−C)÷(D−B◢', '(B+D−Ans(A+C))÷2:', 'Lbl 9'),
      ex: { q: '與 (0, 0) 同 (4, 2) 等距嘅點', ins: ['0', '0', '0', '4', '2'], out: '出 −2、5，即係 y = −2x + 5。' },
      inLabel: (v, i) => i === 0 ? '0 = 與兩點等距，1 = 與兩條直線等距'
        : v[0] === 0 ? ['第一點 x₁', '第一點 y₁', '第二點 x₂', '第二點 y₂'][i - 1] || ''
        : ['第一條線 a₁x + b₁y + c₁ = 0 嘅 a₁', '第一條線嘅 b₁', '第一條線嘅 c₁', '第二條線 a₂x + b₂y + c₂ = 0 嘅 a₂', '第二條線嘅 b₂', '第二條線嘅 c₂'][i - 1] || '',
      outLabel: (v, j, end) => v[0] === 0 ? (end ? 'c，答案係 y = mx + c' : 'm（斜率）')
        : end ? '程式完，兩線模式呢個數唔使理' : ['m（第一條）', 'c（第一條）', 'm（第二條）', 'c（第二條）'][j] || '',
      err: '答案有直企線 x = h，要自己計，睇教學頁「出事點算」。',
    },
    {
      id: 'elim', card: 'elim', name: '消元', mode: 'CMPLX', page: '/elim/',
      short: '三元一次方程組消元成三角形，出最底行 (z 係數) z = 右邊。',
      how: '三元一次方程組消元，第 1 條方程 x 係數要係 1。第 1 條入 y、z 係數同右邊；第 2、3 條逐個入 x、y、z 係數同右邊。計數機一共出 8 個數：第 2 行新 y、z、右邊；第 3 行新 y、z；第 6 個係最底行 z 係數；之後第 3 行新右邊；最後係最底行右邊。最底行就係 (z 係數) z = 右邊。',
      text: L('?→B:', '?→C:', '?→D:', '?→X:', '?→Y:', 'Y−XB→Y◢', '?→M:', 'M−XC→M◢', '?→A:', 'A−XD→A◢', '?→X:', 'XB:', '?→B:', 'B−Ans→B◢',
        'XC:', '?→C:', 'C−Ans◢', 'YAns−BM◢', 'XD:', '?→D:', 'D−Ans◢', 'YAns−BA'),
      ex: { q: 'x + 2y + z = 4、3x − y + 2z = −1、2x + y − z = 5', ins: ['2', '1', '4', '3', '−1', '2', '−1', '2', '1', '−1', '5'], out: '第 6 個出 18、第 8 個出 −18，即最底行 18z = −18，z = −1。' },
      inLabel: (v, i) => ['第 1 條 y 係數（第 1 條 x 係數要係 1）', '第 1 條 z 係數', '第 1 條右邊', '第 2 條 x 係數', '第 2 條 y 係數', '第 2 條 z 係數', '第 2 條右邊',
        '第 3 條 x 係數', '第 3 條 y 係數', '第 3 條 z 係數', '第 3 條右邊'][i] || '',
      outLabel: (v, j, end) => end ? '最底行右邊' : ['第 2 行新 y 係數', '第 2 行新 z 係數', '第 2 行新右邊', '第 3 行新 y 係數', '第 3 行新 z 係數', '最底行 z 係數', '第 3 行新右邊'][j] || '',
      err: '檢查吓入咗嘅數。',
    },
    {
      id: 'det', card: 'det', name: '行列式＋向量積', mode: 'COMP', page: '/elim/',
      short: '入兩行出向量積 a × b；再入第三行出 3×3 行列式。',
      how: '先入第 1 行 a 同第 2 行 b（各 3 個數），出 a × b 三個分量；只想要向量積就撳 AC。想要行列式就撳 EXE 繼續，再入第 3 行 c 嘅 3 個數，最後出行列式 = c · (a × b)。',
      text: L('?→A:', '?→B:', '?→C:', '?→D:', '?→X:', '?→Y:', 'BY−XC◢', 'CD−AY◢', 'AX−BD◢', '?→M:', 'BYM−MXC:', '?→M:', 'Ans+DMC−MYA:', '?→M:', 'Ans+AXM−MDB'),
      ex: { q: 'a = (1, 2, 3)、b = (4, 5, 6)，第三行 (7, 8, 10)', ins: ['1', '2', '3', '4', '5', '6', '7', '8', '10'], out: '出 −3、6、−3（即 a × b），再出 −3（行列式）。' },
      inLabel: (v, i) => ['第 1 行 a₁', '第 1 行 a₂', '第 1 行 a₃', '第 2 行 b₁', '第 2 行 b₂', '第 2 行 b₃', '第 3 行 c₁', '第 3 行 c₂', '第 3 行 c₃'][i] || '',
      outLabel: (v, j, end) => end ? '行列式 = c · (a × b)' : ['a × b 第 1 個分量', 'a × b 第 2 個分量', 'a × b 第 3 個分量'][j] || '',
      err: '檢查吓入咗嘅數。',
    },
    {
      id: 'poly', card: 'poly', name: '多項式除法＋二次／三次方程', mode: 'COMP', page: '/poly/',
      short: '四次或以下除以一次或二次式；解二次方程同出頂點；解三次方程。',
      how: '先入被除式 5 個係數（x⁴、x³、x²、x、常數，冇嗰項入 0），再入除式 x²、x、常數。除一次式：除式 x² 位入 0。二次方程 ax² + bx + c = 0（或者 y = ax² + bx + c 嘅頂點）：入 0、a、b、c、0，再入 0、0，出 0、h、k、兩個根，頂點係 (h, k)。三次方程 ax³ + bx² + cx + d = 0：入 0、a、b、c、d，再入 0、0，出一個根，跳過 h、k，最後兩個係另外兩個根。冇其他實根嘅話，出完 h、k 就停喺 Math ERROR。',
      text: L('?→A:', '?→B:', '?→C:', '?→D:', '?→X:', '?→Y:', '?→M:', 'Y=0⇒Goto 1:', 'A÷Y²→A:', 'B÷Y−MA→B:', '(C−MB)÷Y→C:', 'AY:', '?→Y:', 'Ans◢', 'B◢', 'C−YA→C◢',
        'D−MC−YB◢', 'X−YC:', 'Goto 9:', 'Lbl 1:', 'M=0⇒Goto 5:', '?→Y:', 'Y÷M→Y:', 'A÷M◢', 'B÷M−YAns◢', 'C÷M−YAns◢', 'D÷M−YAns◢', 'X−MYAns:', 'Goto 9:', 'Lbl 5:',
        'C²−3BD→M:', 'C³−4.5B(CD−3BX→A:', 'A²−M³→Y:', 'Y≥0⇒C+³√(A+√(Y))+³√(A−√(Y→M:', '0>Y⇒C+2√(M)cos(cos⁻¹(A÷√(M³))÷3→M:', 'X≠0⇒M:', '−Ans÷3÷B→Y◢',
        '−(C+BY)÷2÷B→C◢', 'D−BC(2Y+C→D◢', 'C+√(−D÷B◢', '2C−Ans:', 'Lbl 9'),
      ex: { q: 'y = x² − 4x + 1 嘅頂點同根', ins: ['0', '1', '−4', '1', '0', '0', '0'], out: '出 0、2、−3、3.732050808、0.2679491924，即頂點 (2, −3)，根 x = 2 ± √3。' },
      inLabel: (v, i) => ['被除式 x⁴ 係數（解方程入 0）', '被除式 x³ 係數（二次方程入 a）', '被除式 x² 係數', '被除式 x 係數', '被除式常數（二次方程入 0）',
        '除式 x² 係數（除一次式、解方程入 0）', '除式 x 係數（解方程入 0）', '除式常數'][i] || '',
      outLabel: (v, j, end, n) => {
        if (v[5] !== 0) return end ? '餘式常數項' : ['商 x² 係數', '商 x 係數', '商常數', '餘式 x 係數'][j] || '';
        if (v[6] !== 0) return end ? '餘數' : ['商 x³ 係數', '商 x² 係數', '商 x 係數', '商常數'][j] || '';
        if (v[4] === 0) return end ? '第 2 個根' : ['根 x = 0（解二次方程唔使理）', '頂點 h', '頂點 k', '第 1 個根'][j] || '';
        return end ? '第 3 個根' : ['第 1 個根', 'h（解三次方程唔使理）', 'k（解三次方程唔使理）', '第 2 個根'][j] || '';
      },
      err: '解方程：出完 h、k 先出 Math ERROR，即係冇其他實根；一開始就出，就檢查 x³ 位係咪入咗 0（二次方程要入 0、a、b、c、0、0、0）。除法就檢查除式係咪全部入咗 0。',
    },
    {
      id: 'simul', card: 'simul', name: '聯立方程（直線＋曲線）', mode: 'COMP', page: '/simul/',
      short: '直線同圓、拋物線、橢圓或者另一條直線嘅交點。',
      how: 'A? B? C? 入直線 ax + by + c = 0。之後五個 D? 入第二條式 x²、y²、x、y、常數：圓 x² + y² + Dx + Ey + F = 0 入 1、1、D、E、F；拋物線 y = px² + qx + r 入 p、0、q、−1、r。出 x₁、y₁、x₂、y₂。',
      text: L('?→A:', '?→B:', '?→C:', '?→D:', 'DB²→M:', '?→D:', 'M+DA²→M:', '2DAC→X:', 'DC²→Y:', '?→D:', 'X+DB²→X:', '?→D:', 'X−DAB→X:', 'Y−DBC→Y:', '?→D:', 'Y+DB²→Y:',
        'M=0⇒Goto 1:', '−√((X²−4MY)÷4÷M²)−X÷2÷M→D:', 'D◢', '−(AD+C)÷B◢', '−X÷M−D→D:', 'Goto 2:', 'Lbl 1:', '−Y÷X→D:', 'Lbl 2:', 'D◢', '−(AD+C)÷B'),
      ex: { q: '直線 y = x + 1（即 x − y + 1 = 0）同圓 x² + y² = 25', ins: ['1', '−1', '1', '1', '1', '0', '0', '−25'], out: '出 −4、−3、3、4，交點係 (−4, −3) 同 (3, 4)。' },
      inLabel: (v, i) => ['直線 ax + by + c = 0 嘅 a', '直線嘅 b', '直線嘅 c', '第二條式 x² 係數', '第二條式 y² 係數', '第二條式 x 係數', '第二條式 y 係數', '第二條式常數'][i] || '',
      outLabel: (v, j, end, n) => end ? (n >= 3 ? 'y₂' : 'y₁') : ['x₁', 'y₁', 'x₂'][j] || '',
      err: '兩條線冇交點，或者兩條直線平行或重疊。',
    },
    {
      id: 'tri-oi', card: 'tri', name: '三角形四心（外心＋內心）', ver: '外心＋內心', mode: 'CMPLX', page: '/tri/', how: TRI_HOW, err: TRI_ERR,
      text: L('?→A:', '?→B:', '?→C:', 'B−A→B:', '(C−A)÷B→X:', 'Abs(X→D:', 'A+B(X−D²)÷(X−Conjg(X◢', 'A+B(D+X)÷(D+Abs(1−X)+1)'),
      ex: { q: 'A(0, 0)、B(6, 0)、C(0, 8)', ins: ['0', '6', '8i'], out: '外心 3 + 4i 即 (3, 4)，內心 (2, 2)。' },
      inLabel: TRI_IN,
      outLabel: (v, j, end) => end ? '內心 I' : '外心 O',
    },
    {
      id: 'tri-gorh', card: 'tri', name: '三角形四心（形心、外心、半徑、垂心）', ver: '形心 外心 半徑 垂心', mode: 'CMPLX', page: '/tri/', how: TRI_HOW, err: TRI_ERR,
      text: L('?→A:', '?→B:', '?→C:', '(A+B+C)÷3→D◢', 'B−A→B:', '(C−A)÷B→X:', 'A+BX(1−Conjg(X))÷(X−Conjg(X→Y◢', 'Abs(A−Y◢', '3D−2Y'),
      ex: { q: 'A(0, 0)、B(6, 0)、C(0, 8)', ins: ['0', '6', '8i'], out: '形心 (2, 2.666…)，外心 (3, 4)，R = 5，垂心 (0, 0)。' },
      inLabel: TRI_IN,
      outLabel: (v, j, end) => end ? '垂心 H' : ['形心 G', '外心 O', '外接圓半徑 R'][j] || '',
    },
    {
      id: 'tri-all', card: 'tri', name: '三角形四心（四心全部）', ver: '四心全部', mode: 'CMPLX', page: '/tri/', how: TRI_HOW, err: TRI_ERR,
      text: L('?→A:', '?→B:', '?→C:', '(A+B+C)÷3→M◢', 'B−A→B:', '(C−A)÷B→X:', 'Abs(X→D:', 'A+B(X−D²)÷(X−Conjg(X→Y◢', 'A+B(D+X)÷(D+Abs(1−X)+1◢', '3M−2Y'),
      ex: { q: 'A(0, 0)、B(6, 0)、C(0, 8)', ins: ['0', '6', '8i'], out: '形心 (2, 2.666…)，外心 (3, 4)，內心 (2, 2)，垂心 (0, 0)。' },
      inLabel: TRI_IN,
      outLabel: (v, j, end) => end ? '垂心 H' : ['形心 G', '外心 O', '內心 I'][j] || '',
    },
    {
      id: 'tri-rev', card: 'tri', name: '三角形四心（倒推第三個頂點）', ver: '倒推 C', mode: 'CMPLX', page: '/tri/',
      how: 'A? M? X? 順序入頂點 A、頂點 B 同內心 I，每點 (x, y) 入做 x + yi（i 係 ENG）。出第三個頂點 C：畫面先出 x，角落見到 R⇔I 就撳 SHIFT EXE 睇 y。',
      err: 'A 同 B 重複，I 同 A 或 B 重複，或者 I 剛好喺以 AB 為直徑嘅圓上。I 要真係可以做內心（喺以 AB 為直徑嘅圓入面，唔喺 AB 上面）。',
      text: L('?→A:', '?→M:', 'A−M→Y:', '?→X:', 'X−A→D:', 'X−M→B:', 'X−iDBY⁻¹tan(arg(B÷D'),
      ex: { q: 'A(0, 0)、B(14, 0)、內心 I(6, 4)', ins: ['0', '14', '6+4i'], out: '出 5 + 12i，即 C(5, 12)。' },
      inLabel: (v, i) => ['頂點 A：(x, y) 入做 x + yi，i 係 ENG', '頂點 B', '內心 I'][i] || '',
      outLabel: () => '第三個頂點 C',
    },
    {
      id: 'tangent', card: 'tangent', name: '圓外一點嘅兩條切線', mode: 'CMPLX', page: '/tangent/',
      short: '圓外一點向圓作兩條切線，出兩條切線嘅斜率。',
      how: 'X? 入圓外嗰點 P，(x₀, y₀) 入做 x₀ + y₀i（i 係 ENG）。D? 入圓 x² + y² + Dx + Ey + F = 0 嘅 D + Ei（兩個係數合埋入一個數）。M? 入 F。出 m₁、m₂，切線係 y − y₀ = m(x − x₀)。',
      text: L('?→X:', '?→D:', '?→M:', 'X+D÷2→A:', 'Abs(A)²→B:', 'B−Abs(D)²÷4+M→C:', 'i√(C(B−C→Y:', 'tan(arg(A(Y−C◢', 'tan(arg(−A(Y+C'),
      ex: { q: '點 P(7, 1)，圓 x² + y² = 25（D + Ei = 0，F = −25）', ins: ['7+i', '0', '−25'], out: '出 −0.75 同 1.333333333，即 m = −3/4 或 4/3，切線 3x + 4y − 25 = 0 同 4x − 3y − 25 = 0。' },
      inLabel: (v, i) => ['圓外一點 P：(x₀, y₀) 入做 x₀ + y₀i，i 係 ENG', '圓嘅 D + Ei（x² + y² + Dx + Ey + F = 0）', '圓嘅 F'][i] || '',
      outLabel: (v, j, end) => end ? '斜率 m₂' : '斜率 m₁',
      err: '點喺圓上面或者入面，冇兩條切線；或者其中一條切線係垂直線 x = x₀（圓心到 x = x₀ 嘅距離等於半徑），出錯嗰個輸出就係垂直嗰條。',
    },
    {
      id: 'circle3', card: 'circle3', name: '過三點嘅圓', mode: 'CMPLX', page: '/circle3/',
      short: '入三個點，出圓心、半徑同圓方程 x² + y² + Dx + Ey + F = 0。',
      how: 'A? B? C? 入三個點，每點 (x, y) 入做 x + yi（i 係 ENG）。先出圓心（畫面先出 x，角落見到 R⇔I 就撳 SHIFT EXE 睇 y），再出半徑 r，再出 D + Ei（實部係 D，虛部係 E），最後出 F。圓方程係 x² + y² + Dx + Ey + F = 0。',
      text: L('?→A:', '?→B:', '?→C:', 'B−A→B:', '(C−A)÷B→X:', 'A+B(X−Abs(X)²)÷(X−Conjg(X→Y◢', 'Abs(A−Y→D◢', '−2Y◢', 'Abs(Y)²−D²'),
      ex: { q: 'A(5, 5)、B(7, 1)、C(−1, −3)', ins: ['5+5i', '7+i', '−1−3i'], out: '出圓心 2 + i、半徑 5、−4 − 2i、−20，即 x² + y² − 4x − 2y − 20 = 0。' },
      inLabel: (v, i) => ['點 A：(x, y) 入做 x + yi，i 係 ENG', '點 B', '點 C'][i] || '',
      outLabel: (v, j, end) => end ? 'F' : ['圓心 (h, k)', '半徑 r', 'D + Ei（實部 D，虛部 E）'][j] || '',
      err: '三點共線或者有兩點重複，過唔到圓。',
    },
    {
      id: 'ptline', card: 'ptline', name: '點與直線（距離、垂足、鏡像）', mode: 'CMPLX', page: '/ptline/',
      short: '一個點到一條直線嘅垂直距離、垂足同鏡像。',
      how: 'X? 入點 P，(x, y) 入做 x + yi（i 係 ENG，例如 (6, 1) 撳 6 + ENG）。A? B? C? 入直線 ax + by + c = 0 嘅 a、b、c。出距離，跟住垂足同鏡像（x + yi：畫面先出 x，角落見到 R⇔I 就撳 SHIFT EXE 睇 y）。',
      text: L('?→X:', '?→A:', '?→B:', '?→C:', 'A+Bi→A:', '(Conjg(A)X+AConjg(X)+2C)÷2÷Abs(A)²→Y:', 'Abs(YA◢', 'X−YA◢', 'X−2YA'),
      ex: { q: '點 P(6, 1) 同直線 x + y − 3 = 0', ins: ['6+i', '1', '1', '−3'], out: '出 2.828427125（即 2√2）、垂足 4 − i 即 (4, −1)、鏡像 2 − 3i 即 (2, −3)。' },
      inLabel: (v, i) => ['點 P：(x, y) 入做 x + yi，i 係 ENG', '直線 ax + by + c = 0 嘅 a', '直線嘅 b', '直線嘅 c'][i] || '',
      outLabel: (v, j, end) => end ? '鏡像 P′' : ['距離 d', '垂足 F'][j] || '',
      err: 'a 同 b 都係 0，唔係一條直線。',
    },
    {
      id: 'sss', card: 'sss', name: '解三角形（SSS／SAS）', mode: 'COMP', page: '/sss/',
      short: '知道三邊（SSS）或者兩邊夾角（SAS），出第三邊同三個角。',
      how: '入角同出角都跟計數機而家嘅角度單位（DSE 用 Deg：SHIFT MODE 1）。A? B? 入邊 a、b，C? 入邊 c（唔知就入 0），D? 入 ∠C（唔知就入 0）。∠C 係夾住 a、b 嗰隻角。SAS 入 a、b、0、∠C；SSS 入三條邊同 0。順序出 c、∠A、∠B、∠C（∠A 係 a 對面）。',
      text: L('?→A:', '?→B:', '?→C:', '?→D:', 'D=0⇒cos⁻¹((A²+B²−C²)÷(2AB→D:', 'Pol(Acos(D)−B,Asin(D:', 'X◢', '180°−Y◢', 'Y−D◢', 'D'),
      ex: { q: 'SAS：a = 8、b = 5、∠C = 60°（c 入 0）', ins: ['8', '5', '0', '60'], out: '出 7、81.7867893、38.2132107、60，即 c = 7、∠A = 81.8°、∠B = 38.2°。' },
      inLabel: (v, i) => ['邊 a（∠A 對面）', '邊 b（∠B 對面）', '邊 c（SAS 入 0）', '∠C（a、b 夾住嗰隻；SSS 入 0）'][i] || '',
      outLabel: (v, j, end) => end ? '∠C' : ['邊 c', '∠A', '∠B'][j] || '',
      err: '三條邊砌唔成三角形，或者 c 同 ∠C 都入咗 0。',
    },
    {
      id: 'seq', card: 'seq', name: '數列最少 n', mode: 'COMP', page: '/seq/',
      short: '等差或等比數列，首 n 項之和超過 K 嘅最少 n，同嗰個 Sₙ。',
      how: 'A? 入首項 a，D? 入公差 d（等比數列入 0），B? 入公比 r（等差數列入 1），C? 入目標 K。先出最少嘅 n（Sₙ > K），再出嗰個 Sₙ。如果 Sₙ 永遠超唔過 K，程式會一直行，撳 AC 停。',
      text: L('?→A:', '?→D:', '?→B:', '?→C:', '0→X:', '0→Y:', 'While Y≤C:', 'X+1→X:', 'Y+(A+(X−1)D)B^(X−1→Y:', 'WhileEnd:', 'X◢', 'Y'),
      ex: { q: '等比數列首項 3、公比 2，首 n 項之和大過 1000 嘅最少 n', ins: ['3', '0', '2', '1000'], out: '出 9 同 1533，即 n = 9，S₉ = 1533。' },
      inLabel: (v, i) => ['首項 a', '公差 d（等比數列入 0）', '公比 r（等差數列入 1）', '目標 K（Sₙ > K）'][i] || '',
      outLabel: (v, j, end) => end ? 'Sₙ' : '最少 n',
      err: 'Sₙ 永遠超唔過 K 嘅話程式唔會停，撳 AC。',
    },
    {
      id: 'area', card: 'area', name: '面積比例（交點＋面積）', mode: 'CMPLX', page: '/area/',
      short: '面積比例題用坐標做：兩條線嘅交點（自動存入 X、Y），同任何多邊形嘅面積。',
      how: 'M? 入 1：交點模式，入四個點 P、Q、R、S，出直線 PQ 同 RS 嘅交點，存入 X（上一個交點搬去 Y）。M? 入 0：面積模式，沿周邊逐個入頂點，每入一點出一次已封口嘅面積，入完最後一點嗰個就係答案，撳 AC 結束。點 (x, y) 入做 x + yi（i 係 ENG）；交點直接入 X 或 Y。',
      text: L('?→M:', 'M⇒Goto 1:', '?→A:', 'A→B:', 'Lbl 2:', '?→C:', 'M+CConjg(B→M:', 'C→B:', 'M+AConjg(C:', '.25Abs(Ans−Conjg(Ans◢', 'Goto 2:',
        'Lbl 1:', '?→A:', '?→B:', '?→C:', '?→D:', 'D−C→D:', '(C−A)÷D→C:', '(B−A)÷D→D:', 'X→Y:', 'A+(B−A)(C−Conjg(C))÷(D−Conjg(D→X'),
      ex: { q: '直線 AD 同 BE 嘅交點：A(0, 3)、D(9, 0)、B(0, 0)、E(10, 1)', ins: ['1', '3i', '9', '0', '10+i'], out: '出 6.923076923 + 0.6923076923i，即 (90/13, 9/13)，已存入 X。再行一次，M? 入 0，順序入 X、9、15、10+i，最後出 4.384615385（即 57/13），係四邊形 FDCE 嘅面積。' },
      inLabel: (v, i) => i === 0 ? '模式：入 0 計面積，入 1 計交點' : v[0] !== 0 ? (['直線 1 第一點 P：(x, y) 入做 x + yi，i 係 ENG', '直線 1 第二點 Q', '直線 2 第一點 R', '直線 2 第二點 S'][i - 1] || '') : '第 ' + i + ' 個頂點（交點可以入 X 或 Y）' + (i >= 4 ? '；入晒就撳 AC' : ''),
      outLabel: (v, j, end) => end ? '交點，已存入 X（上一個交點喺 Y）' : '面積（' + (j + 2) + ' 個頂點，已封口）',
      err: '交點模式：兩條線平行，或者同一條線嘅兩點一樣。',
    },
    {
      id: 'deriv', card: 'deriv', name: '商式、積式、根式微分', mode: 'COMP', page: '/deriv/',
      short: 'f / gᴹ（f、g 係二次或以下）嘅導數分子：商、積、根式；M2 微積分。',
      how: '依次入 M、A、B、C、D、X、Y：f = Ax² + Bx + C，g = Dx² + Xx + Y，冇嗰項入 0。M 係分母 g 嘅指數：商 f/g 入 1，積 f·g 入 −1，f/√g 入 0.5。出分子 f′g − M·f·g′ 嘅 x³、x²、x、常數項係數；導數 = 分子 ÷ g 嘅 (M+1) 次方。',
      text: L('?→M:', '?→A:', '?→B:', '?→C:', '?→D:', '?→X:', '?→Y:', 'AD(2−2M◢', 'BD−2BDM−AX(M−2◢', '2AY+BX−M(BX+2CD◢', 'BY−MCX'),
      ex: { q: '(x² + 1)/(x − 2) 嘅導數（M = 1，f = x² + 1，g = x − 2）', ins: ['1', '1', '0', '1', '0', '1', '−2'], out: '出 0、1、−4、−1，即分子 x² − 4x − 1，導數 = (x² − 4x − 1)/(x − 2)²。' },
      inLabel: (v, i) => ['M：g 嘅指數（商入 1，積入 −1，f/√g 入 0.5）', 'f 嘅 x² 係數 A', 'f 嘅 x 係數 B', 'f 嘅常數 C', 'g 嘅 x² 係數 D', 'g 嘅 x 係數 X', 'g 嘅常數 Y'][i] || '',
      outLabel: (v, j, end) => end ? '分子常數項' : ['分子 x³ 係數', '分子 x² 係數', '分子 x 係數'][j] || '',
      err: '呢個程式冇除法同開方，一般唔會 Math ERROR；出咗就係數太大，檢查有冇多撳位。Syntax ERROR 就對返程式有冇撳錯字母。',
    },
  ];
  const LIBMAP = {};
  LIB.forEach((p) => { p.steps = FX.stepCount(p.text); LIBMAP[p.id] = p; });

  // ---------- keys ----------
  const R0 = [
    { id: 'shift', lab: 'SHIFT', cls: 'shift top' },
    { id: 'alpha', lab: 'ALPHA', cls: 'alpha top' },
    { id: 'left', lab: '◀', cls: 'top', aria: '游標向左' },
    { id: 'updown' },
    { id: 'right', lab: '▶', cls: 'top', aria: '游標向右' },
    { id: 'mode', lab: 'MODE', s: 'SETUP', cls: 'light top' },
  ];
  const R1 = [
    { id: 'prog', lab: 'Prog', s: 'EXIT', cls: 'light' },
    { id: 'fmla', lab: 'FMLA' },
    { id: 'gap' }, { id: 'gap' },
    { id: 'xinv', lab: 'x⁻¹', s: 'x!', ins: '⁻¹', sIns: '!' },
    { id: 'xcu', lab: 'x³', s: '³√', ins: '³', sIns: '³√(' },
  ];
  const R2 = [
    { id: 'abc', lab: 'a b/c', s: 'd/c' },
    { id: 'sqrt', lab: '√', ins: '√(' },
    { id: 'sq', lab: 'x²', ins: '²' },
    { id: 'pow', lab: '^', s: 'ˣ√', ins: '^', sIns: 'ˣ√' },
    { id: 'log', lab: 'log', s: '10ˣ', ins: 'log(', sIns: '10^(' },
    { id: 'ln', lab: 'ln', s: 'eˣ', a: 'e', ins: 'ln(', sIns: 'e^(', aIns: 'e' },
  ];
  const R3 = [
    { id: 'neg', lab: '(−)', a: 'A', ins: '−', aIns: 'A', letter: 'A' },
    { id: 'dms', lab: '°′″', a: 'B', aIns: 'B', letter: 'B' },
    { id: 'hyp', lab: 'hyp', a: 'C', aIns: 'C', letter: 'C' },
    { id: 'sin', lab: 'sin', s: 'sin⁻¹', a: 'D', ins: 'sin(', sIns: 'sin⁻¹(', aIns: 'D', letter: 'D' },
    { id: 'cos', lab: 'cos', s: 'cos⁻¹', a: 'E', ins: 'cos(', sIns: 'cos⁻¹(' },
    { id: 'tan', lab: 'tan', s: 'tan⁻¹', a: 'F', ins: 'tan(', sIns: 'tan⁻¹(' },
  ];
  const R4 = [
    { id: 'rcl', lab: 'RCL', s: 'STO' },
    { id: 'eng', lab: 'ENG', a: 'i' },
    { id: 'lp', lab: '(', s: '% arg' },
    { id: 'rp', lab: ')', s: 'Abs', a: 'X', ins: ')', sIns: 'Abs(', aIns: 'X', letter: 'X' },
    { id: 'comma', lab: ',', s: ';Conjg', a: 'Y', aIns: 'Y', letter: 'Y' },
    { id: 'mplus', lab: 'M+', s: 'M−', a: 'M', aIns: 'M', letter: 'M' },
  ];
  const R5 = [
    { id: 'k7', lab: '7', s: 'CONST', ins: '7', cls: 'num' },
    { id: 'k8', lab: '8', ins: '8', cls: 'num' },
    { id: 'k9', lab: '9', ins: '9', cls: 'num' },
    { id: 'del', lab: 'DEL', cls: 'num red' },
    { id: 'ac', lab: 'AC', cls: 'num red' },
  ];
  const R6 = [
    { id: 'k4', lab: '4', ins: '4', cls: 'num' },
    { id: 'k5', lab: '5', ins: '5', cls: 'num' },
    { id: 'k6', lab: '6', ins: '6', cls: 'num' },
    { id: 'mul', lab: '×', s: 'nPr', ins: '×', sIns: 'nPr', cls: 'num' },
    { id: 'div', lab: '÷', s: 'nCr', ins: '÷', sIns: 'nCr', cls: 'num' },
  ];
  const R7 = [
    { id: 'k1', lab: '1', s: 'S-SUM', ins: '1', cls: 'num' },
    { id: 'k2', lab: '2', s: 'S-VAR', ins: '2', cls: 'num' },
    { id: 'k3', lab: '3', s: 'P-CMD', ins: '3', cls: 'num' },
    { id: 'plus', lab: '+', s: 'Pol(', ins: '+', sIns: 'Pol(', cls: 'num' },
    { id: 'minus', lab: '−', s: 'Rec(', ins: '−', sIns: 'Rec(', cls: 'num' },
  ];
  const R8 = [
    { id: 'k0', lab: '0', s: 'Rnd', ins: '0', sIns: 'Rnd(', cls: 'num' },
    { id: 'dot', lab: '·', s: 'Ran#', ins: '.', sIns: 'Ran#', cls: 'num', aria: '小數點' },
    { id: 'exp', lab: 'EXP', s: 'π', ins: 'ᴇ', sIns: 'π', cls: 'num sm' },
    { id: 'ans', lab: 'Ans', s: 'DRG▸', cls: 'num sm' },
    { id: 'exe', lab: 'EXE', s: 'Re⇔Im', cls: 'num light sm' },
  ];
  const KEY = { up: { id: 'up' }, down: { id: 'down' } };
  [R0, R1, R2, R3, R4, R5, R6, R7, R8].forEach((row) => row.forEach((d) => { if (d.lab) KEY[d.id] = d; }));
  const OPS = new Set(['+', '×', '÷', '^', '²', '³', '⁻¹', '!', 'ˣ√', 'nPr', 'nCr', '%']);
  const PCMD = [['?', '→', ':', '◢'], ['⇒', '=', '≠'], ['>', '≥', '<', '≤'], ['Goto ', 'Lbl '], ['While ', 'WhileEnd', 'Break'], ['If ', 'Then ', 'Else ', 'IfEnd'], ['For ', 'To ', 'Step ', 'Next']];

  // ---------- state ----------
  const emptySlot = () => ({ name: '', mode: 'COMP', text: '', src: null, at: 0 });
  const S = {
    mode: 'COMP', ang: 'D', shift: false, alpha: false, hyp: false, rcl: null,
    menu: null, input: '', fresh: false, result: null, frac: null, dms: false, im: false,
    hist: [], histIdx: null, sd: [],
    slots: [emptySlot(), emptySlot(), emptySlot(), emptySlot()],
    edit: null, run: null, lastRun: null, runInput: '', toast: '', note: '', confirm: null,
  };
  let vars = {};
  let ans = C(0);
  let runner = null;
  let toastT = 0, demoT = 0, confirmT = 0;

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify({ slots: S.slots, mode: S.mode, ang: S.ang, disp: FX.getDisp() })); } catch (e) { /* private mode */ }
  }
  function restore() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { d = null; }
    if (!d || typeof d !== 'object') return;
    if (Array.isArray(d.slots) && d.slots.length === 4) {
      S.slots = d.slots.map((s) => {
        if (!s || typeof s.text !== 'string') return emptySlot();
        const o = { name: String(s.name || ''), mode: ['COMP', 'CMPLX', 'SD', 'REG'].includes(s.mode) ? s.mode : 'COMP', text: s.text, src: LIBMAP[s.src] ? s.src : null, at: +s.at || 0 };
        if (o.src) { o.text = LIBMAP[o.src].text; o.name = LIBMAP[o.src].name; o.mode = LIBMAP[o.src].mode; }
        return o;
      });
    }
    if (['COMP', 'CMPLX', 'SD', 'REG'].includes(d.mode)) S.mode = d.mode;
    if (['D', 'R', 'G'].includes(d.ang)) S.ang = d.ang;
    if (d.disp && ['Norm', 'Fix', 'Sci'].includes(d.disp.kind) && Number.isInteger(d.disp.n)) FX.setDisp(d.disp.kind, d.disp.n);
  }

  // ---------- helpers ----------
  const statMode = () => S.mode === 'SD' || S.mode === 'REG';
  const effMode = () => (S.run ? S.run.mode : S.mode);
  const calcEnv = (mode) => ({ vars, mode, ang: S.ang, Ans: () => ans, stat: statMode() ? { freq: true, list: S.sd } : null });
  function toast(msg) { S.toast = msg; clearTimeout(toastT); toastT = setTimeout(() => { S.toast = ''; render(); }, 4500); }
  function resetViews() { S.frac = null; S.dms = false; S.im = false; }
  function shown() {
    const r = S.run;
    if (r) return r.status === 'disp' || r.status === 'done' ? r.val : null;
    return S.result && S.result.val ? S.result.val : null;
  }
  function typing() {
    const r = S.run;
    if (r) return r.status === 'input' && S.runInput.trim() !== '';
    return !S.fresh && S.input.trim() !== '';
  }
  const plain = (z) => (z.im !== 0 ? FX.fmtC(z) : FX.fmtReal(z.re));
  function constStr(v) {
    const a = Math.abs(v);
    if (a >= 0.001 && a < 1e10) return '(' + String(v).replace('-', '−') + ')';
    const e = Math.floor(Math.log10(a));
    const m = Number((v / Math.pow(10, e)).toPrecision(10));
    return '(' + String(m).replace('-', '−') + 'ᴇ' + (e < 0 ? '−' : '') + Math.abs(e) + ')';
  }
  const narrow = () => window.innerWidth < 900;
  const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  (function () {
    const d = $('tnav'); if (!d || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 719px)');
    const sync = () => { d.open = !mq.matches; };
    sync();
    if (mq.addEventListener) mq.addEventListener('change', sync);
  })();
  function showCalc(instant) { if (narrow()) $('calcCol').scrollIntoView({ behavior: instant || reduceMotion() ? 'auto' : 'smooth', block: 'start' }); }

  // ---------- typing into the screen ----------
  function buf() { return S.run ? 'runInput' : 'input'; }
  function caretPos(el, len) {
    const a = el.selectionStart, b = el.selectionEnd;
    return (a == null || el.value !== S[buf()]) ? [len, len] : [a, b];
  }
  function putCaret(el, p) {
    try { el.setSelectionRange(p, p); el.focus({ preventScroll: true }); } catch (e) { /* not focusable */ }
  }
  function ins(text, isOp) {
    resetViews();
    const r = S.run;
    if (r) { if (r.status !== 'input') return; r.inputErr = null; }
    else {
      S.histIdx = null;
      if (S.fresh) { S.fresh = false; S.input = ''; if (isOp) text = 'Ans' + text; $('lcdIn').value = ''; }
    }
    const el = $('lcdIn'), k = buf(), cur = S[k];
    const [a, b] = caretPos(el, cur.length);
    S[k] = cur.slice(0, a) + text + cur.slice(b);
    el.value = S[k];
    putCaret(el, a + text.length);
  }
  function doDel() {
    const r = S.run;
    if (r) { if (r.status !== 'input') return; r.inputErr = null; }
    else { S.histIdx = null; if (S.fresh) { S.fresh = false; } }
    resetViews();
    const el = $('lcdIn'), k = buf(), cur = S[k];
    let [a, b] = caretPos(el, cur.length);
    if (a === b) { if (a === 0) return; a -= 1; }
    S[k] = cur.slice(0, a) + cur.slice(b);
    el.value = S[k];
    putCaret(el, a);
  }
  function moveCaret(d) {
    const r = S.run;
    if (r && r.status !== 'input') return;
    const el = $('lcdIn'), k = buf(), len = S[k].length;
    let p;
    if (!r && S.fresh) { S.fresh = false; p = d < 0 ? len : 0; }
    else { const [a] = caretPos(el, len); p = Math.max(0, Math.min(len, a + d)); }
    el.value = S[k];
    putCaret(el, p);
  }
  function histStep(d) {
    if (S.run || !S.hist.length) return;
    let i = S.histIdx == null ? S.hist.length : S.histIdx;
    i = Math.max(0, Math.min(S.hist.length, i + d));
    S.histIdx = i;
    S.input = i >= S.hist.length ? '' : S.hist[i];
    S.fresh = false; S.result = null; resetViews();
    const el = $('lcdIn'); el.value = S.input; putCaret(el, S.input.length);
  }

  // ---------- calculating ----------
  function evalText(src, mode) {
    const toks = FX.tokenize(src);
    if (!toks.length) return null;
    const env = calcEnv(mode);
    const sto = toks.findIndex((t) => t.k === 'sto');
    if (sto >= 0) {
      if (sto !== toks.length - 2 || toks[toks.length - 1].k !== 'id') throw FX.SynErr();
      const pf = FX.parseExprF(toks.slice(0, sto));
      const val = FX.chk(FX.ev(pf.ast, env));
      vars[toks[toks.length - 1].v] = val;
      return { val, frac: pf.frac };
    }
    const pf = FX.parseExprF(toks);
    return { val: FX.chk(FX.ev(pf.ast, env)), frac: pf.frac };
  }
  function calcExe() {
    const src = S.input.trim();
    if (!src) return;
    try {
      const r = evalText(src, statMode() ? 'COMP' : S.mode);
      if (!r) return;
      ans = r.val;
      S.result = { val: r.val };
      resetViews();
      if (r.frac && r.val.im === 0 && FX.toFrac(r.val.re)) S.frac = 'mixed';
      if (S.hist[S.hist.length - 1] !== src) S.hist = S.hist.slice(-29).concat(src);
      S.histIdx = null;
      S.fresh = true;
    } catch (e) {
      S.result = { err: e.calc || 'Syntax ERROR' };
      S.fresh = false;
    }
  }
  function operand() {
    if (!S.fresh && S.input.trim()) { const r = evalText(S.input.trim(), statMode() ? 'COMP' : S.mode); return { val: r.val, src: S.input.trim() }; }
    return { val: ans, src: 'Ans' };
  }
  function doRcl(letter) {
    try {
      if (S.rcl === 'sto') {
        const o = operand();
        vars[letter] = o.val; ans = o.val;
        S.input = o.src + '→' + letter;
        S.result = { val: o.val };
      } else {
        const val = vars[letter] || C(0);
        ans = val;
        S.input = letter;
        S.result = { val };
      }
      S.fresh = true; resetViews();
    } catch (e) { S.result = { err: e.calc || 'Syntax ERROR' }; S.fresh = false; }
  }
  function doMplus(sign) {
    try {
      const o = operand();
      const m = vars.M || C(0);
      vars.M = FX.chk(sign > 0 ? C(m.re + o.val.re, m.im + o.val.im) : C(m.re - o.val.re, m.im - o.val.im));
      ans = o.val;
      S.input = o.src + (sign > 0 ? 'M+' : 'M−');
      S.result = { val: o.val };
      S.fresh = true; resetViews();
    } catch (e) { S.result = { err: e.calc || 'Syntax ERROR' }; S.fresh = false; }
  }
  // SD / REG
  function sdCount() { return S.sd.reduce((a, d) => a + d.f, 0); }
  function sdDT() {
    const src = S.fresh ? '' : S.input.trim();
    if (!src) return;
    try {
      const parts = FX.parseDTexprs(FX.tokenize(src));
      const env = calcEnv('COMP');
      const xv = FX.ev(parts.x, env);
      if (xv.im !== 0) throw FX.MathErr();
      let yv = null, fv = 1;
      if (parts.y) { const t = FX.ev(parts.y, env); if (t.im !== 0) throw FX.MathErr(); yv = t.re; }
      if (parts.f) { const t = FX.ev(parts.f, env); if (t.im !== 0 || t.re <= 0) throw FX.MathErr(); fv = t.re; }
      S.sd.push({ x: xv.re, y: yv, f: fv });
      S.input = ''; S.fresh = false;
      S.result = { info: 'n= ' + sdCount() };
    } catch (e) { S.result = { err: e.calc || 'Syntax ERROR' }; }
  }
  function sdCL() { S.sd.pop(); S.result = { info: 'n= ' + sdCount() }; }
  function sdOut(name) {
    const n = sdCount();
    const sx = S.sd.reduce((a, d) => a + d.f * d.x, 0);
    const sxx = S.sd.reduce((a, d) => a + d.f * d.x * d.x, 0);
    try {
      let v;
      if (name === 'n') v = n;
      else if (name === 'Σx') v = sx;
      else if (name === 'Σx²') v = sxx;
      else {
        if (n === 0) throw FX.MathErr();
        const mean = sx / n;
        if (name === 'x̄') v = mean;
        else if (name === 'xσn') v = Math.sqrt(Math.max(0, sxx / n - mean * mean));
        else { if (n < 2) throw FX.MathErr(); v = Math.sqrt(Math.max(0, (sxx - n * mean * mean) / (n - 1))); }
      }
      ans = C(v);
      S.input = name; S.result = { val: ans }; S.fresh = true; resetViews();
    } catch (e) { S.result = { err: e.calc || 'Math ERROR' }; }
  }
  function setMode(m) {
    S.mode = m;
    if (m === 'SD' || m === 'REG') { S.sd = []; toast(m === 'SD' ? 'SD：入 x（或者 x;f）再撳 DT。統計資料已清空。' : 'REG：入 x,y（或者 x,y;f）再撳 DT。回歸系數未有。'); }
    save();
  }

  // ---------- programs ----------
  function stmtList(text) { return text.split(/[:\n◢]/).map((s) => s.trim()).filter(Boolean); }
  function startRun(i) {
    const slot = S.slots[i];
    if (!slot.text.trim()) { toast('P' + (i + 1) + ' 未有程式。'); return; }
    stopRun(true);
    S.menu = null;
    const lib = slot.src && LIBMAP[slot.src] && LIBMAP[slot.src].text === slot.text ? LIBMAP[slot.src] : null;
    const base = { idx: i, mode: slot.mode, steps: FX.stepCount(slot.text), lib, log: [], vals: [], outs: 0, inputErr: null, top: '', demo: null, val: null, v: null };
    try {
      const text = FX.importSiteText(slot.text);
      const prog = FX.compileProgram(text);
      const src = stmtList(text);
      base.src = src.length === prog.stmts.length ? src : null;
      runner = new FX.Runner(prog, slot.mode, vars, S.ang);
      runner.ans = ans;
      S.run = Object.assign(base, { status: 'run' });
      S.runInput = '';
      $('lcdIn').value = '';
      drive();
    } catch (e) {
      runner = null;
      S.run = Object.assign(base, { status: 'err', msg: e.calc || 'Syntax ERROR' });
    }
  }
  function drive() {
    const r = S.run;
    if (!r || !runner) return;
    resetViews();
    const e = FX.runUntil(runner);
    if (e.ev === 'input') { r.status = 'input'; r.v = e.v; r.inputErr = null; r.top = ''; autoDemo(); }
    else if (e.ev === 'disp') {
      r.status = 'disp'; r.val = e.val; r.top = r.src ? r.src[runner.pc - 1] || '' : '';
      r.log.push({ tag: 'Disp', val: e.val, label: r.lib ? r.lib.outLabel(r.vals, r.outs, false, r.outs) : '', out: true });
      r.outs += 1;
    } else if (e.ev === 'done') {
      ans = e.val; r.status = 'done'; r.val = e.val; r.top = r.src ? r.src[r.src.length - 1] : '';
      r.log.push({ tag: '完', val: e.val, label: r.lib ? r.lib.outLabel(r.vals, r.outs, true, r.outs) : '', out: true });
    } else if (e.ev === 'err') { r.status = 'err'; r.msg = e.msg; r.top = ''; }
    else { r.status = 'busy'; r.top = ''; }
  }
  function submitInput() {
    const r = S.run;
    if (!r || !runner || runner.waitVar == null) return;
    const v = runner.waitVar;
    let val;
    try {
      const toks = FX.tokenize(S.runInput);
      if (!toks.length) val = vars[v] || C(0); // EXE alone keeps the letter's old value, like the real machine
      else {
        const mode = r.mode === 'SD' || r.mode === 'REG' ? 'COMP' : r.mode;
        val = FX.chk(FX.ev(FX.parseExpr(toks), { vars, mode, ang: S.ang, Ans: () => runner.ans }));
      }
    } catch (e) { r.inputErr = e.calc || 'Syntax ERROR'; return; }
    const label = r.lib ? r.lib.inLabel(r.vals, r.vals.length) : '';
    runner.provideInput(val);
    r.vals.push(val.re);
    r.log.push({ tag: v + '?', val, label });
    S.runInput = '';
    $('lcdIn').value = '';
    drive();
  }
  function stopRun(quiet) {
    clearTimeout(demoT);
    if (runner) ans = runner.ans;
    runner = null;
    if (S.run) S.lastRun = S.run;
    S.run = null;
    S.runInput = '';
    if (!quiet) { S.input = ''; S.result = null; S.fresh = false; $('lcdIn').value = ''; }
  }
  function autoDemo() {
    const r = S.run;
    if (!r || !r.demo || r.status !== 'input') return;
    if (!r.demo.length) { r.demo = null; return; }
    clearTimeout(demoT);
    demoT = setTimeout(() => {
      if (S.run !== r || r.status !== 'input' || !r.demo) return;
      S.runInput = r.demo.shift();
      $('lcdIn').value = S.runInput;
      render();
      demoT = setTimeout(() => {
        if (S.run !== r || r.status !== 'input') return;
        submitInput();
        render();
      }, 480);
    }, 300);
  }
  function load(id, demo, instant) {
    const lib = LIBMAP[id];
    if (!lib) return;
    if (S.edit != null) endEdit();
    S.menu = null;
    let i = S.slots.findIndex((s) => s.src === id);
    let replaced = '';
    if (i < 0) i = S.slots.findIndex((s) => !s.text.trim());
    if (i < 0) {
      const pool = S.slots.map((s, k) => k).filter((k) => S.slots[k].src);
      const cand = pool.length ? pool : [0, 1, 2, 3];
      i = cand.reduce((best, k) => ((S.slots[k].at || 0) < (S.slots[best].at || 0) ? k : best), cand[0]);
      replaced = '（換走咗原本嘅「' + (S.slots[i].name || '程式') + '」）';
    }
    S.slots[i] = { name: lib.name, mode: lib.mode, text: lib.text, src: id, at: Date.now() };
    save();
    startRun(i);
    S.toast = '';
    S.note = '放咗入 P' + (i + 1) + replaced + '。';
    if (demo && S.run) { S.run.demo = lib.ex.ins.slice(); autoDemo(); }
    render();
    showCalc(instant);
  }

  // ---------- program editing ----------
  function startEdit(i) {
    stopRun(true);
    S.menu = null; S.confirm = null;
    S.edit = i;
    const s = S.slots[i];
    if (!s.text.trim() && !s.name) s.name = '新程式';
    const ta = $('ed');
    ta.value = s.text;
    render();
    try { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) { /* ignore */ }
    showCalc();
  }
  function endEdit() {
    if (S.edit == null) return;
    const s = S.slots[S.edit];
    if (!s.text.trim()) { s.name = ''; s.src = null; }
    S.edit = null;
    save();
  }
  function edChanged() {
    const s = S.slots[S.edit];
    if (!s) return;
    s.text = $('ed').value;
    if (s.src && (!LIBMAP[s.src] || LIBMAP[s.src].text !== s.text)) s.src = null;
    s.at = Date.now();
    save();
  }
  function edIns(t) {
    const ta = $('ed');
    const a = ta.selectionStart, b = ta.selectionEnd;
    ta.value = ta.value.slice(0, a) + t + ta.value.slice(b);
    try { ta.setSelectionRange(a + t.length, a + t.length); ta.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    edChanged();
  }
  function edDel() {
    const ta = $('ed');
    let a = ta.selectionStart, b = ta.selectionEnd;
    if (a === b) { if (a === 0) return; a -= 1; }
    ta.value = ta.value.slice(0, a) + ta.value.slice(b);
    try { ta.setSelectionRange(a, a); ta.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    edChanged();
  }
  function edMove(d) {
    const ta = $('ed');
    const p = Math.max(0, Math.min(ta.value.length, ta.selectionStart + d));
    try { ta.setSelectionRange(p, p); ta.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }
  function edLine(d) {
    const ta = $('ed'), v = ta.value, p = ta.selectionStart;
    const start = v.lastIndexOf('\n', p - 1) + 1, col = p - start;
    let q;
    if (d < 0) {
      if (start === 0) q = 0;
      else { const ps = v.lastIndexOf('\n', start - 2) + 1; q = Math.min(ps + col, start - 1); }
    } else {
      const end = v.indexOf('\n', p);
      if (end < 0) q = v.length;
      else { const ne = v.indexOf('\n', end + 1); q = Math.min(end + 1 + col, ne < 0 ? v.length : ne); }
    }
    try { ta.setSelectionRange(q, q); ta.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }

  // ---------- menus on the screen ----------
  const item = (k, lab, act) => ({ k, lab, act });
  function insAny(t) { if (S.edit != null) edIns(t); else ins(t); }
  function menuDef(id) {
    switch (id) {
      case 'mode': return { t: 'MODE', it: [item('1', 'COMP', () => setMode('COMP')), item('2', 'CMPLX', () => setMode('CMPLX')), item('3', 'BASE', null), item('4', 'SD', () => setMode('SD')), item('5', 'REG', () => setMode('REG'))] };
      case 'setup': return { t: 'SETUP', it: [item('1', 'Deg', () => { S.ang = 'D'; save(); }), item('2', 'Rad', () => { S.ang = 'R'; save(); }), item('3', 'Gra', () => { S.ang = 'G'; save(); }),
        item('4', 'Fix', () => openMenu('fix')), item('5', 'Sci', () => openMenu('sci')), item('6', 'Norm', () => openMenu('norm'))] };
      case 'fix': return { t: 'Fix 0～9?', c4: true, it: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => item(String(n), String(n), () => { FX.setDisp('Fix', n); save(); })) };
      case 'sci': return { t: 'Sci 0～9?（0 即係 10 位）', c4: true, it: [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => item(String(n), String(n), () => { FX.setDisp('Sci', n || 10); save(); })) };
      case 'norm': return { t: 'Norm 1～2?', it: [item('1', 'Norm 1', () => { FX.setDisp('Norm', 1); save(); }), item('2', 'Norm 2', () => { FX.setDisp('Norm', 2); save(); })] };
      case 'drg': return { t: 'DRG▸', it: [item('1', '°', () => insAny('°')), item('2', 'r', () => insAny('ʳ')), item('3', 'g', () => insAny('ᵍ'))] };
      case 'prog': return { t: 'Prog 邊一格？', it: S.slots.map((s, i) => item(String(i + 1), 'P' + (i + 1) + ' ' + (s.text.trim() ? s.name || '程式' : '（空）'), s.text.trim() ? () => startRun(i) : null)) };
      case 'const': return { t: 'CONST 01～40', c4: true, two: true, it: FX.CONSTS.map(([n, sym, v]) => item(n, n + ' ' + sym, () => insAny(constStr(v)))) };
      case 'ssum': return { t: 'S-SUM', it: [item('1', 'Σx²', () => sdOut('Σx²')), item('2', 'Σx', () => sdOut('Σx')), item('3', 'n', () => sdOut('n'))] };
      case 'svar': return { t: 'S-VAR', it: [item('1', 'x̄', () => sdOut('x̄')), item('2', 'xσn', () => sdOut('xσn')), item('3', 'xσn−1', () => sdOut('xσn-1'))] };
      case 'pcmd': {
        const p = S.menu ? S.menu.page : 0;
        return { t: 'P-CMD', pages: PCMD.length, it: PCMD[p].map((tok, n) => item(String(n + 1), tok.trim(), () => edIns(tok === ':' ? ':\n' : tok))) };
      }
      default: return null;
    }
  }
  function openMenu(id) { S.menu = { id, page: 0, two: '' }; }
  function pickMenu(k) {
    const m = S.menu && menuDef(S.menu.id);
    if (!m) return;
    const it = m.it.find((x) => x.k === k);
    if (!it || !it.act) return;
    S.menu = null;
    it.act();
  }
  function menuKey(d, wasS) {
    const m = S.menu;
    if (d.id === 'ac' || (d.id === 'prog' && wasS)) { S.menu = null; return; }
    if (d.id === 'left' || d.id === 'right') {
      const def = menuDef(m.id);
      if (def.pages) m.page = (m.page + (d.id === 'left' ? def.pages - 1 : 1)) % def.pages;
      return;
    }
    if (d.id === 'prog' && m.id === 'pcmd') { m.page = (m.page + 1) % PCMD.length; return; }
    const dg = /^k(\d)$/.exec(d.id);
    if (!dg) return;
    const def = menuDef(m.id);
    if (def.two) {
      m.two += dg[1];
      if (m.two.length === 2) { const k = m.two; m.two = ''; pickMenu(k); }
      return;
    }
    pickMenu(dg[1]);
  }

  // ---------- key presses ----------
  function keyText(d, wasS, wasA, wasH, mode) {
    if (wasH && (d.id === 'sin' || d.id === 'cos' || d.id === 'tan')) return d.id + (wasS ? 'h⁻¹(' : 'h(');
    if (wasA) { if (d.aIns != null) return d.aIns; if (d.id === 'eng') return 'i'; return null; }
    if (wasS) {
      if (d.id === 'lp') return mode === 'CMPLX' ? 'arg(' : '%';
      if (d.id === 'comma') return mode === 'CMPLX' ? 'Conjg(' : ';';
      return d.sIns != null ? d.sIns : null;
    }
    switch (d.id) {
      case 'eng': return mode === 'CMPLX' ? 'i' : null;
      case 'abc': return '⌟';
      case 'dms': return '˚';
      case 'ans': return 'Ans';
      case 'lp': return '(';
      case 'comma': return ',';
      default: return d.ins != null ? d.ins : null;
    }
  }
  function press(id) {
    const d = KEY[id];
    if (!d) return;
    if (S.toast || S.note) { S.toast = ''; S.note = ''; }
    const wasS = S.shift, wasA = S.alpha, wasH = S.hyp;
    if (id === 'shift') { S.shift = !S.shift; S.alpha = false; render(); return; }
    if (id === 'alpha') { S.alpha = !S.alpha; S.shift = false; render(); return; }
    S.shift = false; S.alpha = false;
    if (id !== 'hyp') S.hyp = false;
    if (S.menu) menuKey(d, wasS);
    else if (S.edit != null) editKey(d, wasS, wasA, wasH);
    else calcKey(d, wasS, wasA, wasH);
    render();
  }
  function editKey(d, wasS, wasA, wasH) {
    const mode = S.slots[S.edit].mode;
    switch (d.id) {
      case 'ac': endEdit(); return;
      case 'prog': if (wasS) endEdit(); else openMenu('pcmd'); return;
      case 'k3': if (wasS) { openMenu('pcmd'); return; } break;
      case 'exe': if (!wasS) edIns(':\n'); return;
      case 'del': edDel(); return;
      case 'left': edMove(-1); return;
      case 'right': edMove(1); return;
      case 'up': edLine(-1); return;
      case 'down': edLine(1); return;
      case 'mode': if (wasS) openMenu('setup'); else toast('程式用咩模式，喺畫面上面揀。'); return;
      case 'hyp': if (!wasA) { S.hyp = !S.hyp; return; } break;
      case 'ans': if (wasS) { openMenu('drg'); return; } break;
      case 'k7': if (wasS) { openMenu('const'); return; } break;
      case 'mplus': if (!wasA) { edIns(wasS ? 'M−' : 'M+'); return; } break;
      case 'rcl': case 'fmla': return;
      case 'k1': case 'k2': if (wasS) return; break;
      default: break;
    }
    const t = keyText(d, wasS, wasA, wasH, mode);
    if (t != null) edIns(t);
  }
  function calcKey(d, wasS, wasA, wasH) {
    const id = d.id, r = S.run, mode = effMode();
    if (S.rcl) {
      if (d.letter && !wasS) { doRcl(d.letter); S.rcl = null; return; }
      if (id !== 'rcl') S.rcl = null;
    }
    switch (id) {
      case 'left': moveCaret(-1); return;
      case 'right': moveCaret(1); return;
      case 'up': histStep(-1); return;
      case 'down': histStep(1); return;
      case 'mode':
        if (r && (r.status === 'input' || r.status === 'disp')) { toast('程式行緊，撳 AC 停咗佢先。'); return; }
        if (r) stopRun(true);
        openMenu(wasS ? 'setup' : 'mode'); return;
      case 'prog':
        if (wasS) return;
        if (r && (r.status === 'input' || r.status === 'disp')) { toast('程式行緊，撳 AC 停咗佢先。'); return; }
        openMenu('prog'); return;
      case 'fmla': toast('FMLA 內置公式未有。'); return;
      case 'hyp': if (wasA) { ins('C'); return; } S.hyp = !S.hyp; return;
      case 'rcl':
        if (r) { toast('程式行緊：想用字母，撳 ALPHA 再撳嗰個字母。'); return; }
        S.rcl = wasS ? 'sto' : 'rcl'; return;
      case 'abc': {
        if (wasA) return;
        const z = shown(), ok = z && z.im === 0 && FX.toFrac(z.re);
        if (wasS) { if (ok && !typing()) { S.frac = 'improper'; S.dms = false; } return; }
        if (!typing() && ok) { S.dms = false; S.frac = S.frac === null ? 'mixed' : S.frac === 'mixed' ? 'improper' : null; return; }
        if (!typing() && z && !ok) return;
        ins('⌟'); return;
      }
      case 'dms': {
        if (wasA) { ins('B'); return; }
        const z = shown();
        if (!typing() && z && z.im === 0) { S.frac = null; S.dms = !S.dms; return; }
        ins('˚'); return;
      }
      case 'mplus':
        if (wasA) { ins('M'); return; }
        if (r) { toast('程式行緊，M+ 用唔到。'); return; }
        if (statMode()) { if (wasS) sdCL(); else sdDT(); return; }
        doMplus(wasS ? -1 : 1); return;
      case 'del': doDel(); return;
      case 'ac':
        S.rcl = null; S.hyp = false;
        if (r) {
          if (r.status === 'input' && S.runInput) { S.runInput = ''; r.inputErr = null; $('lcdIn').value = ''; return; }
          stopRun(); return;
        }
        S.input = ''; S.result = null; S.fresh = false; resetViews(); $('lcdIn').value = ''; return;
      case 'exe':
        if (wasS) { const z = shown(); if (z && z.im !== 0) S.im = !S.im; return; }
        if (r) {
          if (r.status === 'input') submitInput();
          else if (r.status === 'disp') drive();
          else if (r.status === 'done') startRun(r.idx);
          else stopRun();
          return;
        }
        calcExe(); return;
      case 'ans': if (wasS) { openMenu('drg'); return; } break;
      case 'k7': if (wasS) { openMenu('const'); return; } break;
      case 'k1': if (wasS) { openMenu('ssum'); return; } break;
      case 'k2': if (wasS) { openMenu('svar'); return; } break;
      case 'k3': if (wasS) { toast('P-CMD 喺寫程式嗰陣先用得：揀一格程式撳「改」。'); return; } break;
      case 'eng': if (!wasA && mode !== 'CMPLX') { toast('i 要喺 CMPLX 模式先用得（撳 MODE 揀 2）。'); return; } break;
      case 'cos': case 'tan': if (wasA) { toast('E、F 係 BASE-N 用嘅，未有。'); return; } break;
      default: break;
    }
    const t = keyText(d, wasS, wasA, wasH, mode);
    if (t != null) ins(t, OPS.has(t) || (id === 'minus' && !wasS && !wasA));
  }

  // ---------- drawing ----------
  const IND = [['S', 'S'], ['A', 'A'], ['M', 'M'], ['STO', 'STO'], ['RCL', 'RCL'], ['hyp', 'hyp'], ['CMPLX', 'CMPLX'], ['SD', 'SD'], ['REG', 'REG'], ['FIX', 'FIX'], ['SCI', 'SCI'], ['D', 'D'], ['R', 'R'], ['G', 'G'], ['Disp', 'Disp'], ['RI', 'R⇔I']];
  function buildStatic() {
    $('ind').innerHTML = IND.map(([k, lab]) => '<span data-i="' + k + '">' + esc(lab) + '</span>').join('');
    const cell = (d) => {
      if (d.id === 'gap') return '<div class="kcell"></div>';
      if (d.id === 'updown') return '<div class="kcell updn"><button class="k" type="button" data-k="up" aria-label="上一條">▲</button><button class="k" type="button" data-k="down" aria-label="下一條">▼</button></div>';
      return '<div class="kcell"><div class="lg"><span class="s" data-s="' + d.id + '">' + esc(d.s || '') + '</span><span class="a">' + esc(d.a || '') + '</span></div>' +
        '<button class="k ' + (d.cls || '') + '" type="button" data-k="' + d.id + '" aria-label="' + esc(d.aria || d.lab) + '">' + esc(d.lab) + '</button></div>';
    };
    $('keys').innerHTML = [R0, R1, R2, R3, R4].map((row) => '<div class="krow">' + row.map(cell).join('') + '</div>').join('') +
      [R5, R6, R7, R8].map((row) => '<div class="krow c5">' + row.map(cell).join('') + '</div>').join('');
    const cardHTML = (p) => '<article class="card" data-card="' + p.card + '"><h3>' + esc(p.name) + '</h3><span class="meta">' + p.mode + ' ' + p.steps + ' 步</span><p>' + esc(p.short) + '</p>' +
      '<div class="go"><button class="btn btn-ink btn-sm" type="button" data-load="' + p.id + '">放入計數機</button><a href="' + p.page + '">教學</a></div></article>';
    const tri = LIB.filter((p) => p.card === 'tri');
    const triHTML = '<article class="card tri" data-card="tri"><h3>三角形四心</h3><span class="meta">CMPLX ' + tri.map((p) => p.steps).join('／') + ' 步</span>' +
      '<p>入三個頂點，出外心、內心、形心、垂心同外接圓半徑；另有一個版本，入兩個頂點同內心，倒推第三個頂點。揀一個版本放入計數機：</p><div class="vers">' +
      tri.map((p) => '<button class="btn btn-ghost btn-sm" type="button" data-load="' + p.id + '">' + esc(p.ver) + '<span>' + p.steps + ' 步</span></button>').join('') +
      '</div><div class="go"><a href="/tri/">教學</a></div></article>';
    const secHTML = (sec, title, sub) => {
      const items = LIB.filter((p) => p.card !== 'tri' && (M2.has(p.card) ? 'm2' : 'core') === sec).map(cardHTML);
      if (sec === 'core') items.splice(2, 0, triHTML); // the wide tri card sits after the first row so the two-column grid has no gap
      return '<div class="cgrp" data-sec="' + sec + '"><h3 class="cgrp-h"><b>' + title + '</b><span>' + sub + '</span></h3><div class="cgrid">' + items.join('') + '</div></div>';
    };
    $('cards').innerHTML = secHTML('core', 'Core', 'DSE 數學必修部分') + secHTML('m2', 'M2', '單元二（代數與微積分）');
  }
  function fmtShown(z, on) {
    if (z.im !== 0) { on.RI = 1; return S.im ? FX.fmtReal(z.im) + 'i' : FX.fmtReal(z.re); }
    if (S.dms) return FX.fmtDMS(z.re);
    if (S.frac) return FX.fmtFrac(z.re, S.frac === 'improper') || FX.fmtReal(z.re);
    return FX.fmtReal(z.re);
  }
  function renderScreen() {
    const on = {};
    if (S.shift) on.S = 1;
    if (S.alpha) on.A = 1;
    if (S.hyp) on.hyp = 1;
    if (S.rcl === 'sto') on.STO = 1;
    if (S.rcl === 'rcl') on.RCL = 1;
    const m = vars.M;
    if (m && (m.re || m.im)) on.M = 1;
    on[S.ang] = 1;
    const dp = FX.getDisp();
    if (dp.kind === 'Fix') on.FIX = 1;
    if (dp.kind === 'Sci') on.SCI = 1;
    const mode = S.edit != null ? S.slots[S.edit].mode : effMode();
    if (mode === 'CMPLX' || mode === 'SD' || mode === 'REG') on[mode] = 1;

    const editing = S.edit != null;
    $('scr').classList.toggle('editing', editing);
    $('ed').hidden = !editing || !!S.menu;
    $('menu').hidden = !S.menu;
    $('lines').hidden = editing || !!S.menu;

    let pfx = '', bot = '', err = false, showIn = true;
    const r = S.run;
    if (r) {
      if (r.status === 'input') {
        pfx = r.v + '?';
        if (r.inputErr) { bot = r.inputErr; err = true; } else bot = plain(vars[r.v] || C(0));
      } else {
        showIn = false; pfx = r.top || '';
        if (r.status === 'disp' || r.status === 'done') { if (r.status === 'disp') on.Disp = 1; bot = fmtShown(r.val, on); }
        else if (r.status === 'err') { bot = r.msg; err = true; }
        else { bot = 'Busy'; err = true; }
      }
    } else if (S.result) {
      if (S.result.err) { bot = S.result.err; err = true; }
      else if (S.result.info) bot = S.result.info;
      else bot = fmtShown(S.result.val, on);
    } else bot = S.input ? '' : '0';

    const el = $('lcdIn'), want = r ? S.runInput : S.input;
    el.hidden = !showIn;
    el.readOnly = !!r && r.status !== 'input';
    if (showIn && el.value !== want) el.value = want;
    $('pfx').textContent = pfx;
    const l2 = $('l2');
    l2.textContent = bot || ' ';
    l2.className = 'l2' + (err ? ' err' : bot.length > 17 ? ' sm' : '');
    $('ind').querySelectorAll('span').forEach((s) => s.classList.toggle('on', !!on[s.dataset.i]));

    if (S.menu) {
      const def = menuDef(S.menu.id);
      const menu = $('menu');
      menu.className = 'menu' + (def.c4 ? ' c4' : '');
      const pg = def.pages ? '<span>' + (S.menu.page + 1) + ' / ' + def.pages + '　◀ ▶ 揭頁</span>' : '';
      menu.innerHTML = '<div class="mt"><span>' + esc(def.t) + '</span>' + pg + '</div>' +
        def.it.map((x) => '<button type="button" data-mk="' + x.k + '"' + (x.act ? '' : ' disabled') + '>' + (def.two ? '' : esc(x.k) + ':') + esc(x.lab) + '</button>').join('');
    }
    // keys that change label
    const dt = statMode() && !r && !editing;
    const mk = document.querySelector('[data-k="mplus"]');
    if (mk) mk.textContent = dt ? 'DT' : 'M+';
    const ms = document.querySelector('[data-s="mplus"]');
    if (ms) ms.textContent = dt ? 'CL' : 'M−';
    const sk = document.querySelector('[data-k="shift"]'), ak = document.querySelector('[data-k="alpha"]'), hk = document.querySelector('[data-k="hyp"]');
    if (sk) sk.classList.toggle('on', S.shift);
    if (ak) ak.classList.toggle('on', S.alpha);
    if (hk) hk.classList.toggle('on', S.hyp);
  }
  function complexNote(z) {
    if (!z || z.im === 0) return '';
    return S.im ? '（而家顯示虛部 y，再撳 SHIFT EXE 返去 x）' : '（而家顯示 x，撳 SHIFT EXE 睇 y）';
  }
  function renderHint() {
    const h = $('hint');
    let html, cls = 'hint';
    const r = S.run;
    const lastLabel = () => (r.log.length ? r.log[r.log.length - 1].label : '');
    if (S.toast) { html = esc(S.toast); cls += ' toast'; }
    else if (S.menu) {
      const def = menuDef(S.menu.id);
      html = '<b>' + esc(def.t.split(' ')[0]) + '</b>' + (def.two ? '撳兩個數字，或者直接撳畫面揀。' : '撳數字揀，或者直接撳畫面揀。') + (def.pages ? '◀ ▶ 揭頁，' : '') + 'AC 離開。';
    } else if (S.edit != null) {
      html = '<b>EDIT</b>撳 Prog 出 ? → : ◢ ⇒ Goto Lbl 呢啲指令，EXE 入「:」。AC 或者「完成」離開。';
    } else if (r) {
      const note = S.note ? esc(S.note) : '';
      if (r.status === 'input') {
        const lab = r.lib ? r.lib.inLabel(r.vals, r.vals.length) : '';
        html = '<b>' + esc(r.v) + '?</b>' + note + esc(r.inputErr ? '入錯咗，撳 DEL 改，或者 AC 清。' : lab ? lab + '。' : '入數，撳 EXE。');
      } else if (r.status === 'disp') {
        const lab = lastLabel();
        html = '<b>Disp</b>' + note + esc((lab || '答案') + complexNote(r.val)) + '。撳 EXE 行落去。';
      } else if (r.status === 'done') {
        const lab = lastLabel();
        html = '<b>完</b>' + note + esc((lab ? lab + complexNote(r.val) + '。' : '程式行完。') + '撳 EXE 再行一次，AC 離開。');
      } else if (r.status === 'err') {
        html = '<b>' + esc(r.msg) + '</b>' + note + esc((r.lib && r.msg === 'Math ERROR' ? r.lib.err : '') + '撳 AC 離開。');
      } else html = '<b>Busy</b>程式行咗好耐都未完，停咗。撳 AC。';
    } else if (S.rcl) {
      html = '<b>' + (S.rcl === 'sto' ? 'STO' : 'RCL') + '</b>撳有紅字嗰粒掣揀字母（A B C D X Y M）。';
    } else {
      html = '<b>試吓</b>揀一個程式放入部機，或者直接計數。';
    }
    h.className = cls;
    h.innerHTML = html;
  }
  function renderEdbar() {
    const bar = $('edbar'), model = document.querySelector('.model');
    const editing = S.edit != null;
    bar.hidden = !editing;
    model.hidden = editing;
    if (!editing) return;
    const s = S.slots[S.edit], st = FX.stepCount(s.text);
    bar.innerHTML = '<span class="pn">P' + (S.edit + 1) + '</span><span class="meta" style="color:#aeb4bd">' + (st == null ? '未完整' : st + ' 步') + '</span>' +
      '<span class="seg" role="group" aria-label="程式模式">' + ['COMP', 'CMPLX', 'SD', 'REG'].map((m) => '<button type="button" data-emode="' + m + '" aria-pressed="' + (s.mode === m) + '">' + m + '</button>').join('') + '</span>' +
      '<button class="done" type="button" data-edone="1">完成</button>';
  }
  function renderCards() {
    const live = S.run && S.run.lib ? S.run.lib.card : null;
    document.querySelectorAll('.card').forEach((c) => c.classList.toggle('on', c.dataset.card === live));
  }
  function renderRunbox() {
    const r = S.run || S.lastRun;
    const box = $('runbox');
    if (!r) { box.hidden = true; return; }
    box.hidden = false;
    const slot = S.slots[r.idx], lib = r.lib;
    $('runSlot').textContent = 'P' + (r.idx + 1);
    $('runName').textContent = lib ? lib.name : slot.name || '自己寫嘅程式';
    $('runMeta').textContent = r.mode + ' ' + (r.steps == null ? '' : r.steps + ' 步');
    const pl = $('runPage');
    pl.hidden = !lib;
    if (lib) pl.href = lib.page;
    $('runHow').textContent = lib ? lib.how : '跟住畫面問嘅字母逐個入數，每個撳 EXE。見到 Disp 撳 EXE 行落去。';
    const demo = $('demo');
    if (lib) {
      demo.hidden = false;
      const key = lib.id + '|' + (S.run && S.run.demo ? 1 : 0);
      if (demo.dataset.key !== key) {
        demo.dataset.key = key;
        demo.innerHTML = '<p><b>例題</b>　' + esc(lib.ex.q) + '</p><div class="seq"><span>入</span>' + lib.ex.ins.map((x) => '<code>' + esc(x) + '</code>').join('') + '</div><p>' + esc(lib.ex.out) + '</p>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-demo="' + lib.id + '">' + (S.run && S.run.demo ? '入緊例題…' : '幫我入例題') + '</button>';
      }
    } else { demo.hidden = true; demo.dataset.key = ''; }
    $('log').innerHTML = r.log.map((e) => '<li class="' + (e.out ? 'out' : '') + '"><span class="tg">' + esc(e.tag) + '</span><span class="vl">' + esc(FX.fmtC(e.val)) + '</span><span class="lb">' + esc(e.label || '') + '</span></li>').join('');
    $('logEmpty').hidden = r.log.length > 0;
  }
  function renderSlots() {
    const used = S.slots.reduce((a, s) => a + (s.text.trim() ? FX.stepCount(s.text) || 0 : 0), 0);
    const over = used > MAXSTEPS;
    const mem = $('mem');
    mem.textContent = '已用 ' + used + ' / ' + MAXSTEPS + ' 步' + (over ? '，真機放唔晒' : '');
    mem.classList.toggle('over', over);
    $('membar').classList.toggle('over', over);
    $('membar').firstElementChild.style.width = Math.min(100, (100 * used) / MAXSTEPS) + '%';
    const list = $('slotList');
    const a = document.activeElement;
    if (a && a.tagName === 'INPUT' && list.contains(a)) return;
    const live = S.run ? S.run.idx : -1;
    list.innerHTML = S.slots.map((s, i) => {
      const has = !!s.text.trim(), st = has ? FX.stepCount(s.text) : null;
      const meta = has ? s.mode + ' ' + (st == null ? '未完整' : st + ' 步') : '';
      if (S.edit === i) {
        return '<li class="slot on"><span class="pbadge">P' + (i + 1) + '</span><div><input type="text" data-name="' + i + '" value="' + esc(s.name) + '" aria-label="程式名" maxlength="40"><span class="meta">' + esc(meta || '空') + '</span></div>' +
          '<div class="sl-act"><button type="button" class="run" data-act="done" data-i="' + i + '">完成</button></div></li>';
      }
      const btns = (has ? '<button type="button" class="run" data-act="run" data-i="' + i + '">行</button>' : '') +
        '<button type="button" data-act="edit" data-i="' + i + '">' + (has ? '改' : '寫') + '</button>' +
        (has ? '<button type="button" data-act="clear" data-i="' + i + '"' + (S.confirm === i ? ' class="warn"' : '') + '>' + (S.confirm === i ? '確定清？' : '清') + '</button>' : '');
      return '<li class="slot' + (live === i ? ' on' : '') + '"><span class="pbadge">P' + (i + 1) + '</span><div><span class="nm' + (has ? '' : ' empty') + '">' + esc(has ? s.name || '程式' : '（空）') + '</span><span class="meta">' + esc(meta) + '</span></div><div class="sl-act">' + btns + '</div></li>';
    }).join('');
  }
  function render() {
    renderScreen();
    renderHint();
    renderEdbar();
    renderCards();
    renderRunbox();
    renderSlots();
  }

  // ---------- events ----------
  function wire() {
    const keys = $('keys');
    keys.addEventListener('mousedown', (e) => { if (e.target.closest('.k')) e.preventDefault(); });
    keys.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); });
    document.addEventListener('touchstart', () => {}, { passive: true });
    $('menu').addEventListener('mousedown', (e) => e.preventDefault());
    $('menu').addEventListener('click', (e) => { const b = e.target.closest('[data-mk]'); if (b && !b.disabled) { S.toast = ''; S.note = ''; pickMenu(b.dataset.mk); render(); } });
    document.addEventListener('click', (e) => {
      const ld = e.target.closest('[data-load]');
      if (ld) { load(ld.dataset.load); return; }
      const dm = e.target.closest('[data-demo]');
      if (dm) { if (!(S.run && S.run.demo)) load(dm.dataset.demo, true); return; }
      const act = e.target.closest('[data-act]');
      if (act) {
        const i = +act.dataset.i, what = act.dataset.act;
        if (what === 'run') { if (S.edit != null) endEdit(); startRun(i); render(); showCalc(); }
        else if (what === 'edit') startEdit(i);
        else if (what === 'done') { endEdit(); render(); }
        else if (what === 'clear') {
          if (S.confirm === i) {
            S.confirm = null;
            if (S.run && S.run.idx === i) stopRun();
            if (S.lastRun && S.lastRun.idx === i) S.lastRun = null;
            S.slots[i] = emptySlot(); save();
          } else { S.confirm = i; clearTimeout(confirmT); confirmT = setTimeout(() => { S.confirm = null; render(); }, 3500); }
          render();
        }
        return;
      }
      const em = e.target.closest('[data-emode]');
      if (em && S.edit != null) { S.slots[S.edit].mode = em.dataset.emode; edChanged(); render(); return; }
      if (e.target.closest('[data-edone]')) { endEdit(); render(); }
    });
    $('slotList').addEventListener('input', (e) => {
      const n = e.target.closest('[data-name]');
      if (n) { S.slots[+n.dataset.name].name = n.value; save(); }
    });
    $('slotList').addEventListener('focusout', () => setTimeout(render, 0));
    const ed = $('ed');
    ed.addEventListener('input', () => { edChanged(); renderEdbar(); renderSlots(); });
    ed.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); endEdit(); render(); } });
    const lin = $('lcdIn');
    lin.addEventListener('beforeinput', (e) => {
      if (S.menu || S.edit != null || (S.run && S.run.status !== 'input')) { e.preventDefault(); return; }
      if (!S.run && S.fresh && e.inputType === 'insertText' && e.data) { e.preventDefault(); S.toast = ''; S.note = ''; ins(e.data, /^[+\-*/^×÷]/.test(e.data)); render(); }
    });
    lin.addEventListener('input', () => {
      S.toast = ''; S.note = '';
      if (S.run) { S.runInput = lin.value; S.run.inputErr = null; }
      else { S.input = lin.value; S.fresh = false; S.histIdx = null; }
      resetViews();
      render();
    });
    lin.addEventListener('keydown', (e) => {
      const map = { Enter: 'exe', Escape: 'ac', ArrowUp: 'up', ArrowDown: 'down' };
      if (map[e.key]) { e.preventDefault(); press(map[e.key]); }
    });
    document.addEventListener('keydown', (e) => {
      if (!S.menu || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^\d$/.test(e.key)) { e.preventDefault(); press('k' + e.key); }
      else if (e.key === 'Escape') { e.preventDefault(); press('ac'); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); press(e.key === 'ArrowLeft' ? 'left' : 'right'); }
    });
  }

  // ---------- start ----------
  restore();
  buildStatic();
  wire();
  render();
  let want = null;
  try { want = new URLSearchParams(location.search).get('p'); } catch (e) { want = null; }
  if (want && LIBMAP[want]) load(want, false, true);
  window.FXHome = { press, load, state: S, LIB };
})();
