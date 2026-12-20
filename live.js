// ============================================================================
// SemiLab — 실시간 반도체 시황 · 최신 뉴스 피드 & 자정 자동 갱신 일일 챌린지 엔진
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('live-ticker-grid')) {
    initLiveMarketFeed();
  }
  if (document.getElementById('daily-challenge-box')) {
    initDailyChallenge();
  }
});

// 로컬 더블클릭(file://) 환경에서도 즉시 표시되는 최신 수집 스냅샷 폴백
const FALLBACK_LIVE_DATA = {
  updated_at: '2026-12-20 18:27 KST',
  fx: { usd_krw: 1347.0, jpy100_krw: 828.5, eur_krw: 1432.9 },
  quotes: [
    { symbol: '005930.KS', name: '삼성전자', currency: 'KRW', market: 'KOSPI', sector: '메모리 · 파운드리 IDM', price: 178100, change_pct: -0.5, high_52w: 374500, low_52w: 109300, spark: [193200, 195500, 201000, 188800, 185500, 187000, 182400, 186900, 175900, 175500, 171700, 174000, 179000, 178100] },
    { symbol: '000660.KS', name: 'SK하이닉스', currency: 'KRW', market: 'KOSPI', sector: 'HBM · 서버 DRAM', price: 1225000, change_pct: 0.08, high_52w: 2987000, low_52w: 567000, spark: [1260000, 1291000, 1337000, 1253000, 1234000, 1270000, 1229000, 1268000, 1165000, 1191000, 1155000, 1176000, 1224000, 1225000] },
    { symbol: '042700.KQ', name: '한미반도체', currency: 'KRW', market: 'KOSDAQ', sector: 'HBM TC 본더 장비', price: 151000, change_pct: -15.92, high_52w: 426000, low_52w: 118300, spark: [173400, 176500, 183200, 169100, 167500, 171000, 171500, 170400, 158900, 164900, 162900, 171300, 179600, 151000] },
    { symbol: '058470.KQ', name: '리노공업', currency: 'KRW', market: 'KOSDAQ', sector: '검사 프로브 · 소켓', price: 54700, change_pct: -1.08, high_52w: 129000, low_52w: 43150, spark: [53200, 53600, 56300, 52200, 52300, 54200, 52300, 54100, 50300, 52000, 52400, 52800, 55300, 54700] },
    { symbol: '036930.KQ', name: '주성엔지니어링', currency: 'KRW', market: 'KOSDAQ', sector: 'ALD 원자층 증착 장비', price: 151700, change_pct: -1.56, high_52w: 284000, low_52w: 27250, spark: [163700, 165500, 171400, 154600, 145500, 154900, 150700, 151200, 137100, 142000, 145800, 149400, 154100, 151700] },
    { symbol: '005290.KQ', name: '동진쎄미켐', currency: 'KRW', market: 'KOSDAQ', sector: 'EUV 포토레지스트 소재', price: 35350, change_pct: -0.14, high_52w: 72200, low_52w: 30500, spark: [35900, 36250, 37750, 35300, 35400, 37000, 35950, 35900, 33000, 33900, 34300, 34750, 35400, 35350] },
    { symbol: 'NVDA', name: 'NVIDIA', currency: 'USD', market: 'NASDAQ', sector: '데이터센터 병렬 GPU', price: 141.22, change_pct: 2.5, high_52w: 243.37, low_52w: 118.25, spark: [156.67, 151.72, 150.57, 138.81, 130.87, 129.86, 132.82, 125.57, 127.53, 123.62, 119.22, 123.28, 137.77, 141.22] },
    { symbol: 'TSM', name: 'TSMC', currency: 'USD', market: 'NYSE', sector: '3nm · 2nm 파운드리', price: 355.06, change_pct: -0.56, high_52w: 487.47, low_52w: 291.21, spark: [378.32, 370.61, 376.05, 358.41, 340.8, 337.64, 341.43, 324.26, 330.97, 323.2, 317.41, 333.4, 357.07, 355.06] },
    { symbol: 'ASML', name: 'ASML', currency: 'USD', market: 'NASDAQ', sector: '13.5nm EUV 노광장비', price: 1434.43, change_pct: 2.74, high_52w: 1999.96, low_52w: 1050.0, spark: [1332.5, 1311.45, 1368.22, 1323.35, 1333.57, 1329.57, 1309.24, 1247.01, 1313.11, 1271.57, 1271.99, 1329.46, 1396.2, 1434.43] },
    { symbol: 'AMD', name: 'AMD', currency: 'USD', market: 'NASDAQ', sector: '칩렛 서버 · PC CPU/GPU', price: 512.84, change_pct: 1.12, high_52w: 658.52, low_52w: 188.22, spark: [463.7, 457.75, 490.43, 451.14, 428.69, 418.96, 437.85, 407.45, 420.28, 408.5, 415.79, 454.45, 507.18, 512.84] },
    { symbol: 'AVGO', name: 'Broadcom', currency: 'USD', market: 'NASDAQ', sector: '맞춤형 ASIC · 네트워크칩', price: 391.05, change_pct: 0.51, high_52w: 495.0, low_52w: 278.0, spark: [341.86, 340.36, 344.08, 317.18, 310.22, 312.04, 316.37, 322.66, 350.8, 348.12, 349.95, 360.68, 389.05, 391.05] },
    { symbol: 'MU', name: 'Micron', currency: 'USD', market: 'NASDAQ', sector: '미국 DRAM · HBM3E', price: 806.37, change_pct: -6.22, high_52w: 1255.0, low_52w: 268.29, spark: [731.58, 719.51, 761.1, 727.08, 678.12, 665.15, 739.08, 709.77, 756.75, 739.65, 743.26, 801.79, 859.81, 806.37] },
    { symbol: 'SOXX', name: '반도체 지수(SOXX)', currency: 'USD', market: 'ETF', sector: '글로벌 반도체 벤치마크', price: 148.74, change_pct: -0.03, high_52w: 218.65, low_52w: 100.37, spark: [144.86, 141.16, 147.3, 137.6, 131.86, 130.95, 135.55, 128.74, 133.75, 129.36, 128.4, 136.84, 148.78, 148.74] }
  ],
  news: [
    { title: '마이크론, 미국내 첫 HBM 패키징공장…한국 장비업계에 새 기회', source: '연합뉴스', link: 'https://news.google.com/search?q=%EB%B0%98%EB%8F%84%EC%B2%B4+HBM&hl=ko&gl=KR&ceid=KR:ko', date: '2026-12-19' },
    { title: '삼성·TSMC, 美 텍사스에 팹 증설…반도체 인력 쟁탈전 본격화', source: '글로벌이코노믹', link: 'https://news.google.com/search?q=TSMC+%ED%8C%8C%EC%9A%B4%EB%93%9C%EB%A6%AC&hl=ko&gl=KR&ceid=KR:ko', date: '2026-12-20' },
    { title: '사상 최대 실적 쓴 K-반도체… HBM4·비메모리·인프라 3색 승부수', source: '디지털데일리', link: 'https://news.google.com/search?q=HBM4+%EB%B0%98%EB%8F%84%EC%B2%B4&hl=ko&gl=KR&ceid=KR:ko', date: '2026-12-19' },
    { title: '고환율 수혜는 반도체·조선 등 수출 주력 업종에 집중', source: '한국경제', link: 'https://news.google.com/search?q=%EB%B0%98%EB%8F%84%EC%B2%B4+%EC%88%98%EC%B6%9C&hl=ko&gl=KR&ceid=KR:ko', date: '2026-12-20' }
  ]
};

async function initLiveMarketFeed() {
  const gridEl = document.getElementById('live-ticker-grid');
  const timeEl = document.getElementById('live-updated-at');
  const newsEl = document.getElementById('live-news-list');

  let data = FALLBACK_LIVE_DATA;

  // 1. GitHub Actions가 매시간 갱신하는 live_market.json 실시간 로드
  try {
    const resp = await fetch(`./live_market.json?t=${Date.now()}`, { cache: 'no-store' });
    if (resp.ok) {
      const json = await resp.json();
      if (json && Array.isArray(json.quotes) && json.quotes.length > 0) {
        data = json;
      }
    }
  } catch (_) {}

  // 2. 브라우저 직접 실시간 환율(USD/KRW) CORS 갱신 시도
  try {
    const fxResp = await fetch('https://api.frankfurter.dev/v1/latest?base=USD&symbols=KRW,JPY,EUR');
    if (fxResp.ok) {
      const fxJson = await fxResp.json();
      if (fxJson?.rates?.KRW) {
        data.fx = {
          usd_krw: Number(fxJson.rates.KRW.toFixed(1)),
          jpy100_krw: Number(((fxJson.rates.KRW / fxJson.rates.JPY) * 100).toFixed(1)),
          eur_krw: Number((fxJson.rates.KRW / fxJson.rates.EUR).toFixed(1))
        };
      }
    }
  } catch (_) {}

  window.SEMILAB_LIVE_DATA = data;
  window.dispatchEvent(new CustomEvent('semilab:live-ready', { detail: data }));

  renderTickers(gridEl, timeEl, data);
  if (newsEl) renderNews(newsEl, data.news || []);
}

function buildSparkSvg(spark, cls) {
  const arr = Array.isArray(spark) && spark.length >= 2 ? spark : [10, 10.2, 10.1, 10.4];
  const minV = Math.min(...arr);
  const maxV = Math.max(...arr);
  const span = maxV - minV || 1;
  const W = 54, H = 18;
  const pts = arr.map((v, i) => {
    const x = ((i / (arr.length - 1)) * W).toFixed(1);
    const y = (H - 2 - ((v - minV) / span) * (H - 4)).toFixed(1);
    return `${x},${y}`;
  }).join(' ');
  const stroke = cls === 'up' ? 'var(--success)' : (cls === 'down' ? 'var(--danger)' : 'var(--primary)');
  return `<svg class="ticker-spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline fill="none" stroke="${stroke}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/></svg>`;
}

function renderTickers(gridEl, timeEl, data) {
  if (timeEl) {
    timeEl.textContent = `기준: ${data.updated_at || '실시간'} · 원/달러 ${data.fx?.usd_krw?.toLocaleString() || '1,347.0'}원`;
  }

  const fxCard = `
    <div class="ticker-chip">
      <span class="ticker-name">원/달러 환율 (USD)</span>
      <div class="ticker-price-row">
        <span class="ticker-price">${(data.fx?.usd_krw || 1347.0).toLocaleString()}원</span>
        <span class="ticker-chg flat">100엔 ${Math.round(data.fx?.jpy100_krw || 828)}원</span>
      </div>
    </div>
  `;

  const preferred = ['005930.KS', '000660.KS', '042700.KQ', '058470.KQ', 'NVDA', 'TSM', 'ASML', 'AMD', 'MU'];
  const quotesPool = data.quotes || [];
  const pickedQuotes = preferred
    .map((sym) => quotesPool.find((x) => x.symbol === sym))
    .filter(Boolean);
  const displayQuotes = pickedQuotes.length >= 9 ? pickedQuotes.slice(0, 9) : quotesPool.slice(0, 9);

  const stockCards = displayQuotes.map((q) => {
    const pStr = q.currency === 'KRW'
      ? `${Number(q.price).toLocaleString()}원`
      : `$${Number(q.price).toFixed(2)}`;
    const chg = Number(q.change_pct || 0);
    const cls = chg > 0 ? 'up' : (chg < 0 ? 'down' : 'flat');
    const sign = chg > 0 ? '+' : '';
    return `
      <div class="ticker-chip">
        <div class="ticker-top-row">
          <span class="ticker-name">${q.name}</span>
          ${buildSparkSvg(q.spark, cls)}
        </div>
        <div class="ticker-price-row">
          <span class="ticker-price">${pStr}</span>
          <span class="ticker-chg ${cls}">${sign}${chg.toFixed(2)}%</span>
        </div>
      </div>
    `;
  }).join('');

  gridEl.innerHTML = fxCard + stockCards;
}

function renderNews(newsEl, list) {
  if (!list.length) {
    newsEl.innerHTML = `<li class="news-item"><strong>최신 반도체 뉴스 피드를 불러오는 중입니다.</strong></li>`;
    return;
  }
  newsEl.innerHTML = list.slice(0, 5).map((n) => `
    <li>
      <a href="${n.link}" target="_blank" rel="noopener noreferrer" class="news-item">
        <strong>${n.title}</strong>
        <span class="news-meta">${n.source} · ${n.date}</span>
      </a>
    </li>
  `).join('');
}

// ============================================================================
// 매일 자정(00:00 KST) 자동 교체되는 '오늘의 반도체 3문항 일일 챌린지'
// ============================================================================
const DAILY_POOL = [
  { q: '실리콘(Si) 결정에 15족 원소인 인(P)을 도핑했을 때 다수 캐리어가 전자가 되는 반도체는?', opts: ['N형 반도체', 'P형 반도체', '진성 반도체', '절연체'], ans: 0, exp: '인(P)은 최외각 전자가 5개여서 자유전자가 남는 N형(Negative) 반도체가 됩니다.' },
  { q: 'DRAM 여러 개를 수직 적층하고 실리콘 관통 전극(TSV)으로 연결해 대역폭을 넓힌 메모리는?', opts: ['SRAM', 'HBM', 'NOR 플래시', 'EEPROM'], ans: 1, exp: 'HBM(High Bandwidth Memory)은 수직 적층과 TSV 미세 전극으로 입출력 통로를 극대화합니다.' },
  { q: '7nm 이하 선단 공정에 쓰이는 극자외선(EUV) 노광 광원의 파장은 약 얼마인가?', opts: ['365 nm', '193 nm', '13.5 nm', '1.2 mm'], ans: 2, exp: 'EUV 리소그래피는 13.5nm 초단파장 극자외선을 진공 반사 광학계로 투영합니다.' },
  { q: '웨이퍼 표면을 화학 반응과 기계적 마찰로 동시에 갈아내어 평탄하게 만드는 공정은?', opts: ['CMP 공정', '다이싱 공정', '와이어 본딩', '스핀 코팅'], ans: 0, exp: 'CMP(Chemical Mechanical Planarization)는 다층 배선 적층 전 표면을 거울처럼 평탄화합니다.' },
  { q: '설계만 전문으로 하는 팹리스의 논리 설계도를 파운드리 공정 규칙에 맞게 물리 도면으로 변환하는 기업은?', opts: ['OSAT', '디자인하우스(DSP)', '웨이퍼 제조사', '특수가스 공급사'], ans: 1, exp: '디자인하우스는 팹리스와 파운드리 사이를 잇는 물리 설계 최적화 파트너입니다.' },
  { q: '디지털 논리 게이트 중 입력 A=1, B=1 일 때 출력이 0이 되고, 나머지 경우에 모두 1이 되는 범용 게이트는?', opts: ['AND', 'OR', 'NAND', 'BUFFER'], ans: 2, exp: 'NAND 게이트는 AND의 반대 출력을 내며, NAND 조합만으로 모든 디지털 회로를 만들 수 있습니다.' },
  { q: '3나노 이하 공정에서 게이트가 전류 채널의 상하좌우 4면을 모두 감싸 누설 전류를 억제하는 구조는?', opts: ['평면 MOSFET', 'FinFET', 'GAA (나노시트)', '다이오드'], ans: 2, exp: 'GAA(Gate-All-Around)는 3면을 감싸는 FinFET보다 뛰어난 전류 제어 특성을 제공합니다.' },
  { q: '웨이퍼 단위 전기적 검사(EDS)에서 각 다이(Die)의 좌표를 바늘로 접촉해 신호를 전달하는 핵심 부품은?', opts: ['프로브 카드(Probe Card)', '포토마스크', '블랭크마스크', '펠리클'], ans: 0, exp: '프로브 카드의 미세 탐침이 웨이퍼 패드에 접촉하여 칩의 정상 동작 여부를 판별합니다.' },
  { q: '이진수 4비트 2의 보수 표현에서 1111₂ 이 나타내는 부호 있는 10진수 값은?', opts: ['+15', '-1', '-7', '-8'], ans: 1, exp: '2의 보수 체계에서 모든 비트가 1인 이진수(1111₂)는 항상 -1을 나타냅니다.' },
  { q: '노광 공정 중 포토마스크 표면에 먼지가 내려앉아 웨이퍼에 초점이 맺히는 것을 막아주는 얇은 보호막 부품은?', opts: ['펠리클 (Pellicle)', '포커스 링', '샤워헤드', '솔더볼'], ans: 0, exp: '펠리클은 마스크 위 일정 높이에 씌우는 초박막 보호 필름으로 노광 수율을 높여줍니다.' },
  { q: '원자 단위로 한 층씩 균일하게 박막을 증착하여 초미세 깊은 홈(트렌치) 내부까지 코팅하는 증착 기술은?', opts: ['ALD (원자층 증착)', '단순 열건조', '기계 절삭', '레이저 마킹'], ans: 0, exp: 'ALD(Atomic Layer Deposition)는 자기제한적 표면 반응을 통해 원자층 두께로 정밀 증착합니다.' },
  { q: '대면적 멀티칩 패키징에서 열에 의한 기판 휨(Warpage)을 막기 위해 플라스틱 유기기판 대신 도입되는 차세대 소재는?', opts: ['종이 기판', '반도체 유리기판', '고무 기판', '목재 기판'], ans: 1, exp: '유리기판은 열팽창이 적고 표면이 매끄러워 초미세 배선 패키징에 매우 유리합니다.' },
  { q: '전원이 꺼져도 데이터가 지워지지 않아 SSD와 스마트폰 저장공간으로 사용되는 비휘발성 메모리는?', opts: ['DRAM', 'SRAM', 'NAND 플래시', '캐시 메모리'], ans: 2, exp: 'NAND 플래시는 전하 저장층에 전자를 가두어 비휘발성 대용량 저장을 구현합니다.' },
  { q: '플라즈마 건식 식각 챔버 내부에서 웨이퍼 테두리를 둘러싸 플라즈마 밀도를 균일하게 맞춰주는 소모성 부품은?', opts: ['포커스 링 (Focus Ring)', '리드프레임', '방열판', '히트파이프'], ans: 0, exp: '포커스 링이 마모되면 가장자리 전기장이 왜곡되어 Edge-Ring(외곽 링) 불량이 증가합니다.' },
  { q: '두 1비트 이진수 A=1, B=1을 반가산기(Half Adder)에 입력했을 때 합(Sum)과 자리올림(Carry) 출력은?', opts: ['Sum=1, Carry=0', 'Sum=0, Carry=1', 'Sum=1, Carry=1', 'Sum=0, Carry=0'], ans: 1, exp: '1 + 1 = 10₂ 이므로 일의 자리 합(XOR)은 0, 자리올림(AND)은 1이 출력됩니다.' }
];

function getKstDateInfo() {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const kst = new Date(utcMs + 9 * 3600000);
  const y = kst.getFullYear();
  const m = String(kst.getMonth() + 1).padStart(2, '0');
  const d = String(kst.getDate()).padStart(2, '0');
  const dateKey = `${y}-${m}-${d}`;

  const nextMidnight = new Date(kst);
  nextMidnight.setHours(24, 0, 0, 0);
  const remainSec = Math.max(0, Math.floor((nextMidnight - kst) / 1000));
  return { dateKey, month: m, day: d, remainSec };
}

function pickDailyIndices(dateKey, total) {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const picked = [];
  let cur = Math.abs(hash);
  while (picked.length < 3) {
    const idx = cur % total;
    if (!picked.includes(idx)) picked.push(idx);
    cur = (cur * 1103515245 + 12345) & 0x7fffffff;
  }
  return picked;
}

function initDailyChallenge() {
  const boxEl = document.getElementById('daily-challenge-box');
  const timerEl = document.getElementById('daily-countdown');
  const streakEl = document.getElementById('daily-streak-pill');
  const SAVE_KEY = 'semilab_daily_v1';

  const info = getKstDateInfo();
  const qIndices = pickDailyIndices(info.dateKey, DAILY_POOL.length);
  const todayQs = qIndices.map((i) => DAILY_POOL[i]);

  let saved = { lastDate: '', streak: 0, results: [] };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch (_) {}

  let step = 0;
  let results = saved.lastDate === info.dateKey && Array.isArray(saved.results) ? saved.results : [];

  function updateCountdown() {
    const cur = getKstDateInfo();
    const hrs = String(Math.floor(cur.remainSec / 3600)).padStart(2, '0');
    const mins = String(Math.floor((cur.remainSec % 3600) / 60)).padStart(2, '0');
    const secs = String(cur.remainSec % 60).padStart(2, '0');
    if (timerEl) timerEl.textContent = `다음 문제 갱신 ${hrs}:${mins}:${secs}`;
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  function render() {
    if (streakEl) {
      streakEl.textContent = saved.streak > 0 ? `연속 ${saved.streak}일 달성` : `${Number(info.month)}월 ${Number(info.day)}일 문제`;
    }

    if (results.length >= 3) {
      const correctCnt = results.filter(Boolean).length;
      const blocks = results.map((ok) => ok ? '■(정답)' : '□(오답)').join(' ');
      boxEl.innerHTML = `
        <div class="control-box" style="margin-bottom:0;text-align:center;">
          <span class="section-kicker">${info.dateKey} DAILY COMPLETE</span>
          <h4 style="font-size:1.12rem;margin:4px 0 6px;">오늘의 3문항 챌린지 완료 (${correctCnt} / 3 정답)</h4>
          <p class="mono-val" style="margin-bottom:10px;">${blocks}</p>
          <p style="font-size:0.81rem;color:var(--text-sub);margin-bottom:12px;">자정(00:00)이 지나면 새로운 3문제가 출제됩니다.</p>
          <button id="daily-share-btn" type="button" class="btn btn-primary" style="font-size:0.82rem;padding:8px 14px;">오늘의 기록 복사해 공유하기</button>
        </div>
      `;
      document.getElementById('daily-share-btn').addEventListener('click', (e) => {
        const mark = results.map((ok) => ok ? '[O]' : '[X]').join(' ');
        const txt = `[SemiLab ${Number(info.month)}월 ${Number(info.day)}일 일일 반도체 챌린지]\n결과: ${mark} (${correctCnt}/3 정답 · 연속 ${saved.streak}일째)\n오늘의 문제 풀어보기: https://kimsihoo110214-eng.github.io/`;
        copyTextSafe(txt, () => {
          e.target.textContent = '클립보드에 복사되었습니다';
        });
      });
      return;
    }

    step = results.length;
    const item = todayQs[step];
    boxEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--text-muted);margin-bottom:6px;font-weight:600;">
        <span>오늘의 문항 ${step + 1} / 3</span>
        <span>${info.dateKey} KST</span>
      </div>
      <p style="font-size:0.92rem;font-weight:700;margin-bottom:10px;line-height:1.45;">${item.q}</p>
      <div id="daily-opts">
        ${item.opts.map((o, idx) => `<button type="button" class="quiz-opt" data-dopt="${idx}" style="padding:9px 12px;font-size:0.84rem;margin-bottom:6px;">${idx + 1}. ${o}</button>`).join('')}
      </div>
      <div id="daily-exp" class="note-box hidden" style="margin-top:8px;font-size:0.8rem;"></div>
      <button id="daily-next" type="button" class="btn btn-primary hidden" style="width:100%;margin-top:8px;padding:8px;font-size:0.82rem;">다음 →</button>
    `;

    const optsBtns = boxEl.querySelectorAll('[data-dopt]');
    const expEl = document.getElementById('daily-exp');
    const nextBtn = document.getElementById('daily-next');

    optsBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const choice = Number(btn.dataset.dopt);
        optsBtns.forEach((b) => { b.disabled = true; });
        const ok = choice === item.ans;
        if (ok) btn.classList.add('correct');
        else {
          btn.classList.add('wrong');
          optsBtns[item.ans].classList.add('correct');
        }
        results.push(ok);
        expEl.textContent = item.exp;
        expEl.classList.remove('hidden');

        if (results.length === 3) {
          // 어제 풀었으면 연속 출석 +1, 아니면 1일째
          const prevDate = new Date(info.dateKey);
          prevDate.setDate(prevDate.getDate() - 1);
          const yKey = prevDate.toISOString().slice(0, 10);
          const newStreak = saved.lastDate === yKey ? (saved.streak || 0) + 1 : 1;
          saved = { lastDate: info.dateKey, streak: newStreak, results };
          try { localStorage.setItem(SAVE_KEY, JSON.stringify(saved)); } catch (_) {}
          nextBtn.textContent = '오늘의 결과 보기';
        }
        nextBtn.classList.remove('hidden');
      });
    });

    nextBtn.addEventListener('click', render);
  }

  render();
}
