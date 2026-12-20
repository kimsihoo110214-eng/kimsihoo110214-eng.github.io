// ============================================================================
// SemiLab — 반도체 실전 모의투자 리그 (실시간 주가 · 원/달러 환율 · 업황 속보 엔진)
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('inv-price-canvas')) {
    initSemiconductorInvestGame();
  }
});

const INV_STORAGE_KEY = 'semilab_invest_portfolio_v1';
const INV_BOARD_KEY = 'semilab_invest_board_v1';
const INITIAL_CASH_KRW = 50000000; // 초기 시드 5,000만 원

function escInvHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function fmtKrw(val) {
  const n = Math.round(Number(val) || 0);
  const sign = n < 0 ? '-' : '';
  return `${sign}${Math.abs(n).toLocaleString()}원`;
}

function fmtNative(price, currency) {
  if (currency === 'KRW') return `${Math.round(price).toLocaleString()}원`;
  return `$${Number(price).toFixed(2)}`;
}

// 주말·장외 GAME 모드에서 발생하는 실제 반도체 산업 구조 기반 업황 촉매 시나리오
const INDUSTRY_CATALYSTS = [
  {
    title: '[공시] 차세대 HBM4 12단·16단 양산 수율 목표치 조기 돌파',
    desc: '고대역폭 메모리 적층 수율 개선과 TC 본더 발주 확대로 메모리·후공정 장비 섹터에 강한 매수세가 유입됩니다.',
    impacts: { '000660.KS': 0.048, '042700.KQ': 0.062, MU: 0.041, '005930.KS': 0.025, NVDA: 0.022 }
  },
  {
    title: '[수주] 글로벌 파운드리 2nm GAA 라인용 High-NA EUV 추가 반입 확정',
    desc: '선단 노광·원자층 증착(ALD)·EUV 감광액 공급망의 신규 수주 모멘텀이 부각됩니다.',
    impacts: { ASML: 0.046, TSM: 0.035, '036930.KQ': 0.052, '005290.KQ': 0.039, '058470.KQ': 0.024 }
  },
  {
    title: '[거시] 원/달러 환율 강세 전환 (+2.4%) — 수출 반도체 원화 채산성 개선',
    desc: '달러 강세로 해외 매출 비중이 높은 국내 메모리·소부장 수출주와 미국 달러 표시 보유 주식의 원화 환산 가치가 상승합니다.',
    fxDelta: 0.024,
    impacts: { '005930.KS': 0.022, '000660.KS': 0.026, '058470.KQ': 0.019 }
  },
  {
    title: '[업황] 하이퍼스케일 데이터센터 맞춤형 ASIC · 광 인터커넥트 설비투자 상향',
    desc: '대형 클라우드 사업자들이 병렬 가속기와 고속 네트워크 칩 자본지출(CapEx) 가이던스를 일제히 상향했습니다.',
    impacts: { NVDA: 0.049, AVGO: 0.054, AMD: 0.038, TSM: 0.029 }
  },
  {
    title: '[조정] PC · 중저가 스마트폰 고객사 분기 재고 조정 및 판가 협상 지연',
    desc: '범용 레거시 메모리와 소비자용 프로세서 수요 둔화 우려로 차익실현 매물이 출회됩니다.',
    impacts: { '005930.KS': -0.028, MU: -0.036, AMD: -0.029, '005290.KQ': -0.018 }
  },
  {
    title: '[기술] 온디바이스 및 R&D 신제품 칩 검증용 테스트 소켓 · 프로브 카드 주문 급증',
    desc: '다품종 시스템 반도체 시제품 테스트 수요 확대로 고마진 검사 부품사 실적이 시장 기대치를 상회했습니다.',
    impacts: { '058470.KQ': 0.055, AVGO: 0.024, TSM: 0.018 }
  },
  {
    title: '[거시] 미국 국채금리 반등에 따른 글로벌 기술주 단기 변동성 확대',
    desc: '고밸류에이션 장비·팹리스 종목 중심으로 단기 기관 리밸런싱 매도세가 유입되고 원/달러 환율이 소폭 조정됩니다.',
    fxDelta: -0.012,
    impacts: { NVDA: -0.034, ASML: -0.027, '042700.KQ': -0.038, AVGO: -0.025 }
  },
  {
    title: '[반등] 서버용 고용량 DDR5 및 엔터프라이즈 SSD 분기 고정거래가격 인상',
    desc: '데이터센터 스토리지 교체 주기가 맞물리며 메모리 3사의 영업이익률 컨센서스가 일제히 상향 조정됩니다.',
    impacts: { '005930.KS': 0.042, '000660.KS': 0.038, MU: 0.047, '036930.KQ': 0.031 }
  }
];

function getFundTier(totalKrw) {
  if (totalKrw >= 100000000) return '소버린 반도체 거장';
  if (totalKrw >= 75000000) return '글로벌 실리콘 파트너';
  if (totalKrw >= 60000000) return '클린룸 펀드 디렉터';
  if (totalKrw >= 53000000) return '선임 섹터 매니저';
  return '주니어 애널리스트';
}

function initSemiconductorInvestGame() {
  const CW = 560, CH = 215;
  const chartCanvas = document.getElementById('inv-price-canvas');
  const cCtx = setupHiDPICanvas(chartCanvas, CW, CH);
  const invCoachMsgEl = document.getElementById('inv-coach-msg');

  // DOM 참조
  const sfTotalEl = document.getElementById('inv-sf-total');
  const sfPnlEl = document.getElementById('inv-sf-pnl');
  const sfCashEl = document.getElementById('inv-sf-cash');
  const sfFxEl = document.getElementById('inv-sf-fx');
  const sfTierEl = document.getElementById('inv-sf-tier');

  const modeLiveBtn = document.getElementById('inv-mode-live');
  const modeGameBtn = document.getElementById('inv-mode-game');
  const syncBtn = document.getElementById('inv-sync-btn');
  const syncStatusEl = document.getElementById('inv-sync-status');
  const resetBtn = document.getElementById('inv-reset-btn');

  const rivalBannerEl = document.getElementById('inv-rival-banner');
  const rivalTitleEl = document.getElementById('inv-rival-title');
  const rivalDescEl = document.getElementById('inv-rival-desc');
  const rivalBadgeEl = document.getElementById('inv-rival-badge');

  const toastEl = document.getElementById('inv-news-toast');
  const toastTitleEl = document.getElementById('inv-toast-title');
  const toastDescEl = document.getElementById('inv-toast-desc');
  const nextCatalystBtn = document.getElementById('inv-next-catalyst');

  const soxxPillEl = document.getElementById('inv-soxx-pill');
  const watchlistEl = document.getElementById('inv-watchlist');

  const selMetaEl = document.getElementById('inv-sel-meta');
  const selNameEl = document.getElementById('inv-sel-name');
  const selPriceEl = document.getElementById('inv-sel-price');
  const selChgEl = document.getElementById('inv-sel-chg');
  const sel52wEl = document.getElementById('inv-sel-52w');
  const sel52wBarEl = document.getElementById('inv-sel-52w-bar');
  const selHoldingEl = document.getElementById('inv-sel-holding');
  const selPnlEl = document.getElementById('inv-sel-pnl');

  const tabBuyBtn = document.getElementById('inv-tab-buy');
  const tabSellBtn = document.getElementById('inv-tab-sell');
  const qtyInputEl = document.getElementById('inv-qty-input');
  const maxAvailEl = document.getElementById('inv-max-avail');
  const ordUnitEl = document.getElementById('inv-ord-unit');
  const ordFeeEl = document.getElementById('inv-ord-fee');
  const ordTotalEl = document.getElementById('inv-ord-total');
  const submitOrderBtn = document.getElementById('inv-submit-order');
  const orderMsgEl = document.getElementById('inv-order-msg');

  const posCountEl = document.getElementById('inv-pos-count');
  const allocLabelsEl = document.getElementById('inv-alloc-labels');
  const allocBarEl = document.getElementById('inv-alloc-bar');
  const holdingsBodyEl = document.getElementById('inv-holdings-body');

  const rankBadgeEl = document.getElementById('inv-rank-badge');
  const boardBoxEl = document.getElementById('inv-leaderboard-box');
  const nickInputEl = document.getElementById('inv-nick-input');
  const shareBtn = document.getElementById('inv-share-btn');
  const shareMsgEl = document.getElementById('inv-share-msg');
  const logListEl = document.getElementById('inv-trade-log');

  // 1:1 친구 수익률 도전장 URL 파싱 (?rival=시후캐피탈&ret=12.4&asset=56200000&pick=SK하이닉스)
  let urlRival = null;
  try {
    const p = new URLSearchParams(window.location.search);
    const rName = (p.get('rival') || '').trim().slice(0, 14);
    const rRet = Number(p.get('ret'));
    if (rName && Number.isFinite(rRet)) {
      urlRival = {
        name: rName,
        retPct: Math.max(-95, Math.min(999, Number(rRet.toFixed(2)))),
        asset: Math.max(0, Math.round(Number(p.get('asset')) || INITIAL_CASH_KRW * (1 + rRet / 100))),
        pick: (p.get('pick') || '반도체 포트폴리오').trim().slice(0, 20)
      };
    }
  } catch (_) {}

  // 시장 데이터 상태 (FALLBACK_LIVE_DATA로 즉시 부팅 후 live_market.json & 실시간 환율로 덮어씀)
  let baseUsdKrw = FALLBACK_LIVE_DATA?.fx?.usd_krw || 1347.0;
  let simFxMult = 1.0;
  let soxxQuote = { price: 148.74, change_pct: -0.03 };
  let stocks = [];
  let mode = 'LIVE'; // 'LIVE' (100% 실제 시장가) | 'GAME' (실제 시장가 기준 실시간 호가·공시 시뮬레이션)
  let marketFilter = 'ALL';
  let selectedSym = '005930.KS';
  let orderSide = 'BUY'; // 'BUY' | 'SELL'
  let catalystIdx = 0;
  let tickTimerId = null;
  let catalystCounter = 0;

  function ingestLivePayload(data) {
    if (!data) return;
    if (data.fx?.usd_krw) {
      baseUsdKrw = Number(data.fx.usd_krw);
    }
    if (Array.isArray(data.quotes) && data.quotes.length > 0) {
      const prevMap = Object.fromEntries(stocks.map((s) => [s.symbol, s]));
      const nextStocks = [];
      data.quotes.forEach((q) => {
        if (q.symbol === 'SOXX') {
          soxxQuote = { price: Number(q.price), change_pct: Number(q.change_pct || 0) };
          return;
        }
        const old = prevMap[q.symbol];
        const baseSpark = Array.isArray(q.spark) && q.spark.length >= 2 ? q.spark.slice() : [Number(q.price), Number(q.price)];
        nextStocks.push({
          symbol: q.symbol,
          name: q.name,
          currency: q.currency || 'KRW',
          market: q.market || (q.currency === 'KRW' ? 'KRX' : 'US'),
          sector: q.sector || '반도체',
          basePrice: Number(q.price),
          baseChg: Number(q.change_pct || 0),
          high52: Number(q.high_52w || Math.max(...baseSpark) * 1.15),
          low52: Number(q.low_52w || Math.min(...baseSpark) * 0.85),
          baseSpark,
          simMult: old ? old.simMult : 1.0,
          simHistory: old ? old.simHistory : baseSpark.slice()
        });
      });
      if (nextStocks.length > 0) {
        stocks = nextStocks;
        if (!stocks.some((s) => s.symbol === selectedSym)) {
          selectedSym = stocks[0].symbol;
        }
      }
    }
  }

  ingestLivePayload(typeof FALLBACK_LIVE_DATA !== 'undefined' ? FALLBACK_LIVE_DATA : null);

  // 포트폴리오 세이브 로드
  function loadPortfolio() {
    const fallback = {
      cashKrw: INITIAL_CASH_KRW,
      holdings: {}, // { [symbol]: { qty, avgNative, avgCostKrw } }
      logs: []
    };
    try {
      const raw = localStorage.getItem(INV_STORAGE_KEY);
      if (!raw) return fallback;
      const p = JSON.parse(raw);
      return {
        cashKrw: Number.isFinite(p.cashKrw) && p.cashKrw >= 0 ? p.cashKrw : INITIAL_CASH_KRW,
        holdings: p.holdings && typeof p.holdings === 'object' ? p.holdings : {},
        logs: Array.isArray(p.logs) ? p.logs.slice(0, 25) : []
      };
    } catch (_) {
      return fallback;
    }
  }

  let portfolio = loadPortfolio();

  function savePortfolio() {
    try {
      localStorage.setItem(INV_STORAGE_KEY, JSON.stringify(portfolio));
    } catch (_) {}
  }

  function loadLeaderboard() {
    const seed = [
      { name: '판교세미펀드', retPct: 14.8 },
      { name: '여의도웨이퍼랩', retPct: 6.4 },
      { name: '테헤란밸류운용', retPct: -2.1 }
    ];
    try {
      const raw = localStorage.getItem(INV_BOARD_KEY);
      if (!raw) return { nick: '', entries: seed };
      const p = JSON.parse(raw);
      return {
        nick: (p.nick || '').slice(0, 14),
        entries: Array.isArray(p.entries) && p.entries.length ? p.entries : seed
      };
    } catch (_) {
      return { nick: '', entries: seed };
    }
  }

  let board = loadLeaderboard();
  if (nickInputEl && board.nick) nickInputEl.value = board.nick;

  function addTradeLog(msg) {
    const now = new Date();
    const t = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const line = `[${t}] ${msg}`;
    portfolio.logs.unshift(line);
    portfolio.logs = portfolio.logs.slice(0, 25);
    renderLogs();
  }

  function renderLogs() {
    if (!portfolio.logs.length) {
      logListEl.innerHTML = `<li>아직 체결된 매매 내역이 없습니다. 원하는 반도체 종목을 선택해 첫 매수를 진행해 보세요.</li>`;
      return;
    }
    logListEl.innerHTML = portfolio.logs.map((l) => `<li>${escInvHtml(l)}</li>`).join('');
  }

  // --------------------------------------------------------------------------
  // 실시간 가격 · 환율 · 수수료 계산 함수
  // --------------------------------------------------------------------------
  function getActiveUsdKrw() {
    const fx = mode === 'LIVE' ? baseUsdKrw : baseUsdKrw * simFxMult;
    return Number(fx.toFixed(1));
  }

  function getStock(sym = selectedSym) {
    return stocks.find((s) => s.symbol === sym) || stocks[0];
  }

  function getActivePriceNative(s) {
    const raw = mode === 'LIVE' ? s.basePrice : s.basePrice * s.simMult;
    if (s.currency === 'KRW') {
      // 한국 호가 단위 반올림 (100원/50원 근사)
      const step = raw >= 100000 ? 100 : (raw >= 10000 ? 50 : 10);
      return Math.max(step, Math.round(raw / step) * step);
    }
    return Math.max(0.5, Number(raw.toFixed(2)));
  }

  function getActiveChangePct(s) {
    if (mode === 'LIVE') return s.baseChg;
    const simDeltaPct = (s.simMult - 1) * 100;
    return Number((s.baseChg + simDeltaPct).toFixed(2));
  }

  function getUnitPriceKrw(s) {
    const native = getActivePriceNative(s);
    return s.currency === 'KRW' ? native : native * getActiveUsdKrw();
  }

  function getFeeRate(s, side) {
    if (s.currency === 'KRW') {
      return side === 'BUY' ? 0.00015 : 0.00165; // 국내 매수 0.015%, 매도(거래세 포함) 0.165%
    }
    return 0.0007; // 미국 주식 매매+환전 우대 수수료 0.07%
  }

  function getMaxBuyQty(s) {
    const unitKrw = getUnitPriceKrw(s);
    const feeRate = getFeeRate(s, 'BUY');
    const costPerShare = unitKrw * (1 + feeRate);
    return costPerShare > 0 ? Math.max(0, Math.floor(portfolio.cashKrw / costPerShare)) : 0;
  }

  function getHeldQty(sym) {
    return portfolio.holdings[sym]?.qty || 0;
  }

  function calcAccountTotals() {
    let krxEval = 0;
    let usdEval = 0;
    Object.keys(portfolio.holdings).forEach((sym) => {
      const h = portfolio.holdings[sym];
      if (!h || h.qty <= 0) return;
      const st = stocks.find((x) => x.symbol === sym);
      if (!st) return;
      const valKrw = getUnitPriceKrw(st) * h.qty;
      if (st.currency === 'KRW') krxEval += valKrw;
      else usdEval += valKrw;
    });
    const totalKrw = portfolio.cashKrw + krxEval + usdEval;
    const pnlKrw = totalKrw - INITIAL_CASH_KRW;
    const retPct = (pnlKrw / INITIAL_CASH_KRW) * 100;
    return { totalKrw, pnlKrw, retPct, krxEval, usdEval };
  }

  // --------------------------------------------------------------------------
  // 실시간 외부 데이터 동기화 (live_market.json + Frankfurter 실시간 환율)
  // --------------------------------------------------------------------------
  async function syncRealMarketQuotes(showToastMsg = false) {
    syncStatusEl.innerHTML = `<i class="live-dot"></i>실시간 시세 조회 중...`;
    let updatedStamp = '';

    try {
      const resp = await fetch(`./live_market.json?t=${Date.now()}`, { cache: 'no-store' });
      if (resp.ok) {
        const json = await resp.json();
        ingestLivePayload(json);
        updatedStamp = json.updated_at || '';
      }
    } catch (_) {}

    try {
      const fxResp = await fetch('https://api.frankfurter.dev/v1/latest?base=USD&symbols=KRW');
      if (fxResp.ok) {
        const fxJson = await fxResp.json();
        if (fxJson?.rates?.KRW) {
          baseUsdKrw = Number(fxJson.rates.KRW.toFixed(1));
        }
      }
    } catch (_) {}

    const now = new Date();
    const hhmmss = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    syncStatusEl.innerHTML = mode === 'LIVE'
      ? `<i class="live-dot"></i>실제 시세 동기화 (${updatedStamp || hhmmss})`
      : `<i class="live-dot"></i>실시간 체결 GAME 가동 중`;

    if (showToastMsg) {
      orderMsgEl.textContent = `최신 실제 시장 시세 및 원/달러 환율(${baseUsdKrw.toLocaleString()}원)을 동기화했습니다.`;
    }
    renderAll();
  }

  // --------------------------------------------------------------------------
  // 매수 · 매도 주문 실행
  // --------------------------------------------------------------------------
  function executeOrder(sym, side, rawQty) {
    const st = getStock(sym);
    if (!st) return;
    const qty = Math.floor(Number(rawQty) || 0);
    if (qty <= 0) {
      orderMsgEl.textContent = '1주 이상의 주문 수량을 입력해 주세요.';
      return;
    }

    const nativePrice = getActivePriceNative(st);
    const unitKrw = getUnitPriceKrw(st);
    const feeRate = getFeeRate(st, side);

    if (side === 'BUY') {
      const grossKrw = unitKrw * qty;
      const feeKrw = Math.round(grossKrw * feeRate);
      const totalCost = Math.round(grossKrw + feeKrw);

      if (totalCost > portfolio.cashKrw) {
        orderMsgEl.textContent = `주문 가능 예수금이 부족합니다. (최대 ${getMaxBuyQty(st).toLocaleString()}주 매수 가능)`;
        return;
      }

      const prev = portfolio.holdings[st.symbol] || { qty: 0, avgNative: 0, avgCostKrw: 0 };
      const nextQty = prev.qty + qty;
      const nextAvgNative = (prev.avgNative * prev.qty + nativePrice * qty) / nextQty;
      const nextAvgCostKrw = (prev.avgCostKrw * prev.qty + unitKrw * qty) / nextQty;

      portfolio.cashKrw -= totalCost;
      portfolio.holdings[st.symbol] = {
        qty: nextQty,
        avgNative: nextAvgNative,
        avgCostKrw: nextAvgCostKrw
      };

      const msg = `[매수 체결] ${st.name} ${qty.toLocaleString()}주 @ ${fmtNative(nativePrice, st.currency)} (결제 ${fmtKrw(totalCost)})`;
      orderMsgEl.textContent = msg;
      addTradeLog(msg);
    } else {
      const prev = portfolio.holdings[st.symbol];
      if (!prev || prev.qty < qty) {
        orderMsgEl.textContent = `보유 수량이 부족합니다. (현재 보유: ${(prev?.qty || 0).toLocaleString()}주)`;
        return;
      }

      const grossKrw = unitKrw * qty;
      const feeKrw = Math.round(grossKrw * feeRate);
      const netProceeds = Math.round(grossKrw - feeKrw);
      const costBasis = Math.round(prev.avgCostKrw * qty);
      const realizedPnl = netProceeds - costBasis;
      const realizedPct = costBasis > 0 ? ((realizedPnl / costBasis) * 100).toFixed(2) : '0.00';

      portfolio.cashKrw += netProceeds;
      prev.qty -= qty;
      if (prev.qty <= 0) {
        delete portfolio.holdings[st.symbol];
      }

      const sign = realizedPnl >= 0 ? '+' : '';
      const msg = `[매도 체결] ${st.name} ${qty.toLocaleString()}주 @ ${fmtNative(nativePrice, st.currency)} (실현손익 ${sign}${fmtKrw(realizedPnl)} · ${sign}${realizedPct}%)`;
      orderMsgEl.textContent = msg;
      addTradeLog(msg);
    }

    savePortfolio();
    renderAll();
  }

  // --------------------------------------------------------------------------
  // GAME 모드: 실제 주가 기준 호가 미세 체결 틱 & 업황 공시 촉매
  // --------------------------------------------------------------------------
  function stepGameTick() {
    if (mode !== 'GAME') return;
    stocks.forEach((s) => {
      const vol = s.currency === 'USD' ? 0.0042 : 0.0038;
      // 과도한 괴리 방지를 위한 약한 평균회귀 + 랜덤 호가 체결
      const revert = (1.0 - s.simMult) * 0.03;
      const shock = (Math.random() - 0.495) * 2 * vol + revert;
      s.simMult = Math.max(0.62, Math.min(1.58, s.simMult * (1 + shock)));
      const curP = getActivePriceNative(s);
      s.simHistory = [...s.simHistory.slice(-21), curP];
    });

    // 환율 미세 호가 변동
    simFxMult = Math.max(0.91, Math.min(1.12, simFxMult * (1 + (Math.random() - 0.5) * 0.0018)));

    catalystCounter += 1;
    if (catalystCounter >= 9) {
      triggerIndustryCatalyst();
    } else {
      renderAll();
    }
  }

  function triggerIndustryCatalyst() {
    catalystCounter = 0;
    const cat = INDUSTRY_CATALYSTS[catalystIdx % INDUSTRY_CATALYSTS.length];
    catalystIdx += 1;

    if (cat.fxDelta) {
      simFxMult = Math.max(0.90, Math.min(1.14, simFxMult * (1 + cat.fxDelta)));
    }
    Object.entries(cat.impacts).forEach(([sym, pct]) => {
      const st = stocks.find((x) => x.symbol === sym);
      if (st) {
        st.simMult = Math.max(0.62, Math.min(1.58, st.simMult * (1 + pct)));
        st.simHistory = [...st.simHistory.slice(-21), getActivePriceNative(st)];
      }
    });

    toastTitleEl.textContent = cat.title;
    toastDescEl.textContent = cat.desc;
    toastEl.classList.remove('hidden');
    renderAll();
  }

  function setMode(nextMode) {
    mode = nextMode;
    modeLiveBtn.className = mode === 'LIVE' ? 'quick-btn primary' : 'quick-btn';
    modeGameBtn.className = mode === 'GAME' ? 'quick-btn primary' : 'quick-btn';

    if (tickTimerId) {
      clearInterval(tickTimerId);
      tickTimerId = null;
    }

    if (mode === 'LIVE') {
      // 실제 시장가 복원
      stocks.forEach((s) => {
        s.simMult = 1.0;
        s.simHistory = s.baseSpark.slice();
      });
      simFxMult = 1.0;
      toastEl.classList.add('hidden');
      syncStatusEl.innerHTML = `<i class="live-dot"></i>실제 시장 시세 LIVE 반영 중`;
    } else {
      syncStatusEl.innerHTML = `<i class="live-dot"></i>실시간 체결 · 속보 GAME 가동 중`;
      triggerIndustryCatalyst();
      tickTimerId = setInterval(stepGameTick, 2000);
    }
    renderAll();
  }

  // --------------------------------------------------------------------------
  // UI & 14일+실시간 캔버스 차트 렌더링
  // --------------------------------------------------------------------------
  function buildMiniSpark(arr, cls) {
    const ptsArr = Array.isArray(arr) && arr.length >= 2 ? arr : [1, 1];
    const minV = Math.min(...ptsArr);
    const maxV = Math.max(...ptsArr);
    const span = maxV - minV || 1;
    const W = 50, H = 16;
    const pts = ptsArr.map((v, i) => `${((i / (ptsArr.length - 1)) * W).toFixed(1)},${(H - 2 - ((v - minV) / span) * (H - 4)).toFixed(1)}`).join(' ');
    const col = cls === 'up' ? 'var(--success)' : (cls === 'down' ? 'var(--danger)' : 'var(--primary)');
    return `<svg class="ticker-spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline fill="none" stroke="${col}" stroke-width="1.7" points="${pts}"/></svg>`;
  }

  function renderWatchlist() {
    const filtered = stocks.filter((s) => {
      if (marketFilter === 'KRW') return s.currency === 'KRW';
      if (marketFilter === 'USD') return s.currency === 'USD';
      if (marketFilter === 'HELD') return getHeldQty(s.symbol) > 0;
      return true;
    });

    if (!filtered.length) {
      watchlistEl.innerHTML = `<div class="muted" style="grid-column:1/-1;padding:12px;">현재 조건에 해당하는 보유 종목이 없습니다.</div>`;
      return;
    }

    watchlistEl.innerHTML = filtered.map((s) => {
      const pNative = getActivePriceNative(s);
      const chg = getActiveChangePct(s);
      const cls = chg > 0 ? 'up' : (chg < 0 ? 'down' : 'flat');
      const held = getHeldQty(s.symbol);

      return `
        <button type="button" class="compact-stock-btn ${s.symbol === selectedSym ? 'active' : ''}" data-watch-sym="${s.symbol}">
          <div style="min-width:0;">
            <strong style="display:block;font-size:0.81rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escInvHtml(s.name)}${held > 0 ? ` · ${held}주` : ''}</strong>
            <span style="font-size:0.75rem;color:var(--text-sub);">${fmtNative(pNative, s.currency)}</span>
          </div>
          <span class="ticker-chg ${cls}" style="font-size:0.74rem;flex-shrink:0;">${chg > 0 ? '+' : ''}${chg.toFixed(1)}%</span>
        </button>
      `;
    }).join('');

    watchlistEl.querySelectorAll('[data-watch-sym]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedSym = btn.dataset.watchSym;
        orderMsgEl.textContent = '';
        renderAll();
      });
    });
  }

  function drawSelectedChart(st) {
    const p = getCanvasPalette();
    cCtx.fillStyle = p.bg;
    cCtx.fillRect(0, 0, CW, CH);

    const series = (mode === 'LIVE' ? st.baseSpark : st.simHistory).slice();
    if (series.length < 2) series.push(getActivePriceNative(st));
    series[series.length - 1] = getActivePriceNative(st);

    const hold = portfolio.holdings[st.symbol];
    const allVals = hold && hold.qty > 0 ? [...series, hold.avgNative] : series;
    const minV = Math.min(...allVals) * 0.992;
    const maxV = Math.max(...allVals) * 1.008;
    const span = maxV - minV || 1;

    const padL = 16, padR = 78, padT = 20, padB = 26;
    const pw = CW - padL - padR;
    const ph = CH - padT - padB;
    const yOf = (val) => padT + ph - ((val - minV) / span) * ph;

    // 수평 그리드 4줄
    for (let g = 0; g <= 3; g++) {
      const v = minV + (span * (3 - g)) / 3;
      const gy = padT + (g / 3) * ph;
      cCtx.strokeStyle = p.grid;
      cCtx.lineWidth = 1;
      cCtx.beginPath(); cCtx.moveTo(padL, gy); cCtx.lineTo(padL + pw, gy); cCtx.stroke();
      drawText(cCtx, fmtNative(v, st.currency), CW - 6, gy + 4, p.muted, '10.5px', 'right');
    }

    const chg = getActiveChangePct(st);
    const lineCol = chg >= 0 ? p.success : p.danger;

    // 영역 그라데이션 채우기
    const grad = cCtx.createLinearGradient(0, padT, 0, padT + ph);
    grad.addColorStop(0, chg >= 0 ? 'rgba(16, 185, 129, 0.22)' : 'rgba(244, 63, 94, 0.22)');
    grad.addColorStop(1, 'rgba(16, 185, 129, 0.0)');

    cCtx.beginPath();
    series.forEach((v, idx) => {
      const x = padL + (idx / (series.length - 1)) * pw;
      const y = yOf(v);
      if (idx === 0) cCtx.moveTo(x, y);
      else cCtx.lineTo(x, y);
    });
    cCtx.lineTo(padL + pw, padT + ph);
    cCtx.lineTo(padL, padT + ph);
    cCtx.closePath();
    cCtx.fillStyle = grad;
    cCtx.fill();

    // 가격 곡선
    cCtx.strokeStyle = lineCol;
    cCtx.lineWidth = 2.4;
    cCtx.beginPath();
    series.forEach((v, idx) => {
      const x = padL + (idx / (series.length - 1)) * pw;
      const y = yOf(v);
      if (idx === 0) cCtx.moveTo(x, y);
      else cCtx.lineTo(x, y);
    });
    cCtx.stroke();

    // 현재가 끝점 마커
    const lastX = padL + pw;
    const lastY = yOf(series[series.length - 1]);
    cCtx.beginPath();
    cCtx.arc(lastX, lastY, 4.5, 0, Math.PI * 2);
    cCtx.fillStyle = lineCol;
    cCtx.fill();

    // 보유 중이면 내 평단가 수평 점선 표시!
    if (hold && hold.qty > 0) {
      const ay = yOf(hold.avgNative);
      cCtx.strokeStyle = p.primary;
      cCtx.lineWidth = 1.6;
      cCtx.setLineDash([5, 4]);
      cCtx.beginPath(); cCtx.moveTo(padL, ay); cCtx.lineTo(padL + pw, ay); cCtx.stroke();
      cCtx.setLineDash([]);
      drawText(cCtx, `내 평단가 ${fmtNative(hold.avgNative, st.currency)}`, padL + 8, Math.max(14, ay - 5), p.primary, '11px', 'left');
    }

    drawText(cCtx, mode === 'LIVE' ? '최근 14거래일 실제 종가 추이 (Yahoo Finance)' : '실제 종가 + 실시간 호가 체결 추이', padL + 4, CH - 8, p.muted, '10.5px', 'left');
  }

  function renderSelectedAndOrder() {
    const st = getStock();
    if (!st) return;

    const pNative = getActivePriceNative(st);
    const unitKrw = getUnitPriceKrw(st);
    const chg = getActiveChangePct(st);
    const fx = getActiveUsdKrw();

    selMetaEl.textContent = `${st.market} · ${st.sector}`;
    selNameEl.textContent = `${st.name} (${st.symbol})`;
    selPriceEl.textContent = st.currency === 'KRW'
      ? fmtNative(pNative, 'KRW')
      : `${fmtNative(pNative, 'USD')} (${fmtKrw(unitKrw)})`;
    selChgEl.textContent = `전일 대비 ${chg > 0 ? '+' : ''}${chg.toFixed(2)}%`;
    selChgEl.style.color = chg > 0 ? 'var(--success)' : (chg < 0 ? 'var(--danger)' : 'var(--text-muted)');

    sel52wEl.textContent = `${fmtNative(st.low52, st.currency)} ~ ${fmtNative(st.high52, st.currency)}`;
    const pos52 = Math.max(2, Math.min(100, ((pNative - st.low52) / Math.max(1e-6, st.high52 - st.low52)) * 100));
    sel52wBarEl.style.width = `${pos52.toFixed(1)}%`;

    const hold = portfolio.holdings[st.symbol];
    if (hold && hold.qty > 0) {
      selHoldingEl.textContent = `${hold.qty.toLocaleString()}주 · 평단 ${fmtNative(hold.avgNative, st.currency)}`;
      const curValKrw = unitKrw * hold.qty;
      const costValKrw = hold.avgCostKrw * hold.qty;
      const diffKrw = curValKrw - costValKrw;
      const diffPct = costValKrw > 0 ? (diffKrw / costValKrw) * 100 : 0;

      // 미국 주식은 주가 자체 변동 vs 환차손익 분리 안내
      let fxNote = '';
      if (st.currency === 'USD') {
        const entryFx = hold.avgCostKrw / Math.max(0.01, hold.avgNative);
        const fxDiffPct = ((fx - entryFx) / entryFx) * 100;
        fxNote = ` [환율효과 ${fxDiffPct >= 0 ? '+' : ''}${fxDiffPct.toFixed(1)}%]`;
      }
      selPnlEl.textContent = `${diffKrw >= 0 ? '+' : ''}${fmtKrw(diffKrw)} (${diffPct >= 0 ? '+' : ''}${diffPct.toFixed(2)}%)${fxNote}`;
      selPnlEl.style.color = diffKrw >= 0 ? 'var(--success)' : 'var(--danger)';
    } else {
      selHoldingEl.textContent = '미보유 (0주)';
      selPnlEl.textContent = '0원 (0.00%)';
      selPnlEl.style.color = 'var(--text-muted)';
    }

    drawSelectedChart(st);

    // 우측 주문 티켓 계산
    const maxBuy = getMaxBuyQty(st);
    const maxSell = getHeldQty(st.symbol);
    const maxAllowed = orderSide === 'BUY' ? maxBuy : maxSell;
    maxAvailEl.textContent = orderSide === 'BUY'
      ? `최대 매수 가능: ${maxBuy.toLocaleString()}주`
      : `보유 매도 가능: ${maxSell.toLocaleString()}주`;

    const qty = Math.max(1, Math.floor(Number(qtyInputEl.value) || 1));
    const grossKrw = unitKrw * qty;
    const feeRate = getFeeRate(st, orderSide);
    const feeKrw = Math.round(grossKrw * feeRate);
    const totalKrw = orderSide === 'BUY' ? Math.round(grossKrw + feeKrw) : Math.round(grossKrw - feeKrw);

    ordUnitEl.textContent = st.currency === 'KRW'
      ? fmtKrw(unitKrw)
      : `$${pNative.toFixed(2)} × ${fx.toLocaleString()}원 = ${fmtKrw(unitKrw)}`;
    ordFeeEl.textContent = `${fmtKrw(feeKrw)} (${(feeRate * 100).toFixed(3)}%)`;
    ordTotalEl.textContent = fmtKrw(totalKrw);
    ordTotalEl.style.color = orderSide === 'BUY' ? 'var(--primary)' : 'var(--danger)';

    submitOrderBtn.textContent = orderSide === 'BUY'
      ? `${st.name} ${qty.toLocaleString()}주 사기 (매수)`
      : `${st.name} ${qty.toLocaleString()}주 팔기 (매도)`;
    submitOrderBtn.style.background = orderSide === 'BUY' ? 'var(--primary)' : 'var(--danger)';
    submitOrderBtn.style.borderColor = submitOrderBtn.style.background;
    submitOrderBtn.disabled = orderSide === 'BUY' ? (qty > maxBuy || maxAllowed <= 0) : (qty > maxSell || maxAllowed <= 0);

    // 초보자 눈높이 실시간 종목 코치 메시지
    if (invCoachMsgEl) {
      if (hold && hold.qty > 0) {
        const curVal = unitKrw * hold.qty;
        const costVal = hold.avgCostKrw * hold.qty;
        const diff = curVal - costVal;
        if (diff >= 0) {
          invCoachMsgEl.textContent = `현재 [${st.name}] ${hold.qty}주 보유 중! 차트 파란 점선(내 평단가)보다 주가가 높아서 지금 팔면 +${fmtKrw(diff)} 이익이에요.`;
        } else {
          invCoachMsgEl.textContent = `현재 [${st.name}] ${hold.qty}주 보유 중! 내 평단가보다 ${fmtKrw(Math.abs(diff))} 낮아요. 기다리거나 쌀 때 추가 매수해 평단가를 낮출 수 있어요.`;
        }
      } else if (Object.keys(portfolio.holdings).length === 0) {
        invCoachMsgEl.textContent = mode === 'LIVE'
          ? '통장에 5,000만 원이 있어요! 왼쪽에서 회사를 고르고 오른쪽 [25%] → [사기]를 눌러보세요. 주말·밤엔 맨 위 [속보 게임]을 켜면 주가가 실시간으로 움직입니다!'
          : '속보 게임 가동 중! 화면에 뜨는 반도체 뉴스 호재를 보고 수혜 종목을 재빠르게 사서 수익을 내보세요.';
      } else {
        invCoachMsgEl.textContent = `[${st.name}]은(는) ${st.sector} 대표 기업이에요. ${st.currency === 'USD' ? '미국 주식이라 달러 환율이 오르면 원화 보너스 수익도 함께 생깁니다!' : '국내 상장 종목이라 환전 없이 원화로 바로 거래됩니다.'}`;
      }
    }
  }

  function renderHoldingsAndSticky() {
    const { totalKrw, pnlKrw, retPct, krxEval, usdEval } = calcAccountTotals();
    const fx = getActiveUsdKrw();

    sfTotalEl.textContent = fmtKrw(totalKrw);
    sfPnlEl.textContent = `${pnlKrw >= 0 ? '+' : ''}${fmtKrw(pnlKrw)} (${retPct >= 0 ? '+' : ''}${retPct.toFixed(2)}%)`;
    sfPnlEl.style.color = pnlKrw > 0 ? 'var(--success)' : (pnlKrw < 0 ? 'var(--danger)' : 'var(--text)');
    sfCashEl.textContent = fmtKrw(portfolio.cashKrw);
    sfFxEl.textContent = `${fx.toLocaleString()}원`;
    sfTierEl.textContent = getFundTier(totalKrw);

    soxxPillEl.textContent = `벤치마크 SOXX $${soxxQuote.price.toFixed(2)} (${soxxQuote.change_pct >= 0 ? '+' : ''}${soxxQuote.change_pct.toFixed(2)}%)`;

    // 자산 배분 막대
    const cashPct = Math.max(0, (portfolio.cashKrw / totalKrw) * 100);
    const krxPct = Math.max(0, (krxEval / totalKrw) * 100);
    const usdPct = Math.max(0, (usdEval / totalKrw) * 100);

    allocLabelsEl.innerHTML = `
      <span>현금 ${cashPct.toFixed(0)}%</span>
      <span style="color:var(--primary);font-weight:700;">국내 ${krxPct.toFixed(0)}%</span>
      <span style="color:var(--success);font-weight:700;">미국 ${usdPct.toFixed(0)}%</span>
    `;
    allocBarEl.innerHTML = `
      <div style="width:${cashPct}%;background:var(--border-strong);"></div>
      <div style="width:${krxPct}%;background:var(--primary);"></div>
      <div style="width:${usdPct}%;background:var(--success);"></div>
    `;

    const heldSyms = Object.keys(portfolio.holdings).filter((sym) => portfolio.holdings[sym]?.qty > 0);
    posCountEl.textContent = `보유 ${heldSyms.length}종목`;

    if (!heldSyms.length) {
      holdingsBodyEl.innerHTML = `<tr><td colspan="5" style="padding:14px;color:var(--text-muted);">아직 산 주식이 없어요. 위에서 첫 종목을 매수해 보세요!</td></tr>`;
    } else {
      holdingsBodyEl.innerHTML = heldSyms.map((sym) => {
        const h = portfolio.holdings[sym];
        const st = getStock(sym);
        if (!st) return '';
        const evalKrw = getUnitPriceKrw(st) * h.qty;
        const costKrw = h.avgCostKrw * h.qty;
        const rPct = costKrw > 0 ? ((evalKrw - costKrw) / costKrw) * 100 : 0;

        return `
          <tr>
            <td style="text-align:left;">
              <button type="button" class="btn btn-ghost" data-jump-sym="${st.symbol}" style="padding:2px 5px;font-size:0.77rem;font-weight:700;">${escInvHtml(st.name)}</button>
            </td>
            <td>${h.qty.toLocaleString()}</td>
            <td><strong>${fmtKrw(evalKrw)}</strong></td>
            <td style="font-weight:700;color:${rPct >= 0 ? 'var(--success)' : 'var(--danger)'};">${rPct >= 0 ? '+' : ''}${rPct.toFixed(1)}%</td>
            <td>
              <div style="display:inline-flex;gap:3px;">
                <button type="button" class="chip-btn" data-quick-half="${st.symbol}" style="padding:2px 6px;font-size:0.7rem;">절반</button>
                <button type="button" class="chip-btn chip-clear" data-quick-all="${st.symbol}" style="padding:2px 6px;font-size:0.7rem;">전량</button>
              </div>
            </td>
          </tr>
        `;
      }).join('');

      holdingsBodyEl.querySelectorAll('[data-jump-sym]').forEach((b) => {
        b.addEventListener('click', () => {
          selectedSym = b.dataset.jumpSym;
          renderAll();
        });
      });
      holdingsBodyEl.querySelectorAll('[data-quick-half]').forEach((b) => {
        b.addEventListener('click', () => {
          const sym = b.dataset.quickHalf;
          const q = Math.max(1, Math.floor(getHeldQty(sym) / 2));
          executeOrder(sym, 'SELL', q);
        });
      });
      holdingsBodyEl.querySelectorAll('[data-quick-all]').forEach((b) => {
        b.addEventListener('click', () => {
          const sym = b.dataset.quickAll;
          executeOrder(sym, 'SELL', getHeldQty(sym));
        });
      });
    }

    renderLeaderboard(retPct, totalKrw);
  }

  function renderLeaderboard(myRetPct, myTotalKrw) {
    const myName = board.nick ? `내 펀드 (${board.nick})` : '내 반도체 펀드';
    const items = [
      { name: `SOXX 반도체 지수`, retPct: soxxQuote.change_pct, me: false, isRival: false },
      ...(board.entries || [])
        .filter((e) => e && e.name && e.name !== board.nick)
        .slice(0, 3)
        .map((e) => ({ name: `[유저] ${e.name}`, retPct: Number(e.retPct) || 0, me: false, isRival: false })),
      { name: myName, retPct: Number(myRetPct.toFixed(2)), me: true, isRival: false }
    ];

    if (urlRival) {
      items.push({ name: `[라이벌] ${urlRival.name}`, retPct: urlRival.retPct, me: false, isRival: true });
      rivalBannerEl.classList.remove('hidden');
      const gap = Number((myRetPct - urlRival.retPct).toFixed(2));
      rivalTitleEl.textContent = `${urlRival.name} 님의 모의투자 도전장 (수익률 ${urlRival.retPct >= 0 ? '+' : ''}${urlRival.retPct.toFixed(2)}% · 평가자산 ${fmtKrw(urlRival.asset)} · 주력 ${urlRival.pick})`;
      if (gap > 0) {
        rivalDescEl.textContent = `내 현재 수익률 ${myRetPct >= 0 ? '+' : ''}${myRetPct.toFixed(2)}%로 라이벌을 +${gap.toFixed(2)}%p 앞섰습니다!`;
        rivalBadgeEl.textContent = '라이벌 추월 중!';
      } else {
        rivalDescEl.textContent = `내 현재 수익률 ${myRetPct >= 0 ? '+' : ''}${myRetPct.toFixed(2)}% — 역전까지 ${(Math.abs(gap) + 0.01).toFixed(2)}%p 남았습니다.`;
        rivalBadgeEl.textContent = '추격 진행 중';
      }
    }

    const sorted = items.sort((a, b) => b.retPct - a.retPct);
    const myRank = sorted.findIndex((x) => x.me) + 1;
    rankBadgeEl.textContent = `통합 ${myRank}위 (${myRetPct >= 0 ? '+' : ''}${myRetPct.toFixed(2)}%)`;

    boardBoxEl.innerHTML = sorted.map((it, idx) => {
      const col = it.retPct > 0 ? 'var(--success)' : (it.retPct < 0 ? 'var(--danger)' : 'var(--text-sub)');
      const barW = Math.min(100, Math.max(6, 35 + it.retPct * 2.2));
      return `
        <div class="rival-row ${it.me ? 'me' : ''}" style="${it.isRival ? 'border:1px solid var(--warning);background:var(--warning-soft);padding:3px 6px;border-radius:7px;' : ''}">
          <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${idx + 1}. ${escInvHtml(it.name)}</span>
          <div class="f-track" style="height:7px;">
            <div class="f-fill" style="width:${barW}%;background:${it.me ? 'var(--primary)' : col};"></div>
          </div>
          <span class="mono-val" style="text-align:right;font-size:0.78rem;color:${col};">${it.retPct >= 0 ? '+' : ''}${it.retPct.toFixed(2)}%</span>
        </div>
      `;
    }).join('');
  }

  function renderAll() {
    renderWatchlist();
    renderSelectedAndOrder();
    renderHoldingsAndSticky();
  }

  // --------------------------------------------------------------------------
  // 이벤트 바인딩
  // --------------------------------------------------------------------------
  modeLiveBtn.addEventListener('click', () => setMode('LIVE'));
  modeGameBtn.addEventListener('click', () => setMode('GAME'));
  syncBtn.addEventListener('click', () => syncRealMarketQuotes(true));
  nextCatalystBtn.addEventListener('click', triggerIndustryCatalyst);

  document.querySelectorAll('[data-invpane]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-invpane]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.dataset.invpane;
      ['inv-pane-hold', 'inv-pane-rank', 'inv-pane-log'].forEach((pid) => {
        document.getElementById(pid).classList.toggle('hidden', pid !== target);
      });
    });
  });

  document.querySelectorAll('#inv-market-filter .chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#inv-market-filter .chip-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      marketFilter = btn.dataset.mfilter;
      renderWatchlist();
    });
  });

  tabBuyBtn.addEventListener('click', () => {
    orderSide = 'BUY';
    tabBuyBtn.className = 'order-tab-btn buy-active';
    tabSellBtn.className = 'order-tab-btn';
    renderSelectedAndOrder();
  });

  tabSellBtn.addEventListener('click', () => {
    orderSide = 'SELL';
    tabSellBtn.className = 'order-tab-btn sell-active';
    tabBuyBtn.className = 'order-tab-btn';
    renderSelectedAndOrder();
  });

  qtyInputEl.addEventListener('input', renderSelectedAndOrder);

  document.getElementById('inv-qty-minus').addEventListener('click', () => {
    qtyInputEl.value = Math.max(1, (Math.floor(Number(qtyInputEl.value)) || 1) - 1);
    renderSelectedAndOrder();
  });
  document.getElementById('inv-qty-plus').addEventListener('click', () => {
    qtyInputEl.value = (Math.floor(Number(qtyInputEl.value)) || 1) + 1;
    renderSelectedAndOrder();
  });
  document.getElementById('inv-qty-plus10').addEventListener('click', () => {
    qtyInputEl.value = (Math.floor(Number(qtyInputEl.value)) || 0) + 10;
    renderSelectedAndOrder();
  });

  document.querySelectorAll('[data-order-pct]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pct = Number(btn.dataset.orderPct);
      const st = getStock();
      const maxQ = orderSide === 'BUY' ? getMaxBuyQty(st) : getHeldQty(st.symbol);
      qtyInputEl.value = Math.max(1, Math.floor(maxQ * pct));
      renderSelectedAndOrder();
    });
  });

  submitOrderBtn.addEventListener('click', () => {
    executeOrder(selectedSym, orderSide, qtyInputEl.value);
  });

  shareBtn.addEventListener('click', () => {
    const nick = (nickInputEl.value || '').trim().slice(0, 14) || '시후캐피탈';
    nickInputEl.value = nick;
    const { totalKrw, retPct } = calcAccountTotals();

    // 가장 비중 큰 보유 종목 추출
    let topPick = getStock().name;
    let topVal = 0;
    Object.keys(portfolio.holdings).forEach((sym) => {
      const h = portfolio.holdings[sym];
      const st = getStock(sym);
      if (st && h?.qty > 0) {
        const v = getUnitPriceKrw(st) * h.qty;
        if (v > topVal) {
          topVal = v;
          topPick = st.name;
        }
      }
    });

    board.nick = nick;
    const others = (board.entries || []).filter((e) => e.name !== nick);
    board.entries = [{ name: nick, retPct: Number(retPct.toFixed(2)) }, ...others].slice(0, 4);
    try { localStorage.setItem(INV_BOARD_KEY, JSON.stringify(board)); } catch (_) {}

    const shareUrl = `https://kimsihoo110214-eng.github.io/invest.html?rival=${encodeURIComponent(nick)}&ret=${retPct.toFixed(2)}&asset=${Math.round(totalKrw)}&pick=${encodeURIComponent(topPick)}`;
    renderAll();

    if (typeof copyTextSafe === 'function') {
      copyTextSafe(shareUrl, () => {
        shareMsgEl.textContent = `[${nick} · 수익률 ${retPct >= 0 ? '+' : ''}${retPct.toFixed(2)}%] 1:1 수익률 도전 링크가 복사되었습니다!`;
      });
    }
  });

  resetBtn.addEventListener('click', () => {
    if (window.confirm('모의투자 계좌를 초기 시드 5,000만 원 상태로 초기화할까요?')) {
      portfolio = { cashKrw: INITIAL_CASH_KRW, holdings: {}, logs: [] };
      savePortfolio();
      orderMsgEl.textContent = '계좌가 5,000만 원 초기 상태로 리셋되었습니다.';
      renderLogs();
      renderAll();
    }
  });

  redrawHooks.push(() => {
    const st = getStock();
    if (st) drawSelectedChart(st);
  });

  renderLogs();
  renderAll();
  syncRealMarketQuotes(false);

  // 탭이 열려 있는 동안 60초마다 live_market.json 및 실시간 환율 자동 재동기화
  setInterval(() => {
    if (mode === 'LIVE') syncRealMarketQuotes(false);
  }, 60000);
}
