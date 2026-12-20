// ============================================================================
// SemiLab — 반도체 공정 · 웨이퍼 패턴 분석 · 디지털 회로 시뮬레이터 엔진
// ============================================================================

const redrawHooks = [];

document.addEventListener('DOMContentLoaded', () => {
  initTopbarObserver();
  initMobileBottomNav();
  initThemeToggle();
  initTabs();
  if (document.getElementById('fab-canvas')) initFabSimulator();
  if (document.getElementById('wafer-canvas')) initWaferAnalyzer();
  if (document.getElementById('gate-canvas')) initCpuDesigner();
});

// 스마트폰(<=768px) 하단 고정 네이티브 앱 탭바 자동 주입
function initMobileBottomNav() {
  if (document.querySelector('.mobile-bottom-nav')) return;
  const path = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const activeHub =
    path === 'tycoon.html' ? 'tycoon' :
    (path === 'market.html' || path === 'invest.html' || path === 'valuechain.html') ? 'market' :
    (path === 'tools.html' || path === 'circuit.html') ? 'tools' :
    (path === 'guide.html' || path === 'chips.html' || path === 'quiz.html' || path === 'research.html' || path.startsWith('topic-')) ? 'guide' :
    'home';

  const nav = document.createElement('nav');
  nav.className = 'mobile-bottom-nav';
  nav.setAttribute('aria-label', '모바일 하단 메뉴');
  nav.innerHTML = `
    <a href="index.html" class="mb-nav-item ${activeHub === 'home' ? 'active' : ''}">
      <svg viewBox="0 0 24 24"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>
      <span>홈·시황</span>
    </a>
    <a href="tycoon.html" class="mb-nav-item ${activeHub === 'tycoon' ? 'active' : ''}">
      <svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M7 7V4h10v3M8 13h8"/></svg>
      <span>타이쿤</span>
    </a>
    <a href="market.html" class="mb-nav-item ${activeHub === 'market' ? 'active' : ''}">
      <svg viewBox="0 0 24 24"><path d="M4 19h16M7 15l3-4 4 3 4-6"/></svg>
      <span>시장·기업</span>
    </a>
    <a href="tools.html" class="mb-nav-item ${activeHub === 'tools' ? 'active' : ''}">
      <svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/></svg>
      <span>계산기</span>
    </a>
    <a href="guide.html" class="mb-nav-item ${activeHub === 'guide' ? 'active' : ''}">
      <svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v19H6.5A2.5 2.5 0 0 1 4 18.5v-14A2.5 2.5 0 0 1 6.5 2z"/></svg>
      <span>백과·논문</span>
    </a>
  `;
  document.body.appendChild(nav);
}

// 모바일·태블릿에서 상단 메뉴가 2줄로 줄바꿈될 때 하단 스티키 바 위치 자동 동기화
function initTopbarObserver() {
  const topbar = document.querySelector('.topbar');
  if (!topbar) return;
  const sync = () => {
    document.documentElement.style.setProperty('--topbar-h', `${topbar.offsetHeight}px`);
  };
  sync();
  if (window.ResizeObserver) {
    new ResizeObserver(sync).observe(topbar);
  } else {
    window.addEventListener('resize', sync);
  }
}

// 다크 모드 / 라이트 모드 전환 (전 페이지 공통)
function initThemeToggle() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  const syncLabel = () => {
    const isDark = document.documentElement.classList.contains('dark');
    btn.textContent = isDark ? '라이트 모드' : '다크 모드';
  };
  syncLabel();
  btn.addEventListener('click', () => {
    const isDark = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('semilab_theme', isDark ? 'dark' : 'light'); } catch (_) { }
    syncLabel();
    redrawHooks.forEach((fn) => fn());
  });
}

// 고해상도(HiDPI / Retina) 캔버스 초기화
function setupHiDPICanvas(canvas, logicalW, logicalH) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.width = Math.round(logicalW * dpr);
  canvas.height = Math.round(logicalH * dpr);
  canvas.style.aspectRatio = `${logicalW} / ${logicalH}`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

function getCanvasPalette() {
  const isDark = document.documentElement.classList.contains('dark');
  return {
    bg: isDark ? '#13171f' : '#f8fafc',
    grid: isDark ? 'rgba(148, 163, 184, 0.09)' : 'rgba(15, 23, 42, 0.05)',
    ink: isDark ? '#f1f5f9' : '#0f172a',
    muted: isDark ? '#94a3b8' : '#64748b',
    wireOff: isDark ? '#2d3646' : '#cbd5e1',
    primary: isDark ? '#3b82f6' : '#2563eb',
    success: isDark ? '#10b981' : '#059669',
    danger: isDark ? '#f43f5e' : '#e11d48',
    surface: isDark ? '#1e2430' : '#ffffff',
    border: isDark ? '#384252' : '#cbd5e1'
  };
}

// 클립보드 안전 복사 (로컬 file:// 및 모바일 인앱 브라우저 완벽 호환)
function copyTextSafe(text, onSuccess) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(onSuccess).catch(() => fallbackCopy(text, onSuccess));
  } else {
    fallbackCopy(text, onSuccess);
  }
}

function fallbackCopy(text, onSuccess) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); onSuccess(); } catch (_) { }
  document.body.removeChild(ta);
}

function initTabs() {
  const btns = document.querySelectorAll('.tab-btn[data-tab]');
  if (!btns.length) return;
  const panels = document.querySelectorAll('.tab-panel');
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      btns.forEach((b) => b.classList.remove('active'));
      panels.forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      const target = document.getElementById(btn.dataset.tab);
      if (target) target.classList.add('active');
      redrawHooks.forEach((fn) => fn());
    });
  });
}

// ============================================================================
// SIMULATOR 1: 반도체 8대 공정 수율 시뮬레이터
// ============================================================================
const FAB_STEPS = [
  {
    name: '1. 웨이퍼',
    fullTitle: '1단계: 웨이퍼 제조 (Wafering)',
    desc: '고순도 폴리실리콘을 용융시켜 단결정 기둥(Ingot)으로 성장시킨 뒤, 얇은 원판으로 절단하고 경면 연마(CMP)하여 웨이퍼 기판을 제작합니다.',
    note: '산업 동향: 글로벌 실리콘 웨이퍼 시장은 일본 신에츠·SUMCO 및 한국 SK실트론 등이 핵심 공급망을 형성하고 있습니다.',
    paramName: '실리콘 용융 온도',
    unit: '°C',
    min: 1350,
    max: 1500,
    optimal: 1420,
    tolerance: 18,
    hint: '권장 범위: 1,414 ~ 1,425 °C'
  },
  {
    name: '2. 산화',
    fullTitle: '2단계: 산화 공정 (Oxidation)',
    desc: '고온의 퍼니스(Furnace)에서 산소 또는 수증기를 공급해 웨이퍼 표면에 균일한 실리콘 산화막(SiO₂) 절연층을 형성합니다.',
    note: '산업 동향: 선폭 미세화에 따라 누설 전류를 억제하기 위한 고유전율(High-K) 절연막 증착 기술의 중요도가 높아지고 있습니다.',
    paramName: '열산화 챔버 온도',
    unit: '°C',
    min: 700,
    max: 1200,
    optimal: 950,
    tolerance: 45,
    hint: '권장 범위: 910 ~ 990 °C'
  },
  {
    name: '3. 포토',
    fullTitle: '3단계: 포토 공정 (Photolithography)',
    desc: '감광액(Photoresist)을 도포한 웨이퍼 위에 포토마스크를 통과한 극자외선(EUV) 광원을 조사하여 미세 회로 패턴을 전사합니다.',
    note: '산업 동향: 13.5nm 파장의 EUV 노광장비는 네덜란드 ASML이 독점 공급하며 첨단 파운드리 경쟁력의 핵심 요소입니다.',
    paramName: 'EUV 노광 에너지',
    unit: 'mJ/cm²',
    min: 10,
    max: 60,
    optimal: 34,
    tolerance: 5,
    hint: '권장 범위: 31 ~ 37 mJ/cm²'
  },
  {
    name: '4. 식각',
    fullTitle: '4단계: 식각 공정 (Etching)',
    desc: '감광액 패턴으로 보호된 영역을 제외한 불필요한 박막을 반응성 플라즈마 이온(건식) 또는 화학 용액(습식)으로 선택 제거합니다.',
    note: '산업 동향: 고단수 3D NAND 및 미세 DRAM 공정에서는 고종횡비(HARC) 건식 플라즈마 식각 장비(Lam Research, TEL 등)가 필수적입니다.',
    paramName: '플라즈마 식각 시간',
    unit: 'sec',
    min: 20,
    max: 120,
    optimal: 65,
    tolerance: 9,
    hint: '권장 범위: 60 ~ 70 sec'
  },
  {
    name: '5. 증착·이온',
    fullTitle: '5단계: 박막 증착 및 이온 주입 (Deposition & Implant)',
    desc: '원자층 단위로 박막을 증착(ALD/CVD)하고, 15족(인)·13족(붕소) 불순물 이온을 가속 주입하여 N형·P형 전기적 특성을 형성합니다.',
    note: '산업 동향: 원자층 증착(ALD) 분야는 주성엔지니어링, 유진테크, 원익IPS 등 국내 장비 기업들의 기술 국산화가 활발한 영역입니다.',
    paramName: '이온 가속 에너지',
    unit: 'keV',
    min: 10,
    max: 100,
    optimal: 50,
    tolerance: 8,
    hint: '권장 범위: 45 ~ 55 keV'
  },
  {
    name: '6. 금속배선',
    fullTitle: '6단계: 금속 배선 공정 (Metallization)',
    desc: '트랜지스터 소자 간 전기 신호가 전달되도록 구리(Cu) 또는 텅스텐(W)을 다층 구조로 채우고 평탄화(CMP)하여 회로를 연결합니다.',
    note: '산업 동향: 미세 배선의 비저항 증가 문제를 극복하기 위해 몰리브덴(Mo)·루테늄(Ru) 등 차세대 배선 금속 도입이 추진되고 있습니다.',
    paramName: '구리 전해도금 전류밀도',
    unit: 'mA/cm²',
    min: 5,
    max: 40,
    optimal: 20,
    tolerance: 4,
    hint: '권장 범위: 18 ~ 22 mA/cm²'
  },
  {
    name: '7. EDS 검사',
    fullTitle: '7단계: EDS 전기적 특성 검사 (Electrical Die Sorting)',
    desc: '프로브 카드(Probe Card)의 미세 탐침을 웨이퍼 패드에 접촉시켜 각 칩(Die)의 전기적 동작 여부를 판별하고 불량 좌표를 기록합니다.',
    note: '산업 동향: 프로브 핀 및 테스트 소켓 시장은 리노공업, ISC 등 국내 부품 기업들이 글로벌 시장에서 높은 점유율을 보유하고 있습니다.',
    paramName: '탐침 접촉 하중',
    unit: 'g/pin',
    min: 1,
    max: 10,
    optimal: 4,
    tolerance: 1.2,
    hint: '권장 범위: 3.3 ~ 4.7 g/pin'
  },
  {
    name: '8. 패키징',
    fullTitle: '8단계: 첨단 패키징 (Advanced Packaging)',
    desc: '웨이퍼를 개별 칩으로 절단(Dicing)한 뒤 기판 위에 실장하고 보호 몰딩합니다. 고대역폭 메모리(HBM)는 수직 적층 열압착 본딩으로 구현됩니다.',
    note: '산업 동향: 복수의 칩을 하나의 인터포저 위에 집적하는 2.5D/3D 패키징(CoWoS)과 TC 본더(한미반도체 등)의 중요성이 급증하고 있습니다.',
    paramName: '열압착 본딩 온도',
    unit: '°C',
    min: 180,
    max: 340,
    optimal: 260,
    tolerance: 16,
    hint: '권장 범위: 250 ~ 270 °C'
  }
];

const FAB_CONDITIONS = [
  { badge: '표준 클린룸 환경', desc: '온습도 및 파티클 농도가 안정적입니다. 권장 공정 범위에 맞춰 장비를 가동하세요.', shift: 0, tight: 1.0 },
  { badge: '챔버 냉각수 온도 변동', desc: '설비 냉각수 온도가 미세 상승했습니다. 권장 중앙값보다 약간 낮은 세팅이 유리하며 허용 오차가 좁아집니다.', shift: -0.04, tight: 0.82 },
  { badge: '초미세 스펙 로트 투입', desc: '고밀도 스펙이 요구되는 웨이퍼 로트입니다. 공정 허용 오차(Margin)가 평소보다 엄격하게 적용됩니다.', shift: 0, tight: 0.74 }
];

function initFabSimulator() {
  const LW = 520, LH = 260;
  const canvas = document.getElementById('fab-canvas');
  const ctx = setupHiDPICanvas(canvas, LW, LH);

  let stepIdx = 0;
  let currentYield = 100.0;
  const maxWaferValue = 18000;
  let stepCompleted = false;
  let activeCond = FAB_CONDITIONS[0];

  const stepperEl = document.getElementById('fab-stepper');
  const titleEl = document.getElementById('fab-step-title');
  const badgeEl = document.getElementById('fab-step-badge');
  const descEl = document.getElementById('fab-step-desc');
  const noteEl = document.getElementById('fab-industry-note');
  const eventBadgeEl = document.getElementById('fab-event-badge');
  const eventDescEl = document.getElementById('fab-event-desc');
  const paramLabelEl = document.getElementById('fab-param-label');
  const paramValEl = document.getElementById('fab-param-value');
  const sliderEl = document.getElementById('fab-slider');
  const minLabelEl = document.getElementById('fab-min-label');
  const maxLabelEl = document.getElementById('fab-max-label');
  const hintEl = document.getElementById('fab-hint-text');
  const resultEl = document.getElementById('fab-step-result');
  const tierCardEl = document.getElementById('fab-tier-card');
  const tierTitleEl = document.getElementById('fab-tier-title');
  const tierDescEl = document.getElementById('fab-tier-desc');
  const shareBtn = document.getElementById('fab-share-btn');
  const runBtn = document.getElementById('fab-run-btn');
  const nextBtn = document.getElementById('fab-next-btn');
  const resetBtn = document.getElementById('fab-reset-btn');
  const logList = document.getElementById('fab-log-list');
  const yieldEl = document.getElementById('fab-yield');
  const revEl = document.getElementById('fab-revenue');
  const bestEl = document.getElementById('fab-best-yield');

  function loadBest() {
    try {
      const saved = localStorage.getItem('semilab_best_yield');
      bestEl.textContent = saved ? `${Number(saved).toFixed(1)}%` : '-';
    } catch (_) { bestEl.textContent = '-'; }
  }

  function saveBest(score) {
    try {
      const prev = Number(localStorage.getItem('semilab_best_yield') || 0);
      if (score > prev) localStorage.setItem('semilab_best_yield', String(score.toFixed(1)));
      loadBest();
    } catch (_) { }
  }

  function sliderToReal(step, val) {
    const raw = step.min + (Number(val) / 100) * (step.max - step.min);
    return step.max - step.min <= 15 ? Number(raw.toFixed(1)) : Math.round(raw);
  }

  function getGrade(y) {
    if (y >= 96) return { grade: 'Grade S · 양산 수율 최우수', msg: '전 공정에서 미세 오차를 완벽하게 제어했습니다. 최첨단 파운드리 양산 기준을 충족합니다.' };
    if (y >= 88) return { grade: 'Grade A · 안정 양산 수준', msg: '우수한 공정 제어 능력입니다. 일부 공정의 편차만 줄이면 최고 수율 달성이 가능합니다.' };
    if (y >= 75) return { grade: 'Grade B · 공정 보정 필요', msg: '기본 공정은 완료되었으나 오차 누적에 따른 수율 손실이 발생했습니다.' };
    return { grade: 'Grade C · 수율 미달 (재가동 권장)', msg: '권장 공정 범위를 벗어난 단계가 많습니다. 각 단계의 권장 범위를 확인해 재설계하세요.' };
  }

  function renderStepper() {
    stepperEl.innerHTML = '';
    FAB_STEPS.forEach((s, idx) => {
      const div = document.createElement('div');
      div.className = 'step-node' + (idx === stepIdx ? ' active' : (idx < stepIdx || (idx === 7 && stepCompleted)) ? ' done' : '');
      div.textContent = s.name;
      stepperEl.appendChild(div);
    });
  }

  function updateScoreUI() {
    yieldEl.textContent = `${currentYield.toFixed(1)}%`;
    revEl.textContent = `$${Math.round(maxWaferValue * (currentYield / 100)).toLocaleString()}`;
  }

  function redraw() {
    drawFabCrossSection(ctx, LW, LH, stepIdx, stepCompleted);
  }
  redrawHooks.push(redraw);

  function loadStep() {
    const step = FAB_STEPS[stepIdx];
    stepCompleted = false;
    activeCond = stepIdx === 0 ? FAB_CONDITIONS[0] : FAB_CONDITIONS[Math.random() < 0.58 ? 0 : (Math.random() < 0.5 ? 1 : 2)];

    renderStepper();
    titleEl.textContent = step.fullTitle;
    badgeEl.textContent = `Step ${stepIdx + 1} / 8`;
    descEl.textContent = step.desc;
    noteEl.textContent = step.note;
    eventBadgeEl.textContent = activeCond.badge;
    eventDescEl.textContent = activeCond.desc;

    paramLabelEl.textContent = step.paramName;
    minLabelEl.textContent = `${step.min} ${step.unit}`;
    maxLabelEl.textContent = `${step.max} ${step.unit}`;
    hintEl.textContent = step.hint;

    sliderEl.disabled = false;
    sliderEl.value = 22;
    paramValEl.textContent = `${sliderToReal(step, sliderEl.value)} ${step.unit}`;

    resultEl.className = 'result-banner hidden';
    if (stepIdx === 0) tierCardEl.classList.add('hidden');
    runBtn.disabled = false;
    nextBtn.disabled = true;
    nextBtn.textContent = stepIdx === 7 ? '전체 공정 완료' : '다음 단계 →';
    redraw();
  }

  sliderEl.addEventListener('input', () => {
    const step = FAB_STEPS[stepIdx];
    paramValEl.textContent = `${sliderToReal(step, sliderEl.value)} ${step.unit}`;
  });

  runBtn.addEventListener('click', () => {
    const step = FAB_STEPS[stepIdx];
    const val = sliderToReal(step, sliderEl.value);
    const targetOpt = step.optimal + (step.max - step.min) * activeCond.shift;
    const effTol = step.tolerance * activeCond.tight;
    const diff = Math.abs(val - targetOpt);

    let loss = 0, cls = 'good', msg = '';
    if (diff <= effTol * 0.65) {
      loss = Number(((diff / effTol) * 0.6).toFixed(1));
      cls = 'good';
      msg = `적정 공정 범위 달성 (${val} ${step.unit}) — 수율 손실 -${loss}%p`;
    } else if (diff <= effTol * 1.8) {
      loss = Number((2.2 + (diff / effTol) * 2.5).toFixed(1));
      cls = 'warn';
      msg = `미세 공정 편차 발생 (${val} ${step.unit}) — 수율 -${loss}%p 감소`;
    } else {
      loss = Number(Math.min(26, 7.5 + (diff / effTol) * 3.5).toFixed(1));
      cls = 'bad';
      msg = `공정 허용 범위 이탈 (${val} ${step.unit}) — 수율 -${loss}%p 급감`;
    }

    currentYield = Math.max(0, currentYield - loss);
    updateScoreUI();

    resultEl.textContent = msg;
    resultEl.className = `result-banner ${cls}`;
    stepCompleted = true;
    sliderEl.disabled = true;
    runBtn.disabled = true;

    const li = document.createElement('li');
    li.textContent = `[${step.name}] 설정값 ${val} ${step.unit} → 누적 수율 ${currentYield.toFixed(1)}%`;
    logList.prepend(li);
    redraw();

    if (stepIdx < 7) {
      nextBtn.disabled = false;
    } else {
      renderStepper();
      saveBest(currentYield);
      const rev = Math.round(maxWaferValue * (currentYield / 100));
      const g = getGrade(currentYield);
      tierTitleEl.textContent = g.grade;
      tierDescEl.textContent = `최종 수율 ${currentYield.toFixed(1)}% · 산출 가치 $${rev.toLocaleString()} — ${g.msg}`;
      tierCardEl.classList.remove('hidden');
    }
  });

  shareBtn.addEventListener('click', () => {
    const rev = Math.round(maxWaferValue * (currentYield / 100));
    const g = getGrade(currentYield);
    const text = `[SemiLab 반도체 8대 공정 시뮬레이션]\n달성 수율: ${currentYield.toFixed(1)}% ($${rev.toLocaleString()})\n판정 등급: ${g.grade}\n시뮬레이터 바로가기: https://kimsihoo110214-eng.github.io/`;
    copyTextSafe(text, () => {
      shareBtn.textContent = '클립보드에 복사되었습니다';
      setTimeout(() => { shareBtn.textContent = '결과 리포트 복사하기'; }, 2500);
    });
  });

  nextBtn.addEventListener('click', () => { if (stepIdx < 7) { stepIdx++; loadStep(); } });
  resetBtn.addEventListener('click', () => {
    stepIdx = 0;
    currentYield = 100.0;
    logList.innerHTML = '';
    tierCardEl.classList.add('hidden');
    updateScoreUI();
    loadStep();
  });

  loadBest();
  updateScoreUI();
  loadStep();
}

function drawFabCrossSection(ctx, w, h, stepIdx, processed) {
  const p = getCanvasPalette();
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = p.grid;
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 26) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 26) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

  const baseX = 70, baseW = 380;

  // 실리콘 기판
  ctx.fillStyle = '#475569';
  ctx.fillRect(baseX, 170, baseW, 52);
  drawText(ctx, '단결정 실리콘 기판 (Si Wafer)', w / 2, 200, '#ffffff', '12.5px');

  if (stepIdx === 0 && !processed) {
    drawText(ctx, '공정 가동 버튼을 눌러 실리콘 웨이퍼를 생성하세요', w / 2, 96, p.primary, '13px');
    return;
  }

  // 산화막
  if (stepIdx >= 1) {
    const etched = stepIdx > 3 || (stepIdx === 3 && processed);
    ctx.fillStyle = '#60a5fa';
    if (!etched) {
      ctx.fillRect(baseX, 146, baseW, 24);
      drawText(ctx, '실리콘 산화막 (SiO₂)', w / 2, 162, '#0f172a', '12px');
    } else {
      ctx.fillRect(baseX, 146, 110, 24);
      ctx.fillRect(baseX + 150, 146, 80, 24);
      ctx.fillRect(baseX + 270, 146, 110, 24);
    }
  }

  // 포토 노광
  if (stepIdx === 2) {
    ctx.fillStyle = '#818cf8';
    ctx.fillRect(baseX, 132, baseW, 14);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(baseX + 20, 56, 90, 10);
    ctx.fillRect(baseX + 155, 56, 70, 10);
    ctx.fillRect(baseX + 270, 56, 90, 10);
    drawText(ctx, '포토마스크 (Photomask)', w / 2, 44, p.muted, '12px');

    if (processed) {
      ctx.fillStyle = 'rgba(37, 99, 235, 0.18)';
      ctx.fillRect(baseX + 110, 66, 45, 66);
      ctx.fillRect(baseX + 225, 66, 45, 66);
      drawText(ctx, 'EUV 광원 조사 및 패턴 전사 완료', w / 2, 102, p.primary, '12.5px');
    }
  }

  // 식각
  if (stepIdx === 3 && processed) {
    ctx.fillStyle = 'rgba(225, 29, 72, 0.12)';
    ctx.fillRect(baseX + 110, 82, 40, 88);
    ctx.fillRect(baseX + 230, 82, 40, 88);
    drawText(ctx, '선택적 건식 식각 완료 (트렌치 형성)', w / 2, 95, p.danger, '12.5px');
  }

  // 이온 주입
  if (stepIdx > 4 || (stepIdx === 4 && processed)) {
    ctx.fillStyle = '#10b981';
    ctx.fillRect(baseX + 108, 170, 44, 20);
    ctx.fillRect(baseX + 228, 170, 44, 20);
    drawText(ctx, 'N+ 영역', baseX + 130, 184, '#022c22', '11px');
    drawText(ctx, 'N+ 영역', baseX + 250, 184, '#022c22', '11px');
  }

  // 금속 배선
  if (stepIdx > 5 || (stepIdx === 5 && processed)) {
    ctx.fillStyle = '#d97706';
    ctx.fillRect(baseX + 114, 120, 32, 50);
    ctx.fillRect(baseX + 234, 120, 32, 50);
    ctx.fillRect(baseX + 85, 110, 210, 10);
    drawText(ctx, '구리(Cu) 금속 배선층', w / 2, 98, p.ink, '12px');
  }

  // EDS 테스트
  if (stepIdx === 6 && processed) {
    ctx.strokeStyle = p.primary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(baseX + 95, 50); ctx.lineTo(baseX + 125, 110);
    ctx.moveTo(baseX + 285, 50); ctx.lineTo(baseX + 255, 110);
    ctx.stroke();
    drawText(ctx, '프로브 탐침 접촉 및 전기적 특성 검사 완료', w / 2, 38, p.primary, '12.5px');
  }

  // 패키징
  if (stepIdx === 7 && processed) {
    ctx.strokeStyle = p.success;
    ctx.lineWidth = 2;
    ctx.strokeRect(baseX - 12, 88, baseW + 24, 142);
    ctx.fillStyle = '#94a3b8';
    for (let bx = baseX + 20; bx < baseX + baseW - 10; bx += 45) {
      ctx.beginPath();
      ctx.arc(bx, 236, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    drawText(ctx, '패키지 몰딩 및 솔더 범프 형성 완료', w / 2, 70, p.success, '12.5px');
  }
}

function drawText(ctx, text, x, y, color, size = '12.5px', align = 'center') {
  ctx.fillStyle = color;
  ctx.font = `600 ${size} 'Pretendard Variable', Pretendard, -apple-system, sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

// ============================================================================
// SIMULATOR 2: EDS 웨이퍼 불량 패턴 공간 통계 분석기
// ============================================================================
function initWaferAnalyzer() {
  const SIZE = 360;
  const GRID = 21;
  const CENTER = (GRID - 1) / 2;
  const RADIUS = 9.7;
  const cellSize = SIZE / GRID;

  const canvas = document.getElementById('wafer-canvas');
  const ctx = setupHiDPICanvas(canvas, SIZE, SIZE);

  const wafer = Array.from({ length: GRID }, () => Array(GRID).fill(-1));
  const validDies = [];

  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      const dist = Math.hypot(r - CENTER, c - CENTER);
      if (dist <= RADIUS) {
        wafer[r][c] = 0;
        validDies.push({ r, c, nr: (r - CENTER) / RADIUS, nc: (c - CENTER) / RADIUS, nd: dist / RADIUS });
      }
    }
  }

  const statsEl = document.getElementById('wafer-stats');
  const featureBox = document.getElementById('wafer-features');
  const predNameEl = document.getElementById('wafer-pred-name');
  const probListEl = document.getElementById('wafer-prob-list');
  const causeEl = document.getElementById('wafer-cause');
  const actionEl = document.getElementById('wafer-action');

  function renderWafer() {
    const p = getCanvasPalette();
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, SIZE, SIZE);

    ctx.beginPath();
    ctx.arc(SIZE / 2, SIZE / 2, RADIUS * cellSize + 3, 0, Math.PI * 2);
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    let failCount = 0;
    validDies.forEach((d) => {
      const state = wafer[d.r][d.c];
      if (state === 1) failCount++;
      const x = d.c * cellSize + 1.8;
      const y = d.r * cellSize + 1.8;
      const sz = cellSize - 3.6;

      ctx.fillStyle = state === 1 ? p.danger : p.success;
      ctx.globalAlpha = state === 1 ? 0.92 : 0.25;
      ctx.fillRect(x, y, sz, sz);
      ctx.globalAlpha = 1;
    });

    statsEl.textContent = `전체 ${validDies.length}개 | 불량 ${failCount}개 (${((failCount / validDies.length) * 100).toFixed(1)}%)`;
  }
  redrawHooks.push(renderWafer);

  function applyPattern(type) {
    validDies.forEach((d) => { wafer[d.r][d.c] = 0; });

    if (type !== 'clear') {
      validDies.forEach((d) => { if (Math.random() < 0.016) wafer[d.r][d.c] = 1; });

      if (type === 'center') {
        validDies.forEach((d) => { if (d.nd < 0.36 && Math.random() < 0.85) wafer[d.r][d.c] = 1; });
      } else if (type === 'edgering') {
        validDies.forEach((d) => { if (d.nd > 0.77 && Math.random() < 0.84) wafer[d.r][d.c] = 1; });
      } else if (type === 'scratch') {
        const angle = Math.random() * 0.9 + 0.3;
        const offset = (Math.random() - 0.5) * 0.35;
        validDies.forEach((d) => {
          const lineDist = Math.abs(d.nc * Math.sin(angle) - d.nr * Math.cos(angle) + offset);
          if (lineDist < 0.085 && Math.abs(d.nr) < 0.82 && Math.random() < 0.9) wafer[d.r][d.c] = 1;
        });
      } else if (type === 'local') {
        const cr = 0.42 * (Math.random() > 0.5 ? 1 : -1);
        const cc = 0.38 * (Math.random() > 0.5 ? 1 : -1);
        validDies.forEach((d) => {
          if (Math.hypot(d.nr - cr, d.nc - cc) < 0.28 && Math.random() < 0.88) wafer[d.r][d.c] = 1;
        });
      }
    }

    renderWafer();
    analyzePattern();
  }

  let isDrawing = false;
  let drawMode = 1;

  function getCell(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const lx = ((clientX - rect.left) / rect.width) * SIZE;
    const ly = ((clientY - rect.top) / rect.height) * SIZE;
    return { r: Math.floor(ly / cellSize), c: Math.floor(lx / cellSize) };
  }

  function paintAt(clientX, clientY) {
    const { r, c } = getCell(clientX, clientY);
    if (r >= 0 && r < GRID && c >= 0 && c < GRID && wafer[r][c] !== -1) {
      wafer[r][c] = drawMode;
      renderWafer();
    }
  }

  canvas.addEventListener('mousedown', (e) => {
    const { r, c } = getCell(e.clientX, e.clientY);
    if (r >= 0 && r < GRID && c >= 0 && c < GRID && wafer[r][c] !== -1) {
      isDrawing = true;
      drawMode = wafer[r][c] === 1 ? 0 : 1;
      paintAt(e.clientX, e.clientY);
    }
  });
  canvas.addEventListener('mousemove', (e) => { if (isDrawing) paintAt(e.clientX, e.clientY); });
  window.addEventListener('mouseup', () => { isDrawing = false; });

  canvas.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    if (!t) return;
    const { r, c } = getCell(t.clientX, t.clientY);
    if (r >= 0 && r < GRID && c >= 0 && c < GRID && wafer[r][c] !== -1) {
      e.preventDefault();
      isDrawing = true;
      drawMode = wafer[r][c] === 1 ? 0 : 1;
      paintAt(t.clientX, t.clientY);
    }
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    if (!isDrawing) return;
    const t = e.touches[0];
    if (t) { e.preventDefault(); paintAt(t.clientX, t.clientY); }
  }, { passive: false });
  window.addEventListener('touchend', () => { isDrawing = false; });

  document.querySelectorAll('#tab-wafer .preset-bar .chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#tab-wafer .preset-bar .chip-btn').forEach((b) => b.classList.remove('active'));
      if (btn.dataset.pattern !== 'clear') btn.classList.add('active');
      applyPattern(btn.dataset.pattern);
    });
  });

  document.getElementById('wafer-analyze-btn').addEventListener('click', analyzePattern);

  function analyzePattern() {
    const defects = validDies.filter((d) => wafer[d.r][d.c] === 1);
    const density = defects.length / validDies.length;
    let centerRatio = 0, edgeRatio = 0, linearity = 0, clusterScore = 0;

    if (defects.length > 0) {
      centerRatio = defects.filter((d) => d.nd < 0.42).length / defects.length;
      edgeRatio = defects.filter((d) => d.nd > 0.74).length / defects.length;

      const meanR = defects.reduce((s, d) => s + d.nr, 0) / defects.length;
      const meanC = defects.reduce((s, d) => s + d.nc, 0) / defects.length;
      let srr = 0, scc = 0, src = 0;
      defects.forEach((d) => {
        const dr = d.nr - meanR, dc = d.nc - meanC;
        srr += dr * dr; scc += dc * dc; src += dr * dc;
      });
      const trace = srr + scc;
      if (trace > 0.0001) {
        const det = srr * scc - src * src;
        const disc = Math.sqrt(Math.max(0, trace * trace - 4 * det));
        linearity = disc / trace;
      }

      let neighborHits = 0;
      defects.forEach((d) => {
        let localHits = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if ((dr !== 0 || dc !== 0) && wafer[d.r + dr]?.[d.c + dc] === 1) localHits++;
          }
        }
        neighborHits += localHits / 8;
      });
      clusterScore = Math.min(1, (neighborHits / defects.length) * 1.6);
    }

    const metrics = [
      { label: '전체 불량 밀도', val: Math.min(1, density * 3.5), raw: `${(density * 100).toFixed(1)}%` },
      { label: '중심부 집중도', val: centerRatio, raw: `${Math.round(centerRatio * 100)}%` },
      { label: '외곽 링 밀집도', val: edgeRatio, raw: `${Math.round(edgeRatio * 100)}%` },
      { label: '주성분 선형성 (PCA)', val: linearity, raw: linearity.toFixed(2) },
      { label: '인접 칩 군집도', val: clusterScore, raw: clusterScore.toFixed(2) }
    ];

    featureBox.innerHTML = metrics.map((f) => `
      <div class="f-row">
        <span>${f.label}</span>
        <div class="f-track"><div class="f-fill" style="width:${Math.round(f.val * 100)}%"></div></div>
        <span class="mono-val">${f.raw}</span>
      </div>
    `).join('');

    const scores = {
      Normal: density < 0.045 ? 5.2 - density * 50 : -1.5,
      Center: centerRatio * 5.2 + clusterScore * 1.4 - edgeRatio * 2.0,
      'Edge-Ring': edgeRatio * 5.4 - centerRatio * 2.0,
      Scratch: linearity * 5.6 - clusterScore * 1.1 + (density > 0.025 ? 0.6 : -2),
      Local: clusterScore * 4.2 + (1 - centerRatio) * 1.3 + (1 - edgeRatio) * 1.3 - linearity * 1.6
    };
    if (density < 0.035) scores.Normal += 3.0;

    const keys = Object.keys(scores);
    const maxS = Math.max(...Object.values(scores));
    const exps = keys.map((k) => Math.exp(scores[k] - maxS));
    const sumExp = exps.reduce((a, b) => a + b, 0);
    const probs = keys.map((k, i) => ({ key: k, prob: exps[i] / sumExp })).sort((a, b) => b.prob - a.prob);

    const DB = {
      Normal: {
        ko: '정상 분포 (Normal)',
        cause: '특정 공정에 편향된 공간적 결함 클러스터가 관찰되지 않습니다.',
        action: '현재 장비 파라미터를 유지하고 후속 패키징 공정을 진행합니다.'
      },
      Center: {
        ko: '중앙 집중형 불량 (Center)',
        cause: 'CVD 박막 증착 샤워헤드 중앙부 유량 편차 또는 스핀 코팅 두께 불균일.',
        action: '증착 챔버 가스 분사 노즐 및 척(Chuck) 중앙부 히터 온도 분포를 교정합니다.'
      },
      'Edge-Ring': {
        ko: '외곽 링 불량 (Edge-Ring)',
        cause: '플라즈마 식각 챔버 가장자리 전기장 왜곡(Edge Sheath) 또는 베벨 세정 불량.',
        action: '식각 챔버 내 포커스 링(Focus Ring) 마모도를 측정하고 부품을 교체합니다.'
      },
      Scratch: {
        ko: '선형 스크래치 불량 (Scratch)',
        cause: 'CMP 연마 슬러리 내 응집 입자 또는 웨이퍼 이송 로봇 핸들러의 물리적 접촉.',
        action: 'CMP 패드 컨디셔닝 및 슬러리 필터 상태, 이송 암 정렬을 점검합니다.'
      },
      Local: {
        ko: '국소 군집 불량 (Local Cluster)',
        cause: '국소 영역 파티클 낙하 또는 습식 세정 후 건조 불량(Watermark).',
        action: '챔버 내부 파티클 카운트 및 스핀 드라이어 배기 유량을 점검합니다.'
      }
    };

    const best = probs[0];
    const info = DB[best.key];
    predNameEl.textContent = `${info.ko} · 일치율 ${(best.prob * 100).toFixed(1)}%`;
    probListEl.innerHTML = probs.map((p) => `
      <span class="prob-chip">${p.key} <strong>${(p.prob * 100).toFixed(1)}%</strong></span>
    `).join('');
    causeEl.textContent = info.cause;
    actionEl.textContent = info.action;
  }

  applyPattern('center');
}

// ============================================================================
// SIMULATOR 3: 논리 게이트 및 4-bit ALU 설계
// ============================================================================
function initCpuDesigner() {
  const GW = 440, GH = 145;
  const gateCanvas = document.getElementById('gate-canvas');
  const gCtx = setupHiDPICanvas(gateCanvas, GW, GH);

  let gateType = 'AND', inX = 0, inY = 0;
  const btnX = document.getElementById('gate-in-a');
  const btnY = document.getElementById('gate-in-b');
  const gateExplainEl = document.getElementById('gate-explain');

  const GATE_INFO = {
    AND: {
      fn: (x, y) => x & y,
      desc: '<strong>AND (논리곱)</strong>: 두 입력이 모두 1일 때만 출력이 1이 됩니다. 직렬 연결된 CMOS 스위치 구조입니다.'
    },
    OR: {
      fn: (x, y) => x | y,
      desc: '<strong>OR (논리합)</strong>: 입력 중 하나 이상이 1이면 출력이 1이 됩니다. 병렬 스위치 경로로 구성됩니다.'
    },
    XOR: {
      fn: (x, y) => x ^ y,
      desc: '<strong>XOR (배타적 논리합)</strong>: 두 입력이 서로 다를 때만 1을 출력하며, 이진 덧셈기(합 연산)의 핵심 게이트입니다.'
    },
    NAND: {
      fn: (x, y) => (x & y) ^ 1,
      desc: '<strong>NAND (부정 논리곱)</strong>: 모든 디지털 논리회로를 구성할 수 있는 범용 게이트(Universal Gate)이자 플래시 메모리의 기본 구조입니다.'
    }
  };

  function renderGateLab() {
    const p = getCanvasPalette();
    btnX.innerHTML = `입력 X: <strong>${inX}</strong>`;
    btnY.innerHTML = `입력 Y: <strong>${inY}</strong>`;
    btnX.classList.toggle('on', inX === 1);
    btnY.classList.toggle('on', inY === 1);

    const out = GATE_INFO[gateType].fn(inX, inY);
    gateExplainEl.innerHTML = `${GATE_INFO[gateType].desc}<div style="margin-top:8px;" class="mono-val">${inX} ${gateType} ${inY} = ${out}</div>`;

    gCtx.fillStyle = p.bg;
    gCtx.fillRect(0, 0, GW, GH);

    gCtx.lineWidth = 3;
    gCtx.strokeStyle = inX ? p.primary : p.wireOff;
    gCtx.beginPath(); gCtx.moveTo(32, 46); gCtx.lineTo(165, 46); gCtx.stroke();
    drawText(gCtx, `X = ${inX}`, 64, 34, inX ? p.primary : p.muted, '12px');

    gCtx.strokeStyle = inY ? p.primary : p.wireOff;
    gCtx.beginPath(); gCtx.moveTo(32, 100); gCtx.lineTo(165, 100); gCtx.stroke();
    drawText(gCtx, `Y = ${inY}`, 64, 122, inY ? p.primary : p.muted, '12px');

    gCtx.fillStyle = p.surface;
    gCtx.strokeStyle = out ? p.success : p.border;
    gCtx.lineWidth = 2;
    gCtx.beginPath();
    if (gCtx.roundRect) gCtx.roundRect(165, 26, 110, 92, 12);
    else gCtx.rect(165, 26, 110, 92);
    gCtx.fill();
    gCtx.stroke();
    drawText(gCtx, `${gateType}`, 220, 77, p.ink, '14px');

    gCtx.lineWidth = 3;
    gCtx.strokeStyle = out ? p.success : p.wireOff;
    gCtx.beginPath(); gCtx.moveTo(275, 72); gCtx.lineTo(392, 72); gCtx.stroke();

    gCtx.beginPath();
    gCtx.arc(400, 72, 11, 0, Math.PI * 2);
    gCtx.fillStyle = out ? p.success : p.wireOff;
    gCtx.fill();
    drawText(gCtx, `OUT = ${out}`, 352, 56, out ? p.success : p.muted, '12px');
  }
  redrawHooks.push(renderGateLab);

  btnX.addEventListener('click', () => { inX ^= 1; renderGateLab(); });
  btnY.addEventListener('click', () => { inY ^= 1; renderGateLab(); });
  document.querySelectorAll('#gate-selector .chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#gate-selector .chip-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      gateType = btn.dataset.gate;
      renderGateLab();
    });
  });

  // 4-bit ALU
  const bitsA = [0, 1, 0, 1];
  const bitsB = [0, 0, 1, 1];
  let opcode = 'ADD';

  const rowAEl = document.getElementById('alu-bits-a');
  const rowBEl = document.getElementById('alu-bits-b');
  const decAEl = document.getElementById('alu-a-dec');
  const decBEl = document.getElementById('alu-b-dec');
  const ledsEl = document.getElementById('alu-out-leds');
  const eqEl = document.getElementById('alu-equation');
  const flagsEl = document.getElementById('alu-flags');
  const verilogEl = document.getElementById('verilog-code');

  function fullAdder(a, b, cin) {
    const axb = a ^ b;
    return { sum: axb ^ cin, cout: (a & b) | (axb & cin) };
  }

  function bitsToNum(arr) {
    return (arr[0] << 3) | (arr[1] << 2) | (arr[2] << 1) | arr[3];
  }

  function renderBitRow(container, arr, prefix) {
    container.innerHTML = '';
    arr.forEach((val, idx) => {
      const bitPos = 3 - idx;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bit-cell' + (val === 1 ? ' on' : '');
      btn.innerHTML = `<span class="b-val">${val}</span><span class="b-pos">${prefix}${bitPos} (${1 << bitPos})</span>`;
      btn.addEventListener('click', () => { arr[idx] ^= 1; renderALU(); });
      container.appendChild(btn);
    });
  }

  function renderALU() {
    renderBitRow(rowAEl, bitsA, 'A');
    renderBitRow(rowBEl, bitsB, 'B');

    const numA = bitsToNum(bitsA), numB = bitsToNum(bitsB);
    const binA = bitsA.join(''), binB = bitsB.join('');
    decAEl.textContent = `10진수 ${numA} (${binA}₂)`;
    decBEl.textContent = `10진수 ${numB} (${binB}₂)`;

    const outBits = [0, 0, 0, 0];
    let carry = 0;

    if (opcode === 'ADD' || opcode === 'SUB') {
      let cin = opcode === 'SUB' ? 1 : 0;
      for (let i = 3; i >= 0; i--) {
        const fa = fullAdder(bitsA[i], opcode === 'SUB' ? (bitsB[i] ^ 1) : bitsB[i], cin);
        outBits[i] = fa.sum;
        cin = fa.cout;
      }
      carry = cin;
    } else if (opcode === 'AND') {
      for (let i = 0; i < 4; i++) outBits[i] = bitsA[i] & bitsB[i];
    } else {
      for (let i = 0; i < 4; i++) outBits[i] = bitsA[i] ^ bitsB[i];
    }

    const out4Val = bitsToNum(outBits);
    const zeroFlag = out4Val === 0 && (opcode !== 'ADD' || carry === 0) ? 1 : 0;

    const ledData = [
      { label: 'Cout', val: opcode === 'ADD' ? carry : 0, isCarry: true },
      { label: 'Y3 (8)', val: outBits[0] },
      { label: 'Y2 (4)', val: outBits[1] },
      { label: 'Y1 (2)', val: outBits[2] },
      { label: 'Y0 (1)', val: outBits[3] }
    ];

    ledsEl.innerHTML = ledData.map((l) => `
      <div class="led-item ${l.val ? 'lit' : ''} ${l.isCarry ? 'carry' : ''}">
        <div class="led-dot"></div>
        <div><strong>${l.val}</strong></div>
        <div style="font-size:0.7rem;color:var(--text-muted);">${l.label}</div>
      </div>
    `).join('');

    let eqText = '', opCodeBin = "2'b00";
    if (opcode === 'ADD') {
      eqText = `${numA} + ${numB} = ${(carry << 4) | out4Val} (${carry}${outBits.join('')}₂)`;
      opCodeBin = "2'b00";
    } else if (opcode === 'SUB') {
      eqText = `${numA} - ${numB} = ${numA - numB} (4-bit 출력 ${outBits.join('')}₂)`;
      opCodeBin = "2'b01";
    } else if (opcode === 'AND') {
      eqText = `${binA}₂ & ${binB}₂ = ${outBits.join('')}₂ (${out4Val})`;
      opCodeBin = "2'b10";
    } else {
      eqText = `${binA}₂ ^ ${binB}₂ = ${outBits.join('')}₂ (${out4Val})`;
      opCodeBin = "2'b11";
    }

    eqEl.textContent = eqText;
    flagsEl.textContent = `Carry: ${carry} | Zero: ${zeroFlag}`;

    verilogEl.textContent =
      `module alu_4bit (
    input  wire [3:0] A,       // 입력 A      = 4'b${binA} (${numA})
    input  wire [3:0] B,       // 입력 B      = 4'b${binB} (${numB})
    input  wire [1:0] opcode,  // 연산 선택   = ${opCodeBin} (${opcode})
    output reg  [3:0] Y,       // 연산 결과   = 4'b${outBits.join('')} (${out4Val})
    output reg        carry,   // 자리올림    = 1'b${carry}
    output wire       zero     // Zero 플래그 = 1'b${zeroFlag}
);

    always @(*) begin
        carry = 1'b0;
        case (opcode)
            2'b00: {carry, Y} = A + B;         // ADD: 4-bit 전가산기
            2'b01: {carry, Y} = A + (~B) + 1;  // SUB: 2의 보수 감산
            2'b10: Y = A & B;                  // AND: 비트 논리곱
            2'b11: Y = A ^ B;                  // XOR: 배타적 논리합
        endcase
    end

    assign zero = (Y == 4'b0000);
endmodule`;
  }

  document.querySelectorAll('#alu-opcodes .op-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#alu-opcodes .op-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      opcode = btn.dataset.op;
      renderALU();
    });
  });

  renderGateLab();
  renderALU();
}
