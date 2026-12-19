// ============================================================================
// SemiLab Portal 2.0 - 메인 3대 시뮬레이터 & Fab CEO 랭킹 공유 엔진
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  if (document.getElementById('fab-canvas')) initFabSimulator();
  if (document.getElementById('wafer-canvas')) initWaferAI();
  if (document.getElementById('gate-canvas')) initCpuDesigner();
});

// 클립보드 안전 복사 헬퍼 (로컬 file:// 및 카톡 인앱 브라우저 호환)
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
  try { document.execCommand('copy'); onSuccess(); } catch (_) {}
  document.body.removeChild(ta);
}

function initTabs() {
  const btns = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.tab-panel');
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      btns.forEach((b) => b.classList.remove('active'));
      panels.forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      const target = document.getElementById(btn.dataset.tab);
      if (target) target.classList.add('active');
    });
  });
}

// ============================================================================
// PROJECT 1: 반도체 8대 공정 공장장(Fab CEO) 수율 챌린지 게임
// ============================================================================
const FAB_STEPS = [
  {
    name: '1. 웨이퍼 제조',
    fullTitle: '1단계: 웨이퍼 제조 (Wafering)',
    desc: '모래에서 추출한 고순도 실리콘(Si)을 뜨거운 열로 녹여 단결정 기둥(Ingot)으로 키운 뒤, 얇은 원판 모양으로 잘라 거울처럼 매끄럽게 연마합니다.',
    moneyTip: '💰 산업 포인트: 전 세계 실리콘 웨이퍼 시장은 일본 신에츠·섬코, 한국 SK실트론 등이 과점하는 핵심 소재 산업입니다.',
    paramName: '실리콘 용융 온도',
    unit: '°C',
    min: 1350,
    max: 1500,
    optimal: 1420,
    tolerance: 18,
    hint: '힌트: 실리콘 녹는점 약 1,414°C~1,425°C 유지'
  },
  {
    name: '2. 산화 공정',
    fullTitle: '2단계: 산화 공정 (Oxidation)',
    desc: '웨이퍼 표면에 산소나 수증기를 고온으로 뿌려 균일한 실리콘 산화막(SiO₂, 유리 성분의 절연막)을 씌워 누설 전류를 막는 보호층을 만듭니다.',
    moneyTip: '💰 산업 포인트: 초미세 공정으로 갈수록 원자 몇 개 두께의 균일한 절연막(High-K 소재) 기술이 수율을 좌우합니다.',
    paramName: '열산화 퍼니스 온도',
    unit: '°C',
    min: 700,
    max: 1200,
    optimal: 950,
    tolerance: 45,
    hint: '힌트: 균일한 열산화막 성장은 910°C~990°C 부근'
  },
  {
    name: '3. 포토(노광)',
    fullTitle: '3단계: 포토 공정 (Photolithography)',
    desc: '빛에 반응하는 감광액(PR)을 바르고, 회로 도면이 그려진 마스크에 극자외선(EUV) 빛을 쏘아 웨이퍼 위에 나노 단위의 회로 그림자를 찍어냅니다.',
    moneyTip: '💰 산업 포인트: 네덜란드 ASML이 독점 생산하는 EUV 노광장비는 1대에 3,000억~5,000억 원이 넘는 반도체 생태계 최고가 장비입니다.',
    paramName: 'EUV 노광 에너지량',
    unit: 'mJ/cm²',
    min: 10,
    max: 60,
    optimal: 34,
    tolerance: 5,
    hint: '힌트: 빛이 약하면 미노광, 강하면 선 번짐 (31~37 mJ/cm²)'
  },
  {
    name: '4. 식각 공정',
    fullTitle: '4단계: 식각 공정 (Etching)',
    desc: '포토 공정으로 그려진 회로 패턴만 남기고, 불필요한 산화막 부분을 플라즈마(이온 가스)나 화학 용액으로 정밀하게 깎아냅니다.',
    moneyTip: '💰 산업 포인트: 3D 낸드나 초미세 D램에서는 깊고 수직으로 구멍을 파는 건식 플라즈마 식각 장비(램리서치, 도쿄일렉트론 등)가 핵심입니다.',
    paramName: '플라즈마 식각 시간',
    unit: '초(sec)',
    min: 20,
    max: 120,
    optimal: 65,
    tolerance: 9,
    hint: '힌트: 과식각 손상을 막기 위해 60~70초 유지'
  },
  {
    name: '5. 증착·이온주입',
    fullTitle: '5단계: 박막 증착 & 이온 주입 (Deposition & Implantation)',
    desc: '부도체인 순수 실리콘에 붕소(B)나 인(P) 같은 불순물 이온을 빠르게 쏘아 넣어 전기가 통하는 반도체(N형/P형) 성질을 부여합니다.',
    moneyTip: '💰 산업 포인트: 원자 단위로 얇은 막을 쌓는 ALD(원자층 증착) 장비는 한국 소부장 기업(주성엔지니어링, 유진테크 등)도 세계적인 경쟁력을 갖고 있습니다.',
    paramName: '이온 가속 전압',
    unit: 'keV',
    min: 10,
    max: 100,
    optimal: 50,
    tolerance: 8,
    hint: '힌트: 정밀 접합 깊이를 위해 45~55 keV 조준'
  },
  {
    name: '6. 금속 배선',
    fullTitle: '6단계: 금속 배선 공정 (Metallization)',
    desc: '수십억 개의 트랜지스터들이 설계도대로 신호를 주고받을 수 있도록 구리(Cu)나 텅스텐(W)으로 초미세 나노 전기 길(배선)을 연결합니다.',
    moneyTip: '💰 산업 포인트: 배선이 가늘어지면 저항·발열이 커져서 차세대 배선 금속(몰리브덴, 루테늄) 도입이 활발합니다.',
    paramName: '구리 도금 전류 밀도',
    unit: 'mA/cm²',
    min: 5,
    max: 40,
    optimal: 20,
    tolerance: 4,
    hint: '힌트: 기포(Void) 없는 배선을 위해 18~22 mA/cm² 유지'
  },
  {
    name: '7. EDS 테스트',
    fullTitle: '7단계: EDS 전기적 특성 검사 (Electrical Die Sorting)',
    desc: '웨이퍼 위의 수백 개 칩에 미세한 바늘(Probe Card)을 접촉해 전기 신호를 흘려보내 정상 작동하는 양품 칩과 불량 칩을 골라냅니다.',
    moneyTip: '💰 산업 포인트: 테스트 소켓·프로브카드 분야는 리노공업, ISC 등 한국 알짜 소부장 기업들의 영업이익률이 매우 높은 영역입니다.',
    paramName: '프로브 탐침 접촉 압력',
    unit: 'g/pin',
    min: 1,
    max: 10,
    optimal: 4,
    tolerance: 1.2,
    hint: '힌트: 패드 손상 없는 최적 압력 3.3~4.7 g/pin'
  },
  {
    name: '8. HBM 패키징',
    fullTitle: '8단계: 첨단 패키징 공정 (Advanced Packaging)',
    desc: '웨이퍼를 개별 칩으로 자른 뒤 외부 충격으로부터 보호합니다. AI 시대에는 D램을 수직 적층해 GPU 옆에 붙이는 HBM·CoWoS 패키징이 핵심입니다.',
    moneyTip: '💰 산업 포인트: HBM 열압착 본더(한미반도체 등)와 TSMC CoWoS 패키징이 현재 AI 반도체 공급망의 가장 뜨거운 승부처입니다.',
    paramName: 'HBM 열압착 본딩 온도',
    unit: '°C',
    min: 180,
    max: 340,
    optimal: 260,
    tolerance: 16,
    hint: '힌트: 마이크로 범프 융착 온도 250~270°C 유지'
  }
];

const FAB_EVENTS = [
  { badge: '🟢 클린룸 안정 상태', desc: '온습도와 파티클 수치가 완벽합니다. 표준 권장 힌트대로 장비를 세팅하세요.', shift: 0, tight: 1.0 },
  { badge: '🟡 냉각수 온도 미세 상승!', desc: '돌발 상황: 공장 냉각수 온도가 올라갔습니다! 평소보다 설정값을 약간 낮춰야 유리할 수 있습니다 (허용 오차 좁아짐).', shift: -0.05, tight: 0.8 },
  { badge: '🟠 초정밀 AI 주문 긴급 투입!', desc: '엔비디아향 최고스펙 웨이퍼 로트입니다! 허용 오차 범위가 평소보다 까다롭습니다.', shift: 0, tight: 0.72 }
];

function initFabSimulator() {
  let stepIdx = 0;
  let currentYield = 100.0;
  const maxWaferValue = 18000;
  let stepCompleted = false;
  let activeEvent = FAB_EVENTS[0];

  const stepperEl = document.getElementById('fab-stepper');
  const titleEl = document.getElementById('fab-step-title');
  const badgeEl = document.getElementById('fab-step-badge');
  const descEl = document.getElementById('fab-step-desc');
  const tipEl = document.getElementById('fab-money-tip');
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
  const canvas = document.getElementById('fab-canvas');
  const ctx = canvas.getContext('2d');

  function loadBestScore() {
    try {
      const saved = localStorage.getItem('semilab_best_yield');
      bestEl.textContent = saved ? `${Number(saved).toFixed(1)}%` : '기록 없음';
    } catch (_) {
      bestEl.textContent = '-';
    }
  }

  function saveBestScore(score) {
    try {
      const prev = Number(localStorage.getItem('semilab_best_yield') || 0);
      if (score > prev) {
        localStorage.setItem('semilab_best_yield', String(score.toFixed(1)));
      }
      loadBestScore();
    } catch (_) {}
  }

  function sliderToReal(step, sliderVal) {
    const ratio = Number(sliderVal) / 100;
    const raw = step.min + ratio * (step.max - step.min);
    return step.max - step.min <= 15 ? Number(raw.toFixed(1)) : Math.round(raw);
  }

  function renderStepper() {
    stepperEl.innerHTML = '';
    FAB_STEPS.forEach((s, idx) => {
      const div = document.createElement('div');
      div.className = 'step-node' + (idx === stepIdx ? ' active' : idx < stepIdx || (idx === 7 && stepCompleted) ? ' done' : '');
      div.textContent = s.name;
      stepperEl.appendChild(div);
    });
  }

  function updateScoreUI() {
    yieldEl.textContent = `${currentYield.toFixed(1)}%`;
    const rev = Math.round(maxWaferValue * (currentYield / 100));
    revEl.textContent = `$${rev.toLocaleString()}`;
  }

  function getEngineerTier(y) {
    if (y >= 96) return { title: '👑 S+급 챌린저 팹 공장장 (수석 펠로우)', salary: '예상 스카우트 연봉 2.8억 원', msg: '전설적인 초미세 공정 수율입니다! TSMC·삼성전자·인텔이 전용기를 보내 스카우트합니다.' };
    if (y >= 88) return { title: '💎 다이아몬드 수석 공정 엔지니어', salary: '예상 연봉 1.6억 원', msg: '양산 라인 투입 즉시 흑자 전환! 글로벌 반도체 대기업 핵심 인재 등급입니다.' };
    if (y >= 75) return { title: '🥇 골드 정식 양산 엔지니어', salary: '예상 연봉 9,500만 원', msg: '안정적인 수율을 확보했습니다. 미세 오차만 더 줄이면 다이아 등급으로 승진할 수 있습니다!' };
    return { title: '🔧 실버 수습 클린룸 엔지니어', salary: '재교육 필요', msg: '불량 칩이 다소 많이 발생했습니다. 각 공정의 권장 힌트 범위를 자세히 보고 재도전해 보세요!' };
  }

  function loadStep() {
    const step = FAB_STEPS[stepIdx];
    stepCompleted = false;
    activeEvent = stepIdx === 0 ? FAB_EVENTS[0] : FAB_EVENTS[Math.random() < 0.55 ? 0 : (Math.random() < 0.5 ? 1 : 2)];

    renderStepper();
    titleEl.textContent = step.fullTitle;
    badgeEl.textContent = `Step ${stepIdx + 1} / 8`;
    descEl.textContent = step.desc;
    tipEl.textContent = step.moneyTip;
    eventBadgeEl.textContent = activeEvent.badge;
    eventDescEl.textContent = activeEvent.desc;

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
    nextBtn.textContent = stepIdx === 7 ? '8대 공정 완주 완료!' : '다음 공정으로 이동 →';

    drawFabCrossSection(ctx, canvas.width, canvas.height, stepIdx, false);
  }

  sliderEl.addEventListener('input', () => {
    const step = FAB_STEPS[stepIdx];
    paramValEl.textContent = `${sliderToReal(step, sliderEl.value)} ${step.unit}`;
  });

  runBtn.addEventListener('click', () => {
    const step = FAB_STEPS[stepIdx];
    const val = sliderToReal(step, sliderEl.value);
    const targetOpt = step.optimal + (step.max - step.min) * activeEvent.shift;
    const effTol = step.tolerance * activeEvent.tight;
    const diff = Math.abs(val - targetOpt);

    let loss = 0;
    let grade = 'good';
    let msg = '';

    if (diff <= effTol * 0.65) {
      loss = Number(((diff / effTol) * 0.6).toFixed(1));
      grade = 'good';
      msg = `✅ 초정밀 공정 성공! (${val}${step.unit}) 수율 손실 -${loss}%p`;
    } else if (diff <= effTol * 1.8) {
      loss = Number((2.2 + (diff / effTol) * 2.5).toFixed(1));
      grade = 'warn';
      msg = `⚠️ 미세 공정 오차 (${val}${step.unit}) → 수율 -${loss}%p 감소`;
    } else {
      loss = Number(Math.min(26, 7.5 + (diff / effTol) * 3.5).toFixed(1));
      grade = 'bad';
      msg = `🚨 공정 조건 이탈! (${val}${step.unit}) → 웨이퍼 손상으로 수율 -${loss}%p 급감`;
    }

    currentYield = Math.max(0, currentYield - loss);
    updateScoreUI();

    resultEl.textContent = msg;
    resultEl.className = `result-banner ${grade}`;
    stepCompleted = true;
    sliderEl.disabled = true;
    runBtn.disabled = true;

    const li = document.createElement('li');
    li.textContent = `[${step.name}] 설정: ${val}${step.unit} → 누적 수율 ${currentYield.toFixed(1)}%`;
    logList.prepend(li);

    drawFabCrossSection(ctx, canvas.width, canvas.height, stepIdx, true);

    if (stepIdx < 7) {
      nextBtn.disabled = false;
    } else {
      renderStepper();
      saveBestScore(currentYield);
      const rev = Math.round(maxWaferValue * (currentYield / 100));
      const tier = getEngineerTier(currentYield);
      tierTitleEl.textContent = `${tier.title} (${tier.salary})`;
      tierDescEl.textContent = `최종 수율 ${currentYield.toFixed(1)}% · 웨이퍼 매출 $${rev.toLocaleString()} 달성! — ${tier.msg}`;
      tierCardEl.classList.remove('hidden');
    }
  });

  shareBtn.addEventListener('click', () => {
    const rev = Math.round(maxWaferValue * (currentYield / 100));
    const tier = getEngineerTier(currentYield);
    const shareText = `[SemiLab 반도체 8대 공정 챌린지]\n내 최종 수율: ${currentYield.toFixed(1)}% (웨이퍼 매출 $${rev.toLocaleString()})\n달성 등급: ${tier.title}\n너도 수율 98% 넘길 수 있는지 도전해 봐! 👉 https://kimsihoo110214-eng.github.io/`;
    copyTextSafe(shareText, () => {
      shareBtn.textContent = '✅ 복사 완료! 카톡이나 단톡방에 붙여넣기(Ctrl+V) 하세요!';
      setTimeout(() => {
        shareBtn.textContent = '🔗 내 수율 기록 복사해서 친구에게 도전장 보내기';
      }, 3200);
    });
  });

  nextBtn.addEventListener('click', () => {
    if (stepIdx < 7) {
      stepIdx++;
      loadStep();
    }
  });

  resetBtn.addEventListener('click', () => {
    stepIdx = 0;
    currentYield = 100.0;
    logList.innerHTML = '';
    tierCardEl.classList.add('hidden');
    updateScoreUI();
    loadStep();
  });

  loadBestScore();
  updateScoreUI();
  loadStep();
}

function drawFabCrossSection(ctx, w, h, stepIdx, processed) {
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(35, 51, 87, 0.35)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 26) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 26) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

  const baseX = 70;
  const baseW = 380;

  ctx.fillStyle = '#334155';
  ctx.fillRect(baseX, 175, baseW, 55);
  ctx.strokeStyle = '#64748b';
  ctx.strokeRect(baseX, 175, baseW, 55);
  drawLabel(ctx, '순수 실리콘 웨이퍼 (Si 기판)', w / 2, 207, '#e2e8f0');

  if (stepIdx === 0 && !processed) {
    drawLabel(ctx, '가동 버튼을 눌러 단결정 실리콘 웨이퍼를 완성하세요', w / 2, 95, '#22d3ee');
    return;
  }

  if (stepIdx >= 1) {
    const etched = stepIdx > 3 || (stepIdx === 3 && processed);
    ctx.fillStyle = '#38bdf8';
    if (!etched) {
      ctx.fillRect(baseX, 150, baseW, 25);
      drawLabel(ctx, '산화막 (SiO₂ 절연층)', w / 2, 167, '#082f49');
    } else {
      ctx.fillRect(baseX, 150, 110, 25);
      ctx.fillRect(baseX + 150, 150, 80, 25);
      ctx.fillRect(baseX + 270, 150, 110, 25);
    }
  }

  if (stepIdx === 2) {
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(baseX, 134, baseW, 16);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(baseX + 20, 58, 90, 12);
    ctx.fillRect(baseX + 155, 58, 70, 12);
    ctx.fillRect(baseX + 270, 58, 90, 12);
    drawLabel(ctx, '회로 마스크 (포토마스크)', w / 2, 46, '#cbd5e1');

    if (processed) {
      ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
      ctx.fillRect(baseX + 110, 70, 45, 64);
      ctx.fillRect(baseX + 225, 70, 45, 64);
      drawLabel(ctx, 'EUV 극자외선 노광 완료!', w / 2, 105, '#22d3ee');
    }
  }

  if (stepIdx === 3 && processed) {
    ctx.fillStyle = 'rgba(244, 114, 182, 0.22)';
    ctx.fillRect(baseX + 110, 80, 40, 95);
    ctx.fillRect(baseX + 230, 80, 40, 95);
    drawLabel(ctx, '플라즈마 건식 식각 완료 (회로 홈 형성)', w / 2, 95, '#f472b6');
  }

  if (stepIdx > 4 || (stepIdx === 4 && processed)) {
    ctx.fillStyle = '#34d399';
    ctx.fillRect(baseX + 108, 175, 44, 22);
    ctx.fillRect(baseX + 228, 175, 44, 22);
    drawLabel(ctx, 'N+ 도핑', baseX + 130, 190, '#022c22', '11px');
    drawLabel(ctx, 'N+ 도핑', baseX + 250, 190, '#022c22', '11px');
  }

  if (stepIdx > 5 || (stepIdx === 5 && processed)) {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(baseX + 114, 122, 32, 53);
    ctx.fillRect(baseX + 234, 122, 32, 53);
    ctx.fillRect(baseX + 85, 112, 210, 12);
    drawLabel(ctx, '구리(Cu) 금속 배선 연결', w / 2, 102, '#fbbf24');
  }

  if (stepIdx === 6 && processed) {
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(baseX + 95, 50); ctx.lineTo(baseX + 125, 112);
    ctx.moveTo(baseX + 285, 50); ctx.lineTo(baseX + 255, 112);
    ctx.stroke();
    drawLabel(ctx, '⚡ EDS 전기 신호 통과 확인 (Pass/Fail 선별)', w / 2, 40, '#22d3ee');
  }

  if (stepIdx === 7 && processed) {
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(baseX - 12, 92, baseW + 24, 148);
    ctx.fillStyle = '#cbd5e1';
    for (let bx = baseX + 20; bx < baseX + baseW - 10; bx += 45) {
      ctx.beginPath();
      ctx.arc(bx, 246, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    drawLabel(ctx, 'AI 반도체 HBM 패키징 & 솔더 범프 완성!', w / 2, 72, '#34d399');
  }
}

function drawLabel(ctx, text, x, y, color, size = '13px') {
  ctx.fillStyle = color;
  ctx.font = `700 ${size} Pretendard, Malgun Gothic, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}

// ============================================================================
// PROJECT 2: AI 웨이퍼 불량 패턴 검출기
// ============================================================================
function initWaferAI() {
  const GRID = 21;
  const CENTER = (GRID - 1) / 2;
  const RADIUS = 9.7;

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

  const canvas = document.getElementById('wafer-canvas');
  const ctx = canvas.getContext('2d');
  const statsEl = document.getElementById('wafer-stats');
  const featureBox = document.getElementById('ai-features');
  const predNameEl = document.getElementById('ai-pred-name');
  const probListEl = document.getElementById('ai-prob-list');
  const causeEl = document.getElementById('ai-cause');
  const actionEl = document.getElementById('ai-action');

  const cellSize = canvas.width / GRID;

  function applyPattern(type) {
    validDies.forEach((d) => { wafer[d.r][d.c] = 0; });

    if (type === 'clear') {
      renderWafer();
      return;
    }

    validDies.forEach((d) => {
      if (Math.random() < 0.018) wafer[d.r][d.c] = 1;
    });

    if (type === 'center') {
      validDies.forEach((d) => {
        if (d.nd < 0.36 && Math.random() < 0.85) wafer[d.r][d.c] = 1;
      });
    } else if (type === 'edgering') {
      validDies.forEach((d) => {
        if (d.nd > 0.77 && Math.random() < 0.84) wafer[d.r][d.c] = 1;
      });
    } else if (type === 'scratch') {
      const angle = (Math.random() * 0.9 + 0.3);
      const offset = (Math.random() - 0.5) * 0.35;
      validDies.forEach((d) => {
        const lineDist = Math.abs(d.nc * Math.sin(angle) - d.nr * Math.cos(angle) + offset);
        if (lineDist < 0.085 && Math.abs(d.nr) < 0.82 && Math.random() < 0.9) {
          wafer[d.r][d.c] = 1;
        }
      });
    } else if (type === 'local') {
      const cr = 0.42 * (Math.random() > 0.5 ? 1 : -1);
      const cc = 0.38 * (Math.random() > 0.5 ? 1 : -1);
      validDies.forEach((d) => {
        const spotDist = Math.hypot(d.nr - cr, d.nc - cc);
        if (spotDist < 0.28 && Math.random() < 0.88) wafer[d.r][d.c] = 1;
      });
    }

    renderWafer();
    runAIClassifier();
  }

  function renderWafer() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, RADIUS * cellSize + 4, 0, Math.PI * 2);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    let failCount = 0;
    validDies.forEach((d) => {
      const state = wafer[d.r][d.c];
      if (state === 1) failCount++;
      const x = d.c * cellSize + 2;
      const y = d.r * cellSize + 2;
      const sz = cellSize - 4;

      ctx.fillStyle = state === 1 ? '#fb7185' : '#10b981';
      ctx.globalAlpha = state === 1 ? 0.95 : 0.32;
      ctx.fillRect(x, y, sz, sz);
      ctx.globalAlpha = 1;
    });

    statsEl.textContent = `총 칩: ${validDies.length}개 | 불량: ${failCount}개 (${((failCount / validDies.length) * 100).toFixed(1)}%)`;
  }

  let isDrawing = false;
  let drawMode = 1;

  function getCellFromPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const c = Math.floor(((clientX - rect.left) * scaleX) / cellSize);
    const r = Math.floor(((clientY - rect.top) * scaleY) / cellSize);
    return { r, c };
  }

  function paintAt(clientX, clientY) {
    const { r, c } = getCellFromPoint(clientX, clientY);
    if (r >= 0 && r < GRID && c >= 0 && c < GRID && wafer[r][c] !== -1) {
      wafer[r][c] = drawMode;
      renderWafer();
    }
  }

  canvas.addEventListener('mousedown', (e) => {
    const { r, c } = getCellFromPoint(e.clientX, e.clientY);
    if (r >= 0 && r < GRID && c >= 0 && c < GRID && wafer[r][c] !== -1) {
      isDrawing = true;
      drawMode = wafer[r][c] === 1 ? 0 : 1;
      paintAt(e.clientX, e.clientY);
    }
  });
  canvas.addEventListener('mousemove', (e) => { if (isDrawing) paintAt(e.clientX, e.clientY); });
  window.addEventListener('mouseup', () => { isDrawing = false; });

  // 스마트폰 모바일 터치 드로잉 지원
  canvas.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    if (!t) return;
    const { r, c } = getCellFromPoint(t.clientX, t.clientY);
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
    if (t) {
      e.preventDefault();
      paintAt(t.clientX, t.clientY);
    }
  }, { passive: false });
  window.addEventListener('touchend', () => { isDrawing = false; });

  document.querySelectorAll('.preset-bar .chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyPattern(btn.dataset.pattern));
  });

  document.getElementById('ai-analyze-btn').addEventListener('click', runAIClassifier);

  function runAIClassifier() {
    const defects = validDies.filter((d) => wafer[d.r][d.c] === 1);
    const total = validDies.length;
    const density = defects.length / total;

    let centerRatio = 0;
    let edgeRatio = 0;
    let linearity = 0;
    let clusterScore = 0;

    if (defects.length > 0) {
      centerRatio = defects.filter((d) => d.nd < 0.42).length / defects.length;
      edgeRatio = defects.filter((d) => d.nd > 0.74).length / defects.length;

      const meanR = defects.reduce((s, d) => s + d.nr, 0) / defects.length;
      const meanC = defects.reduce((s, d) => s + d.nc, 0) / defects.length;
      let srr = 0, scc = 0, src = 0;
      defects.forEach((d) => {
        const dr = d.nr - meanR;
        const dc = d.nc - meanC;
        srr += dr * dr;
        scc += dc * dc;
        src += dr * dc;
      });
      const trace = srr + scc;
      if (trace > 0.0001) {
        const det = srr * scc - src * src;
        const disc = Math.sqrt(Math.max(0, trace * trace - 4 * det));
        const l1 = (trace + disc) / 2;
        const l2 = (trace - disc) / 2;
        linearity = (l1 - l2) / (l1 + l2);
      }

      let neighborHits = 0;
      defects.forEach((d) => {
        let localHits = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = d.r + dr, nc = d.c + dc;
            if (nr >= 0 && nr < GRID && nc >= 0 && nc < GRID && wafer[nr][nc] === 1) {
              localHits++;
            }
          }
        }
        neighborHits += localHits / 8;
      });
      clusterScore = Math.min(1, (neighborHits / defects.length) * 1.6);
    }

    const featuresUI = [
      { label: '전체 불량 밀도', val: Math.min(1, density * 3.5), raw: `${(density * 100).toFixed(1)}%` },
      { label: '중심부 집중도 (Center)', val: centerRatio, raw: `${Math.round(centerRatio * 100)}%` },
      { label: '외곽 링 밀집도 (Edge)', val: edgeRatio, raw: `${Math.round(edgeRatio * 100)}%` },
      { label: 'PCA 선형성 (Scratch)', val: linearity, raw: linearity.toFixed(2) },
      { label: '이웃 군집도 (Cluster)', val: clusterScore, raw: clusterScore.toFixed(2) }
    ];

    featureBox.innerHTML = featuresUI.map((f) => `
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
    const probs = keys.map((k, i) => ({ key: k, prob: exps[i] / sumExp }))
                      .sort((a, b) => b.prob - a.prob);

    const DIAG_DB = {
      Normal: {
        ko: '✅ 정상 웨이퍼 (Normal / High Yield)',
        cause: '특정 공정에 치우친 공간적 불량 패턴이 없습니다.',
        action: '현재 클린룸 장비 세팅을 유지하고 바로 패키징 공정으로 이송합니다.'
      },
      Center: {
        ko: '🎯 중앙 집중형 불량 (Center Defect)',
        cause: '화학기상증착(CVD) 가스 분사 노즐 중앙부 유량 과다 또는 스핀 코팅 중앙 두께 불균일.',
        action: '증착 챔버 샤워헤드 유량 분포와 히터 중앙부 온도 센서를 보정하세요.'
      },
      'Edge-Ring': {
        ko: '⭕ 테두리 링 불량 (Edge-Ring Defect)',
        cause: '플라즈마 식각 챔버 가장자리 전기장 왜곡(Edge Sheath 효과) 또는 베벨 세정 불량.',
        action: '식각 챔버 포커스 링(Focus Ring) 마모 상태를 점검하고 교체 주기를 확인하세요.'
      },
      Scratch: {
        ko: '⚡ 선형 스크래치 불량 (Scratch Defect)',
        cause: 'CMP(화학적 기계적 연마) 패드 내 거대 입자 응집 또는 웨이퍼 이송 로봇 암 접촉.',
        action: 'CMP 슬러리 필터 교체 및 웨이퍼 핸들링 로봇 정렬 상태를 긴급 점검하세요.'
      },
      Local: {
        ko: '🦠 국소 군집 오염 (Local Cluster Defect)',
        cause: '특정 부위에 미세 먼지(Particle) 낙하 또는 세정액 물방울 잔류(Watermark) 발생.',
        action: '클린룸 HEPA 필터 파티클 카운터와 스핀 건조 장비를 점검하세요.'
      }
    };

    const best = probs[0];
    const info = DIAG_DB[best.key];
    predNameEl.textContent = `${info.ko} (신뢰도 ${(best.prob * 100).toFixed(1)}%)`;
    probListEl.innerHTML = probs.map((p) => `
      <span class="prob-chip">${p.key}: <strong>${(p.prob * 100).toFixed(1)}%</strong></span>
    `).join('');
    causeEl.textContent = info.cause;
    actionEl.textContent = info.action;
  }

  applyPattern('center');
}

// ============================================================================
// PROJECT 3: 0과 1 미니 CPU 연산기
// ============================================================================
function initCpuDesigner() {
  let gateType = 'AND';
  let inX = 0;
  let inY = 0;

  const btnX = document.getElementById('gate-in-a');
  const btnY = document.getElementById('gate-in-b');
  const gateCanvas = document.getElementById('gate-canvas');
  const gCtx = gateCanvas.getContext('2d');
  const gateExplainEl = document.getElementById('gate-explain');

  const GATE_INFO = {
    AND: {
      fn: (x, y) => x & y,
      desc: '<strong>AND (논리곱)</strong>: 입력 X와 Y가 <strong>둘 다 1일 때만 1</strong>이 출력됩니다. 직렬 연결된 2개의 트랜지스터 스위치 구조입니다.'
    },
    OR: {
      fn: (x, y) => x | y,
      desc: '<strong>OR (논리합)</strong>: 둘 중 <strong>하나라도 1이면 1</strong>이 출력됩니다. 병렬 연결된 트랜지스터 스위치 구조입니다.'
    },
    XOR: {
      fn: (x, y) => x ^ y,
      desc: '<strong>XOR (배타적 논리합)</strong>: 두 입력이 <strong>서로 다를 때만 1</strong>이 됩니다. 이진수 덧셈을 수행하는 <strong>CPU 가산기의 핵심 게이트</strong>입니다!'
    },
    NAND: {
      fn: (x, y) => (x & y) ^ 1,
      desc: '<strong>NAND (NOT + AND)</strong>: 이 게이트 조합만으로 세상의 모든 CPU 회로와 <strong>삼성·SK하이닉스의 NAND 플래시 메모리</strong>를 만들 수 있습니다!'
    }
  };

  function renderGateLab() {
    btnX.innerHTML = `입력 X: <strong>${inX}</strong>`;
    btnY.innerHTML = `입력 Y: <strong>${inY}</strong>`;
    btnX.classList.toggle('on', inX === 1);
    btnY.classList.toggle('on', inY === 1);

    const out = GATE_INFO[gateType].fn(inX, inY);
    gateExplainEl.innerHTML = `${GATE_INFO[gateType].desc}<br><br>현재 연산: <code style="color:#22d3ee;font-weight:700;">${inX} ${gateType} ${inY} = ${out}</code>`;

    const w = gateCanvas.width;
    const h = gateCanvas.height;
    gCtx.clearRect(0, 0, w, h);

    gCtx.lineWidth = 4;
    gCtx.strokeStyle = inX ? '#22d3ee' : '#334155';
    gCtx.beginPath(); gCtx.moveTo(30, 48); gCtx.lineTo(165, 48); gCtx.stroke();
    drawLabel(gCtx, `X = ${inX}`, 60, 36, inX ? '#22d3ee' : '#64748b');

    gCtx.strokeStyle = inY ? '#22d3ee' : '#334155';
    gCtx.beginPath(); gCtx.moveTo(30, 102); gCtx.lineTo(165, 102); gCtx.stroke();
    drawLabel(gCtx, `Y = ${inY}`, 60, 125, inY ? '#22d3ee' : '#64748b');

    gCtx.fillStyle = '#16213a';
    gCtx.strokeStyle = out ? '#34d399' : '#475569';
    gCtx.lineWidth = 2.5;
    gCtx.beginPath();
    if (gCtx.roundRect) {
      gCtx.roundRect(165, 28, 110, 94, 16);
    } else {
      gCtx.rect(165, 28, 110, 94);
    }
    gCtx.fill();
    gCtx.stroke();
    drawLabel(gCtx, `${gateType} GATE`, 220, 80, '#f8fafc', '15px');

    gCtx.lineWidth = 4;
    gCtx.strokeStyle = out ? '#34d399' : '#334155';
    gCtx.beginPath(); gCtx.moveTo(275, 75); gCtx.lineTo(395, 75); gCtx.stroke();

    gCtx.beginPath();
    gCtx.arc(402, 75, 14, 0, Math.PI * 2);
    gCtx.fillStyle = out ? '#34d399' : '#1e293b';
    gCtx.fill();
    gCtx.strokeStyle = out ? '#a7f3d0' : '#475569';
    gCtx.lineWidth = 2;
    gCtx.stroke();
    drawLabel(gCtx, `OUT = ${out}`, 355, 58, out ? '#34d399' : '#64748b');
  }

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
    const sum = axb ^ cin;
    const cout = (a & b) | (axb & cin);
    return { sum, cout };
  }

  function bitsToNum(arr) {
    return (arr[0] << 3) | (arr[1] << 2) | (arr[2] << 1) | arr[3];
  }

  function renderBitRow(container, arr, prefix) {
    container.innerHTML = '';
    arr.forEach((val, idx) => {
      const bitPos = 3 - idx;
      const weight = 1 << bitPos;
      const btn = document.createElement('button');
      btn.className = 'bit-cell' + (val === 1 ? ' on' : '');
      btn.innerHTML = `<span class="b-val">${val}</span><span class="b-pos">${prefix}${bitPos} (${weight})</span>`;
      btn.addEventListener('click', () => {
        arr[idx] ^= 1;
        renderALU();
      });
      container.appendChild(btn);
    });
  }

  function renderALU() {
    renderBitRow(rowAEl, bitsA, 'A');
    renderBitRow(rowBEl, bitsB, 'B');

    const numA = bitsToNum(bitsA);
    const numB = bitsToNum(bitsB);
    const binA = bitsA.join('');
    const binB = bitsB.join('');

    decAEl.textContent = `십진수: ${numA} (${binA}₂)`;
    decBEl.textContent = `십진수: ${numB} (${binB}₂)`;

    const outBits = [0, 0, 0, 0];
    let carry = 0;

    if (opcode === 'ADD' || opcode === 'SUB') {
      let cin = opcode === 'SUB' ? 1 : 0;
      for (let i = 3; i >= 0; i--) {
        const bInput = opcode === 'SUB' ? (bitsB[i] ^ 1) : bitsB[i];
        const fa = fullAdder(bitsA[i], bInput, cin);
        outBits[i] = fa.sum;
        cin = fa.cout;
      }
      carry = cin;
    } else if (opcode === 'AND') {
      for (let i = 0; i < 4; i++) outBits[i] = bitsA[i] & bitsB[i];
    } else if (opcode === 'XOR') {
      for (let i = 0; i < 4; i++) outBits[i] = bitsA[i] ^ bitsB[i];
    }

    const out4Val = bitsToNum(outBits);
    const zeroFlag = out4Val === 0 && (opcode !== 'ADD' || carry === 0) ? 1 : 0;

    const ledData = [
      { label: 'Cout(16)', val: opcode === 'ADD' ? carry : 0, isCarry: true },
      { label: 'Y3 (8)', val: outBits[0] },
      { label: 'Y2 (4)', val: outBits[1] },
      { label: 'Y1 (2)', val: outBits[2] },
      { label: 'Y0 (1)', val: outBits[3] }
    ];

    ledsEl.innerHTML = ledData.map((l) => `
      <div class="led-item ${l.val ? 'lit' : ''} ${l.isCarry ? 'carry' : ''}">
        <div class="led-dot"></div>
        <div><strong>${l.val}</strong></div>
        <div style="font-size:0.7rem;color:#93a6c9;">${l.label}</div>
      </div>
    `).join('');

    let eqText = '';
    let opCodeBin = "2'b00";
    if (opcode === 'ADD') {
      const fullSum = (carry << 4) | out4Val;
      eqText = `${numA} + ${numB} = ${fullSum} (${carry}${outBits.join('')}₂)`;
      opCodeBin = "2'b00";
    } else if (opcode === 'SUB') {
      const signedRes = numA - numB;
      eqText = `${numA} - ${numB} = ${signedRes} (4비트 출력: ${outBits.join('')}₂)`;
      opCodeBin = "2'b01";
    } else if (opcode === 'AND') {
      eqText = `${binA}₂ & ${binB}₂ = ${outBits.join('')}₂ (십진수 ${out4Val})`;
      opCodeBin = "2'b10";
    } else {
      eqText = `${binA}₂ ^ ${binB}₂ = ${outBits.join('')}₂ (십진수 ${out4Val})`;
      opCodeBin = "2'b11";
    }

    eqEl.textContent = eqText;
    flagsEl.textContent = `Carry(올림/빌림): ${carry} | Zero(결과 0 플래그): ${zeroFlag}`;

    verilogEl.textContent =
`// 엔비디아·삼성 시스템반도체 설계 표준 언어 (Verilog HDL)
module mini_alu_4bit (
    input  wire [3:0] A,       // 현재 스위치 입력 A = 4'b${binA} (${numA})
    input  wire [3:0] B,       // 현재 스위치 입력 B = 4'b${binB} (${numB})
    input  wire [1:0] opcode,  // 현재 명령어 선택   = ${opCodeBin} (${opcode})
    output reg  [3:0] Y,       // 4비트 연산 출력    = 4'b${outBits.join('')} (${out4Val})
    output reg        carry,   // 자리올림 플래그    = 1'b${carry}
    output wire       zero     // 결과가 0인지 확인  = 1'b${zeroFlag}
);

    always @(*) begin
        carry = 1'b0;
        case (opcode)
            2'b00: {carry, Y} = A + B;       // ADD: 전가산기 덧셈
            2'b01: {carry, Y} = A + (~B) + 1;// SUB: 2의 보수 뺄셈 회로
            2'b10: Y = A & B;                // AND: 비트별 논리곱
            2'b11: Y = A ^ B;                // XOR: 비트별 비교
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
