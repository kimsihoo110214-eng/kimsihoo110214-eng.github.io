// ============================================================================
// SemiLab — 파운드리 타이쿤 v3 (전략 경영 · 원판 시세 · 전력 인프라 · 수율 방어 엔진)
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('tycoon-canvas')) {
    initFoundryTycoon();
  }
});

const STORAGE_KEY = 'semilab_tycoon_v3';
const BOARD_STORAGE_KEY = 'semilab_tycoon_board_v1';

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// 나노 미세화가 진행될수록 원판 단가·전력 소모·공정 난이도(수율 페널티)가 상승
const PROCESS_NODES = [
  { id: 0, name: '130 nm', short: '가전 MCU', product: '가전용 전력 제어 MCU', waferBase: 110, price: 460, diffPenalty: 0, mwReq: 4, opex: 8, cost: 0, color: '#64748b', pins: 3, desc: '난이도 수율 감점 0%p · 안정적인 초기 캐시카우 공정' },
  { id: 1, name: '65 nm', short: 'OLED 구동칩', product: '디스플레이 구동칩 (DDI)', waferBase: 250, price: 1150, diffPenalty: 7, mwReq: 9, opex: 22, cost: 6500, color: '#0284c7', pins: 4, desc: '수율 난이도 -7%p · 양품 기준가 $1,150 · 전력 +9MW' },
  { id: 2, name: '28 nm', short: '자동차 전장칩', product: '차량용 전장 프로세서', waferBase: 580, price: 2850, diffPenalty: 14, mwReq: 16, opex: 55, cost: 24000, color: '#0d9488', pins: 5, desc: '수율 난이도 -14%p · 양품 기준가 $2,850 · 전력 +16MW' },
  { id: 3, name: '14 nm FinFET', short: '노트북 CPU', product: '노트북용 멀티코어 CPU', waferBase: 1450, price: 7400, diffPenalty: 21, mwReq: 26, opex: 135, cost: 90000, color: '#2563eb', pins: 6, desc: '수율 난이도 -21%p · 양품 기준가 $7,400 · 입체 FinFET 공정' },
  { id: 4, name: '7 nm DUV', short: '스마트폰 AP', product: '플래그십 스마트폰 AP', waferBase: 3600, price: 19000, diffPenalty: 28, mwReq: 40, opex: 340, cost: 330000, color: '#7c3aed', pins: 7, desc: '수율 난이도 -28%p · 양품 기준가 $19,000 · 멀티패터닝 공정' },
  { id: 5, name: '3 nm EUV', short: '데이터센터 GPU', product: '데이터센터 초고속 병렬 GPU', waferBase: 9200, price: 51000, diffPenalty: 35, mwReq: 60, opex: 880, cost: 1200000, color: '#db2777', pins: 8, desc: '수율 난이도 -35%p · 양품 기준가 $51,000 · EUV 리소그래피' },
  { id: 6, name: '2 nm GAA · HBM', short: '차세대 통합칩', product: '2nm GAA + HBM 적층 슈퍼칩', waferBase: 23000, price: 140000, diffPenalty: 42, mwReq: 86, opex: 2300, cost: 4500000, color: '#d97706', pins: 9, desc: '수율 난이도 -42%p · 양품 기준가 $140,000 · 최종 선단 공정' }
];

const EQUIP_DEFS = {
  chamber: {
    title: '① 식각 · 증착 정밀 제어 (수율 방어 핵심)',
    maxLv: 14,
    baseCost: 950,
    growth: 1.68,
    mwPerLv: 3,
    descFn: (lv) => `장비 기본 수율 ${(78 + (lv - 1) * 4.2).toFixed(1)}% 제공 (미세 공정 불량 폐기를 줄이는 최우선 설비)`
  },
  power: {
    title: '② 변전소 · 초순수 냉각 플랜트 (전력 용량 MW)',
    maxLv: 12,
    baseCost: 850,
    growth: 1.72,
    mwPerLv: 0,
    descFn: (lv) => `최대 공급 전력 ${20 + (lv - 1) * 22} MW 확보 (전력 부족 시 공장 속도·수율이 급감합니다)`
  },
  litho: {
    title: '③ 노광 스캐너 고도화 (웨이퍼 가공 속도)',
    maxLv: 10,
    baseCost: 1100,
    growth: 1.78,
    mwPerLv: 4,
    tiers: ['i-Line 노광기', 'KrF 스캐너', 'ArF 스캐너', 'ArF 이머전', 'ASML EUV 노광기', 'High-NA EUV'],
    descFn: (lv) => `공정 가공 속도 +${(lv - 1) * 16}% 상승 · 전력 +4MW/Lv (${EQUIP_DEFS.litho.tiers[Math.min(5, Math.floor((lv - 1) / 2))]})`
  },
  lines: {
    title: '④ 클린룸 컨베이어 레일 증설 (동시 생산 줄 수)',
    maxLv: 6,
    baseCost: 2600,
    growth: 2.35,
    mwPerLv: 9,
    descFn: (lv) => `동시 가동 레일 ${lv}줄 운영 · 증설 시 줄당 전력 +9MW 소비`
  },
  logistics: {
    title: '⑤ 원판 보관 창고 & 자동 조달 물류팀',
    maxLv: 7,
    baseCost: 1200,
    growth: 1.85,
    mwPerLv: 1,
    descFn: (lv) => lv >= 3
      ? `원판 최대 보관량 ${30 + (lv - 1) * 40}매 · 재고 부족 시 평시 시세 자동 발주 작동 중!`
      : `원판 최대 보관량 ${30 + (lv - 1) * 40}매 (Lv.3 달성 시 원판 자동 발주 기능 해금!)`
  },
  engineer: {
    title: '⑥ 방진복 전담 엔지니어 채용 (마모 억제 · 자동 정비)',
    maxLv: 6,
    baseCost: 1500,
    growth: 1.95,
    mwPerLv: 1,
    descFn: (lv) => lv >= 4
      ? `엔지니어 ${lv}명 상주 · 마모율 대폭 감소 및 정비비 50% 할인 자동 수리 작동 중!`
      : `엔지니어 ${lv}명 상주 · 기계 마모 속도 ${(lv - 1) * 16}% 감소 (Lv.4 달성 시 자동 정비 해금)`
  }
};

const MAINT_ISSUES = [
  { bay: 0, msg: '1번 노광기 렌즈 정렬 오차 누적 (정비하지 않으면 수율 하락!)' },
  { bay: 1, msg: '2번 식각기 포커스 링 마모 진행 중 (외곽 불량 폐기 증가!)' },
  { bay: 2, msg: '3번 구리 연마 패드 슬러리 압력 저하 (배선 단선 위험!)' },
  { bay: 3, msg: '4번 검사기 프로브 바늘 마모 감지 (접촉 오차 발생!)' }
];

const CONTRACT_OFFERS = [
  { key: 'safe', label: '단기 안정 물량', wafersBase: 6, timeSec: 55, minYield: 72, rewardMult: 0.45, penaltyMult: 0.15, repGain: 1 },
  { key: 'std', label: '정규 양산 수주', wafersBase: 12, timeSec: 80, minYield: 80, rewardMult: 0.65, penaltyMult: 0.22, repGain: 1 },
  { key: 'strict', label: '초정밀 VIP 납기 계약', wafersBase: 20, timeSec: 105, minYield: 88, rewardMult: 0.95, penaltyMult: 0.30, repGain: 2 }
];

const CLIENT_NAMES = [
  '생활가전 모듈사', '글로벌 패널사', '유럽 전장 부품사',
  '클라이언트 PC사', '플래그십 모바일사', '하이퍼스케일 서버사', '슈퍼컴퓨팅 컨소시엄'
];

const RIVAL_FOUNDRIES = [
  { name: 'TSMC (대만)', share: 54.0 },
  { name: '글로벌 종합 파운드리', share: 14.5 },
  { name: 'GlobalFoundries', share: 6.2 },
  { name: 'UMC', share: 5.8 }
];

function formatMoney(num) {
  if (!Number.isFinite(num)) return '$0';
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`;
  return `${sign}$${Math.round(abs).toLocaleString()}`;
}

function initFoundryTycoon() {
  const LW = 1040, LH = 325;
  const canvas = document.getElementById('tycoon-canvas');
  const ctx = setupHiDPICanvas(canvas, LW, LH);

  const defaultState = {
    cash: 2200,
    waferStock: 15,
    nodeIdx: 0,
    unlockedNode: 0,
    shipped: 0,
    scrapped: 0,
    repLv: 1,
    condition: 100.0,
    issueIdx: 0,
    turboCharge: 25,
    marketMult: 1.0,
    equips: { chamber: 1, power: 1, litho: 1, lines: 1, logistics: 1, engineer: 1 },
    activeContract: null,
    lastSavedAt: Date.now()
  };

  let state = loadState(defaultState);
  let paused = false;
  let turboTimer = 0;
  let marketTimer = 11;
  let eventCooldown = 26;
  let pendingEvent = null;
  let animPhase = 0;

  // 각 레인에 현재 웨이퍼가 실려 있는지 여부와 진행도(0~1)
  let lanes = Array.from({ length: 6 }, () => ({ active: false, prog: 0 }));
  let bonusWafers = [];
  let floatTexts = [];

  // Sticky Bar & DOM 참조
  const sfCashEl = document.getElementById('sf-cash');
  const sfNetEl = document.getElementById('sf-net');
  const sfWafersEl = document.getElementById('sf-wafers');
  const sfPowerEl = document.getElementById('sf-power');
  const sfYieldEl = document.getElementById('sf-yield');
  const sfBuy10Btn = document.getElementById('sf-buy10-btn');
  const sfFillBtn = document.getElementById('sf-fill-btn');
  const sfRepairBtn = document.getElementById('sf-repair-btn');
  const sfPauseBtn = document.getElementById('sf-pause-btn');

  const nodePillEl = document.getElementById('ty-node-pill');
  const lineInfoEl = document.getElementById('ty-line-info');
  const overloadPillEl = document.getElementById('ty-overload-pill');
  const nowaferPillEl = document.getElementById('ty-nowafer-pill');
  const turboBtn = document.getElementById('ty-turbo-btn');

  const marketTrendEl = document.getElementById('ty-market-trend');
  const waferCostEl = document.getElementById('ty-wafer-cost');
  const stockDetailEl = document.getElementById('ty-stock-detail');
  const buy5Btn = document.getElementById('ty-buy-5');
  const buyMaxBtn = document.getElementById('ty-buy-max');
  const emergencyBtn = document.getElementById('ty-emergency-grant');

  const condPillEl = document.getElementById('ty-cond-pill');
  const statPriceEl = document.getElementById('ty-stat-price');
  const statYieldEl = document.getElementById('ty-stat-yield');
  const statOpexEl = document.getElementById('ty-stat-opex');
  const statScrapEl = document.getElementById('ty-stat-scrap');
  const maintBtn = document.getElementById('ty-maint-btn');

  const rankPillEl = document.getElementById('ty-rank-pill');
  const rivalsBoxEl = document.getElementById('ty-rivals-box');
  const nickInputEl = document.getElementById('ty-nick-input');
  const rankSubmitBtn = document.getElementById('ty-rank-submit-btn');
  const shareFeedbackEl = document.getElementById('ty-share-feedback');
  const rivalBannerEl = document.getElementById('ty-rival-banner');
  const rivalTitleEl = document.getElementById('ty-rival-title');
  const rivalStatusEl = document.getElementById('ty-rival-status');
  const rivalBadgeEl = document.getElementById('ty-rival-badge');

  // URL 쿼리 기반 1:1 친구 라이벌 도전장 파싱 (?rival=닉네임&share=24.5&node=7nm&shipped=150)
  let urlRival = null;
  try {
    const params = new URLSearchParams(window.location.search);
    const rName = (params.get('rival') || '').trim().slice(0, 14);
    const rShare = Number(params.get('share'));
    if (rName && Number.isFinite(rShare) && rShare > 0) {
      urlRival = {
        name: rName,
        share: Math.min(59.5, Math.max(0.3, Number(rShare.toFixed(1)))),
        node: (params.get('node') || '선단 공정').trim().slice(0, 20),
        shipped: Math.max(0, Math.floor(Number(params.get('shipped')) || 0)),
        beatenLogged: false
      };
    }
  } catch (_) {}

  function loadUserBoard() {
    const seed = [
      { name: '이천클린룸장인', share: 19.4 },
      { name: '판교팹리스대표', share: 8.7 }
    ];
    try {
      const raw = localStorage.getItem(BOARD_STORAGE_KEY);
      if (!raw) return { nick: '', entries: seed };
      const parsed = JSON.parse(raw);
      const entries = Array.isArray(parsed.entries) && parsed.entries.length ? parsed.entries : seed;
      return { nick: (parsed.nick || '').slice(0, 14), entries };
    } catch (_) {
      return { nick: '', entries: seed };
    }
  }

  let userBoard = loadUserBoard();
  if (nickInputEl && userBoard.nick) {
    nickInputEl.value = userBoard.nick;
  }

  const equipListEl = document.getElementById('ty-equip-list');
  const rndListEl = document.getElementById('ty-rnd-list');
  const contractBadgeEl = document.getElementById('ty-contract-badge');
  const contractsBoxEl = document.getElementById('ty-contracts-box');
  const museumEl = document.getElementById('ty-chip-museum');
  const museumCountEl = document.getElementById('ty-collection-count');
  const logListEl = document.getElementById('ty-log-list');
  const saveStatusEl = document.getElementById('ty-save-status');

  const eventBannerEl = document.getElementById('ty-event-banner');
  const eventTitleEl = document.getElementById('ty-event-title');
  const eventDescEl = document.getElementById('ty-event-desc');
  const eventActionBtn = document.getElementById('ty-event-action');
  const eventCloseBtn = document.getElementById('ty-event-close');
  const coachBarEl = document.getElementById('ty-coach-bar');
  const coachMsgEl = document.getElementById('ty-coach-msg');
  const coachBtnEl = document.getElementById('ty-coach-btn');
  let coachActionFn = null;

  const BAYS = [
    { idx: 0, step: '① 노광기', sub: '빛으로 회로 찍기', x: 98, w: 198 },
    { idx: 1, step: '② 식각 · 증착기', sub: '플라즈마로 깎기', x: 312, w: 198 },
    { idx: 2, step: '③ 배선 · 연마기', sub: '구리 전선 연결', x: 526, w: 198 },
    { idx: 3, step: '④ 검사 · 포장기', sub: '양품 판정 · 출하', x: 740, w: 198 }
  ];

  function addLog(msg) {
    const li = document.createElement('li');
    const now = new Date();
    const t = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    li.textContent = `[${t}] ${msg}`;
    logListEl.prepend(li);
    while (logListEl.children.length > 28) logListEl.removeChild(logListEl.lastChild);
  }

  function clampInt(val, min, max) {
    const n = Math.floor(Number(val));
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : min;
  }

  function loadState(fallback) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(fallback));
      const p = JSON.parse(raw);
      return {
        cash: Number.isFinite(p.cash) && p.cash >= 0 ? p.cash : fallback.cash,
        waferStock: clampInt(p.waferStock, 0, 2000),
        nodeIdx: clampInt(p.nodeIdx, 0, PROCESS_NODES.length - 1),
        unlockedNode: clampInt(p.unlockedNode, 0, PROCESS_NODES.length - 1),
        shipped: clampInt(p.shipped, 0, 1e9),
        scrapped: clampInt(p.scrapped, 0, 1e9),
        repLv: clampInt(p.repLv, 1, 999),
        condition: Number.isFinite(p.condition) ? Math.min(100, Math.max(55, p.condition)) : 100,
        issueIdx: clampInt(p.issueIdx, 0, 99) % MAINT_ISSUES.length,
        turboCharge: Number.isFinite(p.turboCharge) ? Math.min(100, Math.max(0, p.turboCharge)) : 25,
        marketMult: Number.isFinite(p.marketMult) ? Math.min(1.45, Math.max(0.65, p.marketMult)) : 1.0,
        equips: {
          chamber: clampInt(p.equips?.chamber, 1, EQUIP_DEFS.chamber.maxLv),
          power: clampInt(p.equips?.power, 1, EQUIP_DEFS.power.maxLv),
          litho: clampInt(p.equips?.litho, 1, EQUIP_DEFS.litho.maxLv),
          lines: clampInt(p.equips?.lines, 1, EQUIP_DEFS.lines.maxLv),
          logistics: clampInt(p.equips?.logistics, 1, EQUIP_DEFS.logistics.maxLv),
          engineer: clampInt(p.equips?.engineer, 1, EQUIP_DEFS.engineer.maxLv)
        },
        activeContract: p.activeContract && Number.isFinite(p.activeContract.timeLeft) ? p.activeContract : null,
        lastSavedAt: Date.now()
      };
    } catch (_) {
      return JSON.parse(JSON.stringify(fallback));
    }
  }

  function saveState() {
    try {
      state.lastSavedAt = Date.now();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      saveStatusEl.textContent = '자동 저장됨';
    } catch (_) {}
  }

  // ==========================================================================
  // 핵심 경제 · 전력 · 수율 수식
  // ==========================================================================
  function getMaxStock() {
    return 30 + (state.equips.logistics - 1) * 40;
  }

  function getWaferMarketPrice(nodeIdx = state.nodeIdx) {
    return Math.round(PROCESS_NODES[nodeIdx].waferBase * state.marketMult);
  }

  function getMaxPowerMW() {
    return 20 + (state.equips.power - 1) * 22;
  }

  function getUsedPowerMW(nodeIdx = state.nodeIdx) {
    const eq = state.equips;
    return 6
      + PROCESS_NODES[nodeIdx].mwReq
      + (eq.chamber - 1) * EQUIP_DEFS.chamber.mwPerLv
      + (eq.litho - 1) * EQUIP_DEFS.litho.mwPerLv
      + (eq.lines - 1) * EQUIP_DEFS.lines.mwPerLv
      + (eq.logistics - 1) * EQUIP_DEFS.logistics.mwPerLv
      + (eq.engineer - 1) * EQUIP_DEFS.engineer.mwPerLv;
  }

  function getPowerRatio(nodeIdx = state.nodeIdx) {
    const maxMW = getMaxPowerMW();
    const usedMW = getUsedPowerMW(nodeIdx);
    return usedMW <= maxMW ? 1.0 : maxMW / usedMW;
  }

  function getEffectiveYield(nodeIdx = state.nodeIdx) {
    const equipBase = 78.0 + (state.equips.chamber - 1) * 4.2;
    const diffPen = PROCESS_NODES[nodeIdx].diffPenalty;
    const condPen = state.condition < 88 ? (88 - state.condition) * 0.75 : 0;
    const overloadPen = getPowerRatio(nodeIdx) < 1.0 ? (1 - getPowerRatio(nodeIdx)) * 38 : 0;
    return Math.min(99.2, Math.max(18.0, equipBase - diffPen - condPen - overloadPen));
  }

  function getGoodWaferPrice(nodeIdx = state.nodeIdx) {
    const repMult = 1 + (state.repLv - 1) * 0.04;
    return Math.round(PROCESS_NODES[nodeIdx].price * repMult);
  }

  function getCycleSeconds() {
    const lithoSpeed = 1 + (state.equips.litho - 1) * 0.16;
    const pRatio = getPowerRatio();
    return 4.4 / (lithoSpeed * pRatio);
  }

  function getOpexPerSec(nodeIdx = state.nodeIdx) {
    const nodeOpex = PROCESS_NODES[nodeIdx].opex;
    const lineFactor = 0.7 + state.equips.lines * 0.3;
    const engSalary = (state.equips.engineer - 1) * 5;
    return Math.round(nodeOpex * lineFactor + engSalary);
  }

  function getRepairCost() {
    const base = Math.round(PROCESS_NODES[state.nodeIdx].waferBase * 1.05);
    return state.equips.engineer >= 4 ? Math.round(base * 0.5) : base;
  }

  function getEquipCost(key) {
    const def = EQUIP_DEFS[key];
    return Math.round(def.baseCost * Math.pow(def.growth, state.equips[key] - 1));
  }

  function getMyMarketShare() {
    const nodeScore = state.unlockedNode * 5.8;
    const repScore = Math.min(18, (state.repLv - 1) * 0.9);
    const shipScore = Math.min(22, Math.log10(state.shipped + 1) * 5.2);
    return Math.min(58.5, Number((0.3 + nodeScore + repScore + shipScore).toFixed(1)));
  }

  // ==========================================================================
  // 원판 구매 · 정비 · 수동 투입 액션
  // ==========================================================================
  function buyWafers(amount) {
    const space = getMaxStock() - state.waferStock;
    if (space <= 0) return;
    const unitCost = getWaferMarketPrice();
    const affordable = Math.floor(state.cash / unitCost);
    const count = Math.min(amount, space, affordable);
    if (count <= 0) return;

    state.cash -= count * unitCost;
    state.waferStock += count;
    floatTexts.push({ x: 52, y: 88, text: `원판 +${count}매 입고`, alpha: 1.2, color: 'primary' });
    refreshHUD();
    saveState();
  }

  function repairEquipment(isAuto = false) {
    if (state.condition >= 99.5) return;
    const cost = getRepairCost();
    if (state.cash < cost) {
      if (!isAuto) addLog(`정비 자금이 부족합니다 (필요 자금: ${formatMoney(cost)})`);
      return;
    }
    state.cash -= cost;
    const bayX = BAYS[state.issueIdx % 4].x + 99;
    state.condition = 100.0;
    state.issueIdx = (state.issueIdx + 1) % MAINT_ISSUES.length;
    floatTexts.push({ x: bayX, y: 52, text: `정비 완료 (-${formatMoney(cost)})`, alpha: 1.3, color: 'primary' });
    if (!isAuto) addLog(`설비 정밀 정비 완료 (${formatMoney(cost)} 지출) — 컨디션 100% 회복`);
    if (!document.getElementById('ty-rnd-pane').classList.contains('hidden')) renderRndList();
    refreshHUD();
    saveState();
  }

  function spawnManualWafer() {
    if (state.waferStock <= 0) {
      addLog('보관 창고에 실리콘 원판 재고가 없습니다! 먼저 원판을 구매하세요.');
      return;
    }
    const maxBonus = state.equips.lines + 4;
    if (bonusWafers.length < maxBonus) {
      state.waferStock -= 1;
      const lane = bonusWafers.length % state.equips.lines;
      bonusWafers.push({ lane, prog: 0.02 });
      if (turboTimer <= 0) state.turboCharge = Math.min(100, state.turboCharge + 10);
      refreshHUD();
    }
  }

  // 웨이퍼가 4번 검사기를 통과해 출하 도크에 도착했을 때 양품/불량 확률 판정!
  function onWaferFinished(laneIdx) {
    const yPct = getEffectiveYield();
    const isGood = (Math.random() * 100) < yPct;
    const laneY = getLaneY(laneIdx, state.equips.lines);

    if (isGood) {
      const payout = getGoodWaferPrice();
      state.cash += payout;
      state.shipped += 1;
      if (turboTimer <= 0) state.turboCharge = Math.min(100, state.turboCharge + 5);
      floatTexts.push({ x: LW - 76, y: laneY - 8, text: `+${formatMoney(payout)}`, alpha: 1.15, color: 'success' });

      // 진행 중인 계약 카운트 (계약된 공정 일치 및 최소 요구 수율 충족 시에만 납품 인정!)
      if (state.activeContract) {
        const nodeMatches = state.activeContract.nodeIdx === undefined || state.nodeIdx === state.activeContract.nodeIdx;
        if (!nodeMatches) {
          floatTexts.push({ x: LW - 190, y: laneY + 8, text: `계약 공정(${state.activeContract.nodeName}) 불일치`, alpha: 1.1, color: 'warning' });
        } else if (yPct >= state.activeContract.minYield) {
          state.activeContract.done += 1;
          if (state.activeContract.done >= state.activeContract.target) {
            const c = state.activeContract;
            state.cash += c.reward;
            state.repLv += c.repGain;
            addLog(`[계약 성공] ${c.client} 납기 내 완수! 보너스 +${formatMoney(c.reward)} · 명성 +${c.repGain}`);
            floatTexts.push({ x: LW - 195, y: 40, text: `계약 완수 +${formatMoney(c.reward)}!`, alpha: 1.6, color: 'primary' });
            state.activeContract = null;
            renderContractSection();
          }
        } else {
          floatTexts.push({ x: LW - 180, y: laneY + 8, text: `수율 미달(${state.activeContract.minYield}% 필요)`, alpha: 1.1, color: 'warning' });
        }
      }
    } else {
      // 불량 폐기 (원판 값만 날리고 매출 $0!)
      state.scrapped += 1;
      floatTexts.push({ x: LW - 88, y: laneY - 8, text: '불량 폐기 ($0)', alpha: 1.25, color: 'danger' });
    }
  }

  // ==========================================================================
  // UI 패널 렌더링
  // ==========================================================================
  function renderEquipList() {
    equipListEl.innerHTML = Object.keys(EQUIP_DEFS).map((k) => {
      const def = EQUIP_DEFS[k];
      const lv = state.equips[k];
      const isMax = lv >= def.maxLv;
      const cost = getEquipCost(k);
      const canBuy = !isMax && state.cash >= cost;
      const dots = Array.from({ length: def.maxLv }, (_, idx) => `<span class="lv-dot ${idx < lv ? 'filled' : ''}"></span>`).join('');

      return `
        <div class="upgrade-item">
          <div class="up-info">
            <div class="up-title">
              <span>${def.title}</span>
              <span class="pill">Lv.${lv} / ${def.maxLv}</span>
            </div>
            <div class="up-desc">${def.descFn(lv)}</div>
            <div class="level-dots">${dots}</div>
          </div>
          <button type="button" class="up-btn ${isMax ? 'done' : ''}" data-equip="${k}" ${(!canBuy || isMax) ? 'disabled' : ''}>
            ${isMax ? '최고 단계' : `증설 ${formatMoney(cost)}`}
          </button>
        </div>
      `;
    }).join('');

    equipListEl.querySelectorAll('[data-equip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.equip;
        const def = EQUIP_DEFS[key];
        if (state.equips[key] >= def.maxLv) return;
        const cost = getEquipCost(key);
        if (state.cash < cost) return;

        state.cash -= cost;
        state.equips[key] += 1;
        addLog(`${def.title} Lv.${state.equips[key]} 증설 완료`);
        saveState();
        renderAllPanels();
      });
    });
  }

  function renderRndList() {
    rndListEl.innerHTML = PROCESS_NODES.map((n) => {
      const isUnlocked = n.id <= state.unlockedNode;
      const isCurrent = n.id === state.nodeIdx;
      const isNext = n.id === state.unlockedNode + 1;
      const canResearch = isNext && state.cash >= n.cost;

      // 현재 내 설비 기준으로 이 공정 가동 시 예상 수율과 1매당 기대 마진 계산!
      const estYield = getEffectiveYield(n.id);
      const estPrice = getGoodWaferPrice(n.id);
      const estWaferCost = getWaferMarketPrice(n.id);
      const estProfitPerWafer = Math.round(estPrice * (estYield / 100) - estWaferCost);
      const profitColor = estProfitPerWafer > 0 && estYield >= 65 ? 'var(--success)' : 'var(--danger)';

      let btnHtml = '';
      if (isCurrent) {
        btnHtml = `<button type="button" class="up-btn done" disabled>가동 중</button>`;
      } else if (isUnlocked) {
        btnHtml = `<button type="button" class="up-btn" data-select-node="${n.id}">라인 전환</button>`;
      } else if (isNext) {
        btnHtml = `<button type="button" class="up-btn" data-research-node="${n.id}" ${canResearch ? '' : 'disabled'}>연구 ${formatMoney(n.cost)}</button>`;
      } else {
        btnHtml = `<button type="button" class="up-btn" disabled>이전 공정 필요</button>`;
      }

      return `
        <div class="upgrade-item">
          <div class="up-info">
            <div class="up-title">
              <span>${n.name} (${n.short})</span>
              <span class="pill">원판 ${formatMoney(estWaferCost)}</span>
            </div>
            <div class="up-desc">${n.desc}</div>
            <div style="font-size:0.78rem;font-weight:700;color:${profitColor};margin-top:4px;">
              내 설비 기준 예상 수율 ${estYield.toFixed(1)}% · 장당 기대 마진 ${formatMoney(estProfitPerWafer)}
            </div>
          </div>
          ${btnHtml}
        </div>
      `;
    }).join('');

    rndListEl.querySelectorAll('[data-research-node]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nid = Number(btn.dataset.researchNode);
        const node = PROCESS_NODES[nid];
        if (!node || nid !== state.unlockedNode + 1 || state.cash < node.cost) return;

        state.cash -= node.cost;
        state.unlockedNode = nid;
        state.nodeIdx = nid;
        addLog(`[신공정 해금] ${node.name} 연구 완료! 전력 부하와 실제 수율을 꼭 확인하세요.`);
        saveState();
        renderAllPanels();
      });
    });

    rndListEl.querySelectorAll('[data-select-node]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nid = Number(btn.dataset.selectNode);
        if (nid <= state.unlockedNode) {
          state.nodeIdx = nid;
          addLog(`생산 라인을 ${PROCESS_NODES[nid].name} 공정으로 변경했습니다.`);
          saveState();
          renderAllPanels();
        }
      });
    });
  }

  function buildOffer(nodeIdx, offerDef) {
    const node = PROCESS_NODES[nodeIdx];
    const target = offerDef.wafersBase + nodeIdx * 2;
    const reward = Math.round(node.price * target * offerDef.rewardMult);
    const penalty = Math.round(reward * offerDef.penaltyMult);
    return {
      key: offerDef.key,
      label: offerDef.label,
      client: CLIENT_NAMES[nodeIdx] || '글로벌 팹리스',
      nodeIdx,
      nodeName: node.name,
      short: node.short,
      done: 0,
      target,
      timeLeft: offerDef.timeSec,
      timeTotal: offerDef.timeSec,
      minYield: offerDef.minYield,
      reward,
      penalty,
      repGain: offerDef.repGain
    };
  }

  function renderContractSection() {
    const ac = state.activeContract;
    if (ac) {
      const pct = Math.min(100, Math.round((ac.done / ac.target) * 100));
      const mismatch = ac.nodeIdx !== undefined && ac.nodeIdx !== state.nodeIdx;
      contractBadgeEl.textContent = `남은 납기 ${Math.ceil(ac.timeLeft)}초`;
      contractsBoxEl.innerHTML = `
        <div class="contract-card active">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
            <strong style="font-size:0.92rem;">${ac.client} · ${ac.nodeName} ${ac.short}</strong>
            <span class="mono-val" style="font-size:0.83rem;">보상 +${formatMoney(ac.reward)}</span>
          </div>
          <div style="font-size:0.79rem;color:var(--text-sub);margin-bottom:6px;">
            품질 커트라인: <strong>수율 ${ac.minYield}% 이상</strong> · 실패 위약금: <span style="color:var(--danger);">-${formatMoney(ac.penalty)}</span>
          </div>
          ${mismatch ? `<div style="font-size:0.78rem;color:var(--danger);font-weight:700;margin-bottom:6px;">주의: 현재 가동 공정과 계약 공정(${ac.nodeName})이 달라 납품이 인정되지 않습니다!</div>` : ''}
          <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:5px;">
            <span id="ty-c-prog-txt">양품 납품 (${ac.done} / ${ac.target}장)</span>
            <strong id="ty-c-timer" style="color:var(--primary);">남은 시간 ${Math.ceil(ac.timeLeft)}초</strong>
          </div>
          <div class="f-track" style="height:8px;">
            <div id="ty-c-prog-bar" class="f-fill" style="width:${pct}%;"></div>
          </div>
        </div>
      `;
      return;
    }

    contractBadgeEl.textContent = '수주 가능 (3건)';
    const cards = CONTRACT_OFFERS.map((of) => {
      const o = buildOffer(state.nodeIdx, of);
      const yieldOk = getEffectiveYield() >= o.minYield;
      return `
        <div class="choice-card">
          <div>
            <span class="pill" style="font-size:0.7rem;">제한 ${o.timeTotal}초 · 수율 ${o.minYield}%+</span>
            <strong style="display:block;font-size:0.85rem;margin-top:6px;">${o.label} (${o.target}장)</strong>
            <span class="mono-val" style="font-size:0.81rem;display:block;margin-top:3px;">보상 +${formatMoney(o.reward)}</span>
            <span style="font-size:0.73rem;color:var(--danger);display:block;">기한 초과 시 -${formatMoney(o.penalty)}</span>
          </div>
          <button type="button" class="btn ${yieldOk ? 'btn-primary' : 'btn-secondary'}" data-start-offer="${of.key}" style="padding:6px 8px;font-size:0.76rem;width:100%;">
            ${yieldOk ? '계약 수주 시작' : `수율 부족 (${o.minYield}% 필요)`}
          </button>
        </div>
      `;
    }).join('');

    contractsBoxEl.innerHTML = `<div class="contract-choices" style="margin-top:0;">${cards}</div>`;

    contractsBoxEl.querySelectorAll('[data-start-offer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const def = CONTRACT_OFFERS.find((x) => x.key === btn.dataset.startOffer);
        if (!def) return;
        state.activeContract = buildOffer(state.nodeIdx, def);
        addLog(`[계약 착수] ${state.activeContract.timeTotal}초 안에 수율 ${state.activeContract.minYield}% 이상으로 ${state.activeContract.target}장을 출하하세요!`);
        renderContractSection();
        saveState();
      });
    });
  }

  function renderChipMuseum() {
    museumCountEl.textContent = `${state.unlockedNode + 1} / ${PROCESS_NODES.length}`;
    museumEl.innerHTML = PROCESS_NODES.map((n) => {
      const unlocked = n.id <= state.unlockedNode;
      const isCurrent = n.id === state.nodeIdx;
      const col = unlocked ? n.color : '#94a3b8';
      return `
        <button type="button" class="museum-slot ${unlocked ? 'unlocked' : ''} ${isCurrent ? 'current' : ''}" data-museum-node="${n.id}" ${unlocked ? '' : 'disabled'} style="padding:8px 6px;cursor:${unlocked ? 'pointer' : 'not-allowed'};">
          <span class="museum-node">${n.name}</span>
          <span class="museum-name">${unlocked ? n.short : '미해금'}</span>
        </button>
      `;
    }).join('');

    museumEl.querySelectorAll('[data-museum-node]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nid = Number(btn.dataset.museumNode);
        if (nid <= state.unlockedNode && nid !== state.nodeIdx) {
          state.nodeIdx = nid;
          addLog(`생산 라인을 ${PROCESS_NODES[nid].name} 공정으로 즉시 전환했습니다.`);
          saveState();
          renderAllPanels();
        }
      });
    });
  }

  function renderRivals() {
    const myShare = getMyMarketShare();
    const myLabel = userBoard.nick ? `내 파운드리 (${userBoard.nick})` : '내 파운드리 (SemiLab)';

    const merged = [
      ...RIVAL_FOUNDRIES.map((r) => ({ name: r.name, share: r.share, me: false, isRival: false })),
      ...(userBoard.entries || [])
        .filter((e) => e && e.name && e.name !== userBoard.nick)
        .slice(0, 2)
        .map((e) => ({ name: `[유저] ${e.name}`, share: Number(e.share) || 1.0, me: false, isRival: false })),
      { name: myLabel, share: myShare, me: true, isRival: false }
    ];

    if (urlRival) {
      merged.push({
        name: `[라이벌] ${urlRival.name}`,
        share: urlRival.share,
        me: false,
        isRival: true
      });

      if (rivalBannerEl) {
        rivalBannerEl.classList.remove('hidden');
        const diff = Number((myShare - urlRival.share).toFixed(1));
        rivalTitleEl.textContent = `${urlRival.name} 님의 파운드리 도전장 (목표 점유율 ${urlRival.share.toFixed(1)}% · ${urlRival.node} · ${urlRival.shipped.toLocaleString()}장 출하)`;
        if (diff > 0) {
          rivalStatusEl.textContent = `내 현재 점유율 ${myShare.toFixed(1)}%로 라이벌을 +${diff.toFixed(1)}%p 추월했습니다! 역전 기록을 링크로 다시 공유해 보세요.`;
          rivalBadgeEl.textContent = '라이벌 추월 성공!';
          if (!urlRival.beatenLogged) {
            urlRival.beatenLogged = true;
            addLog(`[라이벌 격파] ${urlRival.name} 님의 점유율(${urlRival.share.toFixed(1)}%)을 추월했습니다!`);
          }
        } else {
          rivalStatusEl.textContent = `현재 내 점유율 ${myShare.toFixed(1)}% — 추월까지 ${(Math.abs(diff) + 0.1).toFixed(1)}%p 남았습니다.`;
          rivalBadgeEl.textContent = '추격 진행 중';
        }
      }
    }

    const list = merged.sort((a, b) => b.share - a.share);
    const myRank = list.findIndex((x) => x.me) + 1;
    rankPillEl.textContent = myRank === 1 ? '통합 1위 달성!' : `통합 ${myRank}위 (${myShare}%)`;

    rivalsBoxEl.innerHTML = list.map((item, idx) => `
      <div class="rival-row ${item.me ? 'me' : ''}" style="${item.isRival ? 'border:1px solid var(--warning);background:var(--warning-soft);padding:3px 6px;border-radius:7px;' : ''}">
        <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${idx + 1}. ${escapeHtml(item.name)}</span>
        <div class="f-track" style="height:7px;">
          <div class="f-fill" style="width:${Math.min(100, item.share * 1.65)}%;background:${item.me ? 'var(--primary)' : (item.isRival ? 'var(--warning)' : 'var(--border-strong)')};"></div>
        </div>
        <span class="mono-val" style="text-align:right;font-size:0.78rem;">${item.share.toFixed(1)}%</span>
      </div>
    `).join('');
  }

  // 전략 이벤트 (호재와 위기가 공존!)
  function triggerStrategicEvent() {
    const roll = Math.random();
    const freeSpace = getMaxStock() - state.waferStock;
    if (roll < 0.35 && freeSpace >= 5) {
      pendingEvent = {
        type: 'cheap_silicon',
        title: '폴리실리콘 원판 대량 할인 공급 제안!',
        desc: '원판 공급사가 시세의 반값(50% 할인)으로 창고 빈자리를 모두 채워주겠다고 제안했습니다.',
        btn: '반값으로 창고 채우기'
      };
    } else if (roll < 0.68) {
      const surgeFee = Math.round(PROCESS_NODES[state.nodeIdx].waferBase * 2.2);
      pendingEvent = {
        type: 'dust_alert',
        fee: surgeFee,
        title: '클린룸 미세 파티클 농도 상승 경보!',
        desc: `지금 필터 긴급 세정(${formatMoney(surgeFee)})을 수행하면 막을 수 있고, 무시하면 장비 컨디션이 18% 하락합니다.`,
        btn: `필터 세정 (${formatMoney(surgeFee)})`
      };
    } else {
      const spotQty = Math.min(state.waferStock, Math.max(3, state.equips.lines * 2));
      const spotPay = Math.round(getGoodWaferPrice() * spotQty * 1.25);
      if (spotQty < 2) return;
      pendingEvent = {
        type: 'spot_deal',
        qty: spotQty,
        pay: spotPay,
        title: '해외 바이어 현물 긴급 매입 요청!',
        desc: `창고 원판 ${spotQty}매를 즉시 가공 납품하는 조건으로 +${formatMoney(spotPay)} 현금을 바로 지급합니다.`,
        btn: `원판 ${spotQty}매 즉시 직거래`
      };
    }

    eventTitleEl.textContent = pendingEvent.title;
    eventDescEl.textContent = pendingEvent.desc;
    eventActionBtn.textContent = pendingEvent.btn;
    eventBannerEl.classList.remove('hidden');
  }

  eventActionBtn.addEventListener('click', () => {
    if (!pendingEvent) return;
    if (pendingEvent.type === 'cheap_silicon') {
      const space = getMaxStock() - state.waferStock;
      const halfPrice = Math.max(20, Math.round(getWaferMarketPrice() * 0.5));
      const count = Math.min(space, Math.floor(state.cash / halfPrice));
      if (count > 0) {
        state.cash -= count * halfPrice;
        state.waferStock += count;
        addLog(`반값 특가로 실리콘 원판 ${count}매를 확보했습니다!`);
      } else {
        addLog('보유 현금이 부족하거나 이미 창고가 가득 찼습니다.');
      }
    } else if (pendingEvent.type === 'dust_alert') {
      if (state.cash >= pendingEvent.fee) {
        state.cash -= pendingEvent.fee;
        state.condition = 100;
        addLog('클린룸 HEPA 필터 세정 완료 — 파티클 위기를 완벽히 방어했습니다.');
      } else {
        state.condition = Math.max(58, state.condition - 18);
        addLog('세정 비용 부족으로 클린룸 컨디션이 하락했습니다.');
      }
    } else if (pendingEvent.type === 'spot_deal') {
      if (state.waferStock >= pendingEvent.qty) {
        state.waferStock -= pendingEvent.qty;
        state.cash += pendingEvent.pay;
        state.shipped += pendingEvent.qty;
        addLog(`현물 직거래 성사! +${formatMoney(pendingEvent.pay)} 즉시 입금`);
      }
    }
    pendingEvent = null;
    eventBannerEl.classList.add('hidden');
    refreshHUD();
    saveState();
  });

  eventCloseBtn.addEventListener('click', () => {
    if (pendingEvent?.type === 'dust_alert') {
      state.condition = Math.max(58, state.condition - 18);
      addLog('파티클 경보를 무시하여 장비 컨디션이 18% 하락했습니다.');
    }
    pendingEvent = null;
    eventBannerEl.classList.add('hidden');
    refreshHUD();
  });

  // ==========================================================================
  // 상단 고정 바 & HUD 실시간 동기화
  // ==========================================================================
  function refreshHUD() {
    const node = PROCESS_NODES[state.nodeIdx];
    const maxStock = getMaxStock();
    const usedMW = getUsedPowerMW();
    const maxMW = getMaxPowerMW();
    const yPct = getEffectiveYield();
    const goodPrice = getGoodWaferPrice();
    const waferCost = getWaferMarketPrice();
    const opex = getOpexPerSec();
    const repCost = getRepairCost();
    const cycle = getCycleSeconds();
    const turboMult = turboTimer > 0 ? 2.0 : 1.0;

    // 현재 실제 가동 중인 레인 수 기준 초당 기대 순수익 계산
    const activeLanesCount = lanes.slice(0, state.equips.lines).filter((l) => l.active).length;
    const grossPerSec = paused ? 0 : ((goodPrice * (yPct / 100) - waferCost) * activeLanesCount / cycle) * turboMult;
    const netPerSec = paused ? 0 : Math.round(grossPerSec - (activeLanesCount > 0 ? opex : 0));

    // 1. 상단 고정 스티키 바 업데이트 (언제 어디서나 자금·재고·전력·수율 확인!)
    sfCashEl.textContent = formatMoney(state.cash);
    sfNetEl.textContent = `${netPerSec >= 0 ? '+' : ''}${formatMoney(netPerSec)}/s`;
    sfNetEl.style.color = netPerSec >= 0 ? 'var(--success)' : 'var(--danger)';
    sfWafersEl.textContent = `${state.waferStock} / ${maxStock}매`;
    sfWafersEl.style.color = state.waferStock <= 3 ? 'var(--warning)' : 'var(--text)';
    sfPowerEl.textContent = `${usedMW} / ${maxMW} MW`;
    sfPowerEl.style.color = usedMW > maxMW ? 'var(--danger)' : 'var(--text)';
    sfYieldEl.textContent = `${yPct.toFixed(1)}%`;
    sfYieldEl.style.color = yPct >= 75 ? 'var(--success)' : (yPct >= 55 ? 'var(--warning)' : 'var(--danger)');

    const space = maxStock - state.waferStock;
    const buy10Qty = Math.min(10, space);
    sfBuy10Btn.textContent = space <= 0 ? '창고 가득 참' : `+원판 ${buy10Qty}매 (${formatMoney(buy10Qty * waferCost)})`;
    sfBuy10Btn.disabled = space <= 0 || state.cash < waferCost;
    sfFillBtn.disabled = space <= 0 || state.cash < waferCost;

    const condInt = Math.round(state.condition);
    sfRepairBtn.textContent = condInt >= 99 ? `정비 완료(100%)` : `정비 ${condInt}% (${formatMoney(repCost)})`;
    sfRepairBtn.className = condInt < 85 ? 'quick-btn warn' : 'quick-btn';
    sfRepairBtn.disabled = condInt >= 99 || state.cash < repCost;
    sfPauseBtn.textContent = paused ? '가동 재개' : '일시정지';

    // 2. 클린룸 상태 배지
    nodePillEl.textContent = `${node.name} · ${node.short}`;
    lineInfoEl.textContent = `레일 ${state.equips.lines} / 6줄`;
    overloadPillEl.classList.toggle('hidden', usedMW <= maxMW);
    nowaferPillEl.classList.toggle('hidden', state.waferStock > 0 || activeLanesCount > 0);

    // 터보(오버클럭) 버튼 (2.0배 10초)
    if (turboTimer > 0) {
      turboBtn.disabled = true;
      turboBtn.className = 'turbo-btn active';
      turboBtn.textContent = `오버클럭 가동 중 (${Math.ceil(turboTimer)}초)`;
    } else if (state.turboCharge >= 100) {
      turboBtn.disabled = false;
      turboBtn.className = 'turbo-btn ready';
      turboBtn.textContent = '오버클럭 발동! (10초 가속)';
    } else {
      turboBtn.disabled = true;
      turboBtn.className = 'turbo-btn';
      turboBtn.textContent = `오버클럭 충전 (${Math.floor(state.turboCharge)}%)`;
    }

    // 3. 원판 시세 조달 패널
    waferCostEl.textContent = `${formatMoney(waferCost)} / 매`;
    stockDetailEl.textContent = `${state.waferStock} / ${maxStock} 매`;
    if (state.marketMult <= 0.86) {
      marketTrendEl.textContent = `저점 매수 찬스 (${Math.round((1 - state.marketMult) * 100)}% 할인)`;
      marketTrendEl.style.color = 'var(--success)';
    } else if (state.marketMult >= 1.16) {
      marketTrendEl.textContent = `공급 부족 고점 (+${Math.round((state.marketMult - 1) * 100)}%)`;
      marketTrendEl.style.color = 'var(--danger)';
    } else {
      marketTrendEl.textContent = '평시 안정 시세';
      marketTrendEl.style.color = 'var(--text-sub)';
    }

    const q5 = Math.min(5, space);
    buy5Btn.textContent = space <= 0 ? '보관함 가득' : `+${q5}매 (${formatMoney(q5 * waferCost)})`;
    buy5Btn.disabled = space <= 0 || state.cash < waferCost;
    buyMaxBtn.disabled = space <= 0 || state.cash < waferCost;

    // 자금도 원판도 모두 바닥났을 때만 비상 구제 버튼 표시 (절대 게임 막힘 없음)
    const isStuck = state.waferStock === 0 && activeLanesCount === 0 && bonusWafers.length === 0 && state.cash < waferCost;
    emergencyBtn.classList.toggle('hidden', !isStuck);

    // 4. 손익 & 수율 패널
    condPillEl.textContent = `장비 컨디션 ${condInt}%`;
    statPriceEl.textContent = formatMoney(goodPrice);
    statYieldEl.textContent = `${yPct.toFixed(1)}% (난이도 -${node.diffPenalty}%p)`;
    statYieldEl.style.color = sfYieldEl.style.color;
    statOpexEl.textContent = `-${formatMoney(opex)}/s`;
    statScrapEl.textContent = `양품 ${state.shipped.toLocaleString()} / 폐기 ${state.scrapped.toLocaleString()}`;
    maintBtn.textContent = condInt >= 99 ? '모든 장비 컨디션 최상 (100%)' : `장비 정밀 점검 및 부품 교체 (${formatMoney(repCost)})`;
    maintBtn.disabled = condInt >= 99 || state.cash < repCost;

    // 5. 업그레이드 버튼 활성 동기화 & 계약 타이머
    equipListEl.querySelectorAll('[data-equip]').forEach((btn) => {
      const k = btn.dataset.equip;
      btn.disabled = state.equips[k] >= EQUIP_DEFS[k].maxLv || state.cash < getEquipCost(k);
    });
    rndListEl.querySelectorAll('[data-research-node]').forEach((btn) => {
      const nid = Number(btn.dataset.researchNode);
      btn.disabled = state.cash < PROCESS_NODES[nid].cost;
    });

    if (state.activeContract) {
      const ac = state.activeContract;
      contractBadgeEl.textContent = `남은 납기 ${Math.ceil(ac.timeLeft)}초`;
      const bar = document.getElementById('ty-c-prog-bar');
      const txt = document.getElementById('ty-c-prog-txt');
      const tm = document.getElementById('ty-c-timer');
      if (bar && txt && tm) {
        bar.style.width = `${Math.min(100, Math.round((ac.done / ac.target) * 100))}%`;
        txt.textContent = `양품 납품 (${ac.done} / ${ac.target}장)`;
        tm.textContent = `남은 시간 ${Math.ceil(ac.timeLeft)}초`;
        tm.style.color = ac.timeLeft <= 15 ? 'var(--danger)' : 'var(--primary)';
      }
    }

    renderRivals();
    updateCoachBar(usedMW, maxMW, yPct, waferCost, repCost, space);
  }

  function updateCoachBar(usedMW, maxMW, yPct, waferCost, repCost, space) {
    if (!coachBarEl || !coachMsgEl || !coachBtnEl) return;
    coachBarEl.className = 'coach-bar';
    coachActionFn = null;

    const powerCost = getEquipCost('power');
    const chamberCost = getEquipCost('chamber');

    if (state.waferStock <= 2 && state.cash >= waferCost && space > 0) {
      coachBarEl.className = 'coach-bar danger';
      coachMsgEl.textContent = '원판 재고가 거의 바닥났어요! 원판이 0장이 되면 공장이 멈추니 지금 원판을 사주세요.';
      coachBtnEl.textContent = '+원판 10매 바로 구매';
      coachBtnEl.classList.remove('hidden');
      coachActionFn = () => buyWafers(10);
    } else if (usedMW > maxMW) {
      coachBarEl.className = 'coach-bar danger';
      coachMsgEl.textContent = `전력이 부족해요(${usedMW}/${maxMW}MW)! 기계 속도와 수율이 떨어지고 있으니 ② 변전소 설비를 올리세요.`;
      if (state.equips.power < EQUIP_DEFS.power.maxLv && state.cash >= powerCost) {
        coachBtnEl.textContent = `② 변전소 증설 (${formatMoney(powerCost)})`;
        coachBtnEl.classList.remove('hidden');
        coachActionFn = () => {
          state.cash -= powerCost;
          state.equips.power += 1;
          addLog('코치 추천으로 변전소 전력 설비를 증설했습니다.');
          saveState();
          renderAllPanels();
        };
      } else {
        coachBtnEl.classList.add('hidden');
      }
    } else if (state.condition < 84 && state.cash >= repCost) {
      coachBarEl.className = 'coach-bar warn';
      coachMsgEl.textContent = `기계 컨디션이 ${Math.round(state.condition)}%로 낡아서 불량이 늘고 있어요. 지금 정비를 눌러주세요!`;
      coachBtnEl.textContent = `즉시 정비 (${formatMoney(repCost)})`;
      coachBtnEl.classList.remove('hidden');
      coachActionFn = () => repairEquipment(false);
    } else if (state.marketMult <= 0.86 && space >= 5 && state.cash >= waferCost * 3) {
      coachMsgEl.textContent = `찬스! 지금 실리콘 원판 가격이 평소보다 ${Math.round((1 - state.marketMult) * 100)}% 할인 중이에요. 쌀 때 미리 사두면 큰 이득!`;
      coachBtnEl.textContent = '할인가로 창고 채우기';
      coachBtnEl.classList.remove('hidden');
      coachActionFn = () => buyWafers(9999);
    } else if (yPct < 74 && state.equips.chamber < EQUIP_DEFS.chamber.maxLv && state.cash >= chamberCost) {
      coachBarEl.className = 'coach-bar warn';
      coachMsgEl.textContent = `현재 수율(${yPct.toFixed(1)}%)이 조금 낮아 불량 손실이 나요. ① 식각·증착 정밀 제어를 올려 수율을 높이세요!`;
      coachBtnEl.textContent = `① 수율 설비 증설 (${formatMoney(chamberCost)})`;
      coachBtnEl.classList.remove('hidden');
      coachActionFn = () => {
        state.cash -= chamberCost;
        state.equips.chamber += 1;
        addLog('코치 추천으로 식각·증착 수율 설비를 증설했습니다.');
        saveState();
        renderAllPanels();
      };
    } else if (!state.activeContract && yPct >= 73) {
      coachMsgEl.textContent = '공장이 아주 잘 돌아가고 있어요! 오른쪽 [보너스 수주 계약]에서 계약 시작을 누르면 큰 보너스 돈을 받습니다.';
      coachBtnEl.classList.add('hidden');
    } else {
      coachMsgEl.textContent = '순항 중! 돈이 모이면 왼쪽에서 설비를 올리거나 [② 새 나노 칩 연구]에서 더 비싼 칩에 도전해 보세요.';
      coachBtnEl.classList.add('hidden');
    }
  }

  function renderAllPanels() {
    renderEquipList();
    renderRndList();
    renderContractSection();
    renderChipMuseum();
    refreshHUD();
  }

  // 버튼 이벤트 바인딩
  sfBuy10Btn.addEventListener('click', () => buyWafers(10));
  sfFillBtn.addEventListener('click', () => buyWafers(9999));
  buy5Btn.addEventListener('click', () => buyWafers(5));
  buyMaxBtn.addEventListener('click', () => buyWafers(9999));
  sfRepairBtn.addEventListener('click', () => repairEquipment(false));
  maintBtn.addEventListener('click', () => repairEquipment(false));

  sfPauseBtn.addEventListener('click', () => {
    paused = !paused;
    refreshHUD();
  });

  emergencyBtn.addEventListener('click', () => {
    state.nodeIdx = 0; // 가장 저렴하고 수율 높은 130nm로 안전 복귀
    state.waferStock += 5;
    state.cash += 500;
    addLog('비상 회생 지원: 130nm 안전 라인으로 전환하고 원판 5매와 운영금 $500을 지원받았습니다.');
    renderAllPanels();
    saveState();
  });

  document.getElementById('ty-manual-btn').addEventListener('click', spawnManualWafer);

  turboBtn.addEventListener('click', () => {
    if (turboTimer <= 0 && state.turboCharge >= 100) {
      state.turboCharge = 0;
      turboTimer = 10.0;
      addLog('클린룸 오버클럭 가동! 10초간 라인 공정 속도가 가속됩니다.');
      refreshHUD();
    }
  });

  // 키보드 단축키 지원 (B: 원판 10매, R: 정비, Space: 수동 투입)
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === 'b' || e.key === 'B') {
      buyWafers(10);
    } else if (e.key === 'r' || e.key === 'R') {
      repairEquipment(false);
    } else if (e.code === 'Space' && document.activeElement?.tagName !== 'BUTTON') {
      e.preventDefault();
      spawnManualWafer();
    }
  });

  // 캔버스 클릭 조작 (기계 클릭 시 정비 / 좌측 투입함 클릭 시 원판 5매 구매)
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const lx = ((e.clientX - rect.left) / rect.width) * LW;
    if (lx < 96) {
      buyWafers(5);
      return;
    }
    if (state.condition < 96 && BAYS.some((b) => lx >= b.x && lx <= b.x + b.w)) {
      repairEquipment(false);
    }
  });

  if (coachBtnEl) {
    coachBtnEl.addEventListener('click', () => {
      if (typeof coachActionFn === 'function') coachActionFn();
    });
  }

  document.querySelectorAll('[data-tyright]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-tyright]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.dataset.tyright;
      document.getElementById('ty-right-contract').classList.toggle('hidden', target !== 'ty-right-contract');
      document.getElementById('ty-right-rank').classList.toggle('hidden', target !== 'ty-right-rank');
    });
  });

  document.querySelectorAll('[data-tytab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-tytab]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.dataset.tytab;
      document.getElementById('ty-equip-pane').classList.toggle('hidden', target !== 'ty-equip-pane');
      document.getElementById('ty-rnd-pane').classList.toggle('hidden', target !== 'ty-rnd-pane');
      renderRndList();
    });
  });

  if (rankSubmitBtn && nickInputEl) {
    rankSubmitBtn.addEventListener('click', () => {
      const nick = (nickInputEl.value || '').trim().slice(0, 14) || '익명엔지니어';
      nickInputEl.value = nick;
      const myShare = getMyMarketShare();
      const nodeName = PROCESS_NODES[state.unlockedNode].name;

      userBoard.nick = nick;
      const others = (userBoard.entries || []).filter((e) => e.name !== nick);
      userBoard.entries = [{ name: nick, share: myShare }, ...others].slice(0, 4);
      try {
        localStorage.setItem(BOARD_STORAGE_KEY, JSON.stringify(userBoard));
      } catch (_) {}

      const shareUrl = `https://kimsihoo110214-eng.github.io/tycoon.html?rival=${encodeURIComponent(nick)}&share=${myShare}&node=${encodeURIComponent(nodeName)}&shipped=${state.shipped}`;
      renderRivals();
      saveState();

      if (typeof copyTextSafe === 'function') {
        copyTextSafe(shareUrl, () => {
          if (shareFeedbackEl) {
            shareFeedbackEl.textContent = `[${nick} · 점유율 ${myShare}%] 1:1 라이벌 도전 링크가 복사되었습니다! 친구에게 붙여넣기 하세요.`;
          }
          addLog(`랭킹 등록 완료 (${nick}, ${myShare}%) — 클립보드에 1:1 라이벌 도전 링크를 복사했습니다.`);
        });
      }
    });
  }

  document.getElementById('ty-reset-btn').addEventListener('click', () => {
    if (window.confirm('파운드리 타이쿤 데이터를 초기화하고 처음부터 도전할까요?')) {
      try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
      state = JSON.parse(JSON.stringify(defaultState));
      lanes = Array.from({ length: 6 }, () => ({ active: false, prog: 0 }));
      bonusWafers = [];
      turboTimer = 0;
      logListEl.innerHTML = '';
      addLog('새 전략 파운드리 가동을 시작했습니다 (원판 재고 15매 보유).');
      renderAllPanels();
      saveState();
    }
  });

  // ==========================================================================
  // 클린룸 일러스트 캔버스 렌더링
  // ==========================================================================
  function getLaneY(laneIdx, activeLines) {
    const topY = 126, botY = 260;
    const step = (botY - topY) / Math.max(1, activeLines);
    return topY + step * (laneIdx + 0.5);
  }

  function drawCleanroom() {
    const p = getCanvasPalette();
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, LW, LH);

    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    for (let x = 0; x < LW; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, LH); ctx.stroke(); }
    for (let y = 0; y < LH; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(LW, y); ctx.stroke(); }

    // 하단 엔지니어 순찰 통로
    ctx.fillStyle = p.surface;
    ctx.fillRect(0, 278, LW, 47);
    ctx.strokeStyle = p.border;
    ctx.beginPath(); ctx.moveTo(0, 278); ctx.lineTo(LW, 278); ctx.stroke();

    drawInputCassette(p);
    drawShippingDock(p);

    const activeProgs = [
      ...lanes.slice(0, state.equips.lines).filter((l) => l.active).map((l) => l.prog),
      ...bonusWafers.map((bw) => bw.prog)
    ];
    const activeInBay = [
      activeProgs.some((pr) => pr >= 0.06 && pr <= 0.26),
      activeProgs.some((pr) => pr >= 0.28 && pr <= 0.49),
      activeProgs.some((pr) => pr >= 0.51 && pr <= 0.72),
      activeProgs.some((pr) => pr >= 0.74 && pr <= 0.94)
    ];

    const wornBay = state.condition < 86 ? (state.issueIdx % 4) : -1;
    BAYS.forEach((b, idx) => drawMachineStation(b, idx, activeInBay[idx], wornBay === idx, p));

    const lineCount = state.equips.lines;
    const trackStart = 76, trackEnd = 954;

    for (let i = 0; i < lineCount; i++) {
      const y = getLaneY(i, lineCount);
      ctx.strokeStyle = getUsedPowerMW() > getMaxPowerMW() ? p.danger : (turboTimer > 0 ? '#d97706' : p.wireOff);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(trackStart, y);
      ctx.lineTo(trackEnd, y);
      ctx.stroke();

      if (lanes[i].active) {
        const wx = trackStart + lanes[i].prog * (trackEnd - trackStart);
        drawProductToken(wx, y, lanes[i].prog, false, p);
      }
    }

    bonusWafers.forEach((bw) => {
      const lane = Math.min(lineCount - 1, bw.lane);
      const y = getLaneY(lane, lineCount);
      const wx = trackStart + bw.prog * (trackEnd - trackStart);
      drawProductToken(wx, y, bw.prog, true, p);
    });

    BAYS.forEach((b, idx) => drawMachineOverlayEffect(b, idx, activeInBay[idx]));
    drawWalkingEngineers(p);

    floatTexts.forEach((ft) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.alpha));
      const col = ft.color === 'danger' ? p.danger : (ft.color === 'warning' ? '#d97706' : (ft.color === 'primary' ? p.primary : p.success));
      drawText(ctx, ft.text, ft.x, ft.y, col, '12.5px');
      ctx.restore();
    });
  }

  function drawInputCassette(p) {
    ctx.fillStyle = p.surface;
    ctx.strokeStyle = state.waferStock === 0 ? '#d97706' : p.border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(14, 76, 64, 190, 8);
    else ctx.rect(14, 76, 64, 190);
    ctx.fill();
    ctx.stroke();

    drawText(ctx, '원판 창고', 46, 95, p.ink, '11.5px');
    drawText(ctx, `${state.waferStock}매`, 46, 111, state.waferStock === 0 ? '#d97706' : p.primary, '11px');

    // 실제 보유 원판 비율만큼 은색 웨이퍼 선반이 차오름!
    const ratio = state.waferStock / getMaxStock();
    const bars = Math.ceil(ratio * 7);
    for (let s = 0; s < 7; s++) {
      const sy = 240 - s * 17;
      ctx.fillStyle = s < bars ? '#64748b' : p.wireOff;
      ctx.globalAlpha = s < bars ? 0.95 : 0.25;
      ctx.fillRect(24, sy, 44, 5);
      ctx.globalAlpha = 1;
    }
  }

  function drawShippingDock(p) {
    ctx.fillStyle = p.surface;
    ctx.strokeStyle = p.success;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(952, 76, 74, 190, 8);
    else ctx.rect(952, 76, 74, 190);
    ctx.fill();
    ctx.stroke();

    drawText(ctx, '출하 도크', 989, 95, p.success, '11.5px');
    drawText(ctx, PROCESS_NODES[state.nodeIdx].name, 989, 111, p.muted, '10.5px');

    const boxes = Math.min(5, (state.shipped % 6) + (state.shipped > 0 ? 1 : 0));
    for (let b = 0; b < boxes; b++) {
      const by = 238 - b * 22;
      ctx.fillStyle = PROCESS_NODES[state.nodeIdx].color;
      ctx.globalAlpha = 0.88;
      ctx.fillRect(968, by, 42, 16);
      ctx.globalAlpha = 1;
    }
  }

  function drawMachineStation(b, idx, isWorking, isWorn, p) {
    ctx.fillStyle = p.surface;
    ctx.strokeStyle = isWorn ? '#d97706' : p.border;
    ctx.lineWidth = isWorn ? 2.2 : 1.3;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(b.x, 16, b.w, 252, 12);
    else ctx.rect(b.x, 16, b.w, 252);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(b.x + 18, 34, 5, 0, Math.PI * 2);
    ctx.fillStyle = isWorn ? '#f59e0b' : (isWorking ? p.success : '#94a3b8');
    ctx.fill();

    drawText(ctx, b.step, b.x + b.w / 2 + 4, 38, p.ink, '12.5px');
    drawText(ctx, b.sub, b.x + b.w / 2, 54, p.muted, '11px');

    const cx = b.x + b.w / 2;
    ctx.fillStyle = p.bg;
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1.2;
    ctx.fillRect(b.x + 18, 62, b.w - 36, 52);
    ctx.strokeRect(b.x + 18, 62, b.w - 36, 52);

    if (idx === 0) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - 24, 66, 48, 24);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(cx - 16, 90, 32, 12);
      drawText(ctx, '노광 렌즈', cx, 82, '#ffffff', '10px');
    } else if (idx === 1) {
      for (const dx of [-34, 34]) {
        ctx.beginPath();
        ctx.arc(cx + dx, 88, 16, 0, Math.PI * 2);
        ctx.fillStyle = isWorking ? 'rgba(168, 85, 247, 0.28)' : '#1e293b';
        ctx.fill();
        ctx.strokeStyle = isWorking ? '#a855f7' : '#64748b';
        ctx.lineWidth = 2;
        ctx.stroke();
        if (isWorking) {
          ctx.beginPath();
          ctx.arc(cx + dx, 88, 6 + Math.sin(animPhase * 6) * 2.5, 0, Math.PI * 2);
          ctx.fillStyle = '#c084fc';
          ctx.fill();
        }
      }
    } else if (idx === 2) {
      ctx.beginPath();
      ctx.arc(cx, 88, 18, 0, Math.PI * 2);
      ctx.fillStyle = '#fef3c7';
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      for (let k = 0; k < 4; k++) {
        const ang = animPhase * 3.5 + (k * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(cx, 88);
        ctx.lineTo(cx + Math.cos(ang) * 16, 88 + Math.sin(ang) * 16);
        ctx.stroke();
      }
    } else if (idx === 3) {
      const bounce = isWorking ? Math.abs(Math.sin(animPhase * 8)) * 7 : 0;
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - 32, 68 + bounce, 64, 17);
      ctx.strokeStyle = p.success;
      ctx.lineWidth = 1.8;
      for (let px = cx - 24; px <= cx + 24; px += 12) {
        ctx.beginPath();
        ctx.moveTo(px, 85 + bounce);
        ctx.lineTo(px, 98 + bounce);
        ctx.stroke();
      }
    }

    if (isWorn) {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(cx - 58, 18, 116, 22, 6);
      else ctx.rect(cx - 58, 18, 116, 22);
      ctx.fill();
      drawText(ctx, '클릭해 장비 정비!', cx, 33, '#ffffff', '11px');
    }
  }

  function drawMachineOverlayEffect(b, idx, isWorking) {
    if (!isWorking || idx !== 0) return;
    const cx = b.x + b.w / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(59, 130, 246, 0.13)';
    ctx.beginPath();
    ctx.moveTo(cx - 14, 102);
    ctx.lineTo(cx + 14, 102);
    ctx.lineTo(cx + 46, 256);
    ctx.lineTo(cx - 46, 256);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawProductToken(x, y, prog, isBonus, p) {
    const r = state.equips.lines >= 5 ? 9.5 : 11.5;

    if (prog >= 0.78) {
      const sz = r * 1.75;
      const chipCol = PROCESS_NODES[state.nodeIdx].color;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.4;
      for (const dy of [-4, 0, 4]) {
        ctx.beginPath();
        ctx.moveTo(x - sz * 0.72, y + dy);
        ctx.lineTo(x + sz * 0.72, y + dy);
        ctx.stroke();
      }
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = isBonus ? p.primary : p.success;
      ctx.lineWidth = 1.8;
      ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
      ctx.strokeRect(x - sz / 2, y - sz / 2, sz, sz);
      ctx.fillStyle = chipCol;
      ctx.fillRect(x - sz * 0.22, y - sz * 0.22, sz * 0.44, sz * 0.44);
      return;
    }

    let fillCol = '#94a3b8', strokeCol = '#64748b';
    if (prog >= 0.14 && prog < 0.34) { fillCol = '#3b82f6'; strokeCol = '#1d4ed8'; }
    else if (prog >= 0.34 && prog < 0.56) { fillCol = '#a855f7'; strokeCol = '#7e22ce'; }
    else if (prog >= 0.56) { fillCol = '#f59e0b'; strokeCol = '#b45309'; }

    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fillCol;
    ctx.fill();
    ctx.lineWidth = isBonus ? 2.2 : 1.4;
    ctx.strokeStyle = isBonus ? p.primary : strokeCol;
    ctx.stroke();

    if (prog >= 0.14) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.6, y - r * 0.25); ctx.lineTo(x + r * 0.6, y - r * 0.25);
      ctx.moveTo(x - r * 0.6, y + r * 0.25); ctx.lineTo(x + r * 0.6, y + r * 0.25);
      ctx.moveTo(x - r * 0.25, y - r * 0.6); ctx.lineTo(x - r * 0.25, y + r * 0.6);
      ctx.moveTo(x + r * 0.25, y - r * 0.6); ctx.lineTo(x + r * 0.25, y + r * 0.6);
      ctx.stroke();
    }
  }

  function drawWalkingEngineers(p) {
    const count = state.equips.engineer;
    for (let i = 0; i < count; i++) {
      const spanStart = 115 + i * 135;
      const ex = spanStart + Math.sin(animPhase * (0.9 + i * 0.12) + i * 1.7) * 90;
      const ey = 300;
      const legSwing = Math.sin(animPhase * 6 + i) * 3.5;

      ctx.strokeStyle = p.primary;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(ex, ey + 5); ctx.lineTo(ex - legSwing, ey + 16);
      ctx.moveTo(ex, ey + 5); ctx.lineTo(ex + legSwing, ey + 16);
      ctx.stroke();

      ctx.fillStyle = '#e0f2fe';
      ctx.strokeStyle = p.primary;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(ex - 6, ey - 7, 12, 13, 4);
      else ctx.rect(ex - 6, ey - 7, 12, 13);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ex, ey - 12.5, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(ex - 3.5, ey - 14, 7, 2.6);
    }
    drawText(ctx, `근무 엔지니어 ${count}명`, 78, 319, p.muted, '10.5px');
  }

  redrawHooks.push(drawCleanroom);

  // ==========================================================================
  // 메인 실시간 시뮬레이션 루프 (1x 정속)
  // ==========================================================================
  let lastTime = performance.now();
  let saveTimer = 0;
  let uiTimer = 0;

  function tick(now) {
    const rawDt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    if (!paused) {
      if (turboTimer > 0) turboTimer = Math.max(0, turboTimer - rawDt);
      const speedMult = turboTimer > 0 ? 2.0 : 1.0;
      const dt = rawDt * speedMult;
      animPhase += dt;

      // 1. 물류팀 Lv.3 이상 자동 원판 발주 체크
      if (state.equips.logistics >= 3 && state.waferStock <= Math.ceil(getMaxStock() * 0.25) && state.marketMult <= 1.15) {
        const autoQty = Math.min(10, getMaxStock() - state.waferStock, Math.floor(state.cash / getWaferMarketPrice()));
        if (autoQty > 0) {
          state.cash -= autoQty * getWaferMarketPrice();
          state.waferStock += autoQty;
        }
      }

      // 2. 빈 레인에 원판 재고 자동 투입 & 이동
      const cycle = getCycleSeconds();
      const stepProg = dt / cycle;
      let anyRunning = false;

      for (let i = 0; i < state.equips.lines; i++) {
        if (!lanes[i].active && state.waferStock > 0) {
          // 레일 간격이 예쁘게 벌어지도록 순차 투입
          const blocked = lanes.slice(0, state.equips.lines).some((other) => other.active && other.prog < (0.16 / state.equips.lines));
          if (!blocked) {
            state.waferStock -= 1;
            lanes[i].active = true;
            lanes[i].prog = 0.0;
          }
        }
        if (lanes[i].active) {
          anyRunning = true;
          lanes[i].prog += stepProg;
          if (lanes[i].prog >= 1.0) {
            lanes[i].active = false;
            lanes[i].prog = 0.0;
            onWaferFinished(i);
          }
        }
      }

      for (let b = bonusWafers.length - 1; b >= 0; b--) {
        anyRunning = true;
        bonusWafers[b].prog += stepProg * 1.15;
        if (bonusWafers[b].prog >= 1.0) {
          const lane = Math.min(state.equips.lines - 1, bonusWafers[b].lane);
          bonusWafers.splice(b, 1);
          onWaferFinished(lane);
        }
      }

      // 3. 가동 중일 때만 고정 유지비(OPEX) 차감 및 기계 마모 진행
      if (anyRunning) {
        state.cash = Math.max(0, state.cash - getOpexPerSec() * rawDt);
        const wearFactor = Math.max(0.22, 1 - (state.equips.engineer - 1) * 0.16);
        state.condition = Math.max(55.0, state.condition - rawDt * 0.36 * wearFactor);
      }

      // 엔지니어 Lv.4 이상 자동 예방 정비
      if (state.equips.engineer >= 4 && state.condition <= 88.0 && state.cash >= getRepairCost()) {
        repairEquipment(true);
      }

      // 4. 진행 중인 납기 계약 타이머 감소 및 실패 판정
      if (state.activeContract) {
        state.activeContract.timeLeft -= rawDt;
        if (state.activeContract.timeLeft <= 0) {
          const pen = state.activeContract.penalty;
          state.cash = Math.max(0, state.cash - pen);
          state.repLv = Math.max(1, state.repLv - 1);
          addLog(`[납기 초과 실패] 기한 내 수량을 채우지 못해 위약금 -${formatMoney(pen)} 지불 및 명성이 하락했습니다.`);
          floatTexts.push({ x: LW / 2, y: 55, text: `납기 초과 위약금 -${formatMoney(pen)}`, alpha: 1.5, color: 'danger' });
          state.activeContract = null;
          renderContractSection();
        }
      }

      // 5. 원판 시장 시세 변동 (11초 주기)
      marketTimer -= rawDt;
      if (marketTimer <= 0) {
        marketTimer = 10 + Math.random() * 5;
        const delta = (Math.random() - 0.48) * 0.24;
        state.marketMult = Number(Math.min(1.38, Math.max(0.70, state.marketMult + delta)).toFixed(2));
        if (!document.getElementById('ty-rnd-pane').classList.contains('hidden')) renderRndList();
      }

      // 6. 전략 이벤트 발생
      if (!pendingEvent) {
        eventCooldown -= rawDt;
        if (eventCooldown <= 0) {
          eventCooldown = 32 + Math.random() * 14;
          triggerStrategicEvent();
        }
      }

      saveTimer += rawDt;
      if (saveTimer >= 4.0) {
        saveTimer = 0;
        saveState();
      }
    }

    for (let f = floatTexts.length - 1; f >= 0; f--) {
      floatTexts[f].y -= rawDt * 24;
      floatTexts[f].alpha -= rawDt * 0.82;
      if (floatTexts[f].alpha <= 0) floatTexts.splice(f, 1);
    }

    uiTimer += rawDt;
    if (uiTimer >= 0.25) {
      uiTimer = 0;
      refreshHUD();
    }

    drawCleanroom();
    requestAnimationFrame(tick);
  }

  addLog('전략 파운드리 클린룸 가동 개시 — 원판 재고와 전력(MW), 실제 수율을 관리하세요!');
  renderAllPanels();
  drawCleanroom();
  requestAnimationFrame(tick);
}
