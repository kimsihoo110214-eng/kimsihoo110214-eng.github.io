// ============================================================================
// SemiLab — Neal.fun 스타일 나노 스케일 줌 탐험 & TechPowerUp 1:1 칩 다이 비교 DB
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('nano-zoom-canvas')) {
    initNanoZoomExplorer();
  }
  if (document.getElementById('die-compare-canvas')) {
    initDieComparator();
  }
});

const NANO_OBJECTS = [
  { nm: 10000000, label: '스마트폰 AP 칩 (10mm)', short: '칩 다이 10mm', color: '#2563eb', desc: '가로·세로 약 1cm 남짓한 손톱만 한 실리콘 조각 안에 약 190억~280억 개의 트랜지스터가 집적됩니다.' },
  { nm: 80000, label: '인간 머리카락 두께', short: '머리카락 80μm', color: '#64748b', desc: '성인 머리카락 한 올의 직경(약 80,000nm)입니다. 이 두께 안에 2nm 공정 게이트 40,000개를 일렬로 세울 수 있습니다.' },
  { nm: 7500, label: '인간 적혈구 세포', short: '적혈구 7.5μm', color: '#e11d48', desc: '모세혈관을 흐르는 적혈구 크기(7,500nm)입니다. 초기 1970년대 인텔 4004 트랜지스터 선폭(10,000nm)보다도 작습니다.' },
  { nm: 500, label: '클린룸 관리 미세먼지', short: '파티클 500nm', color: '#d97706', desc: '일반 실내 공기에는 수십만 개 떠다니지만, 나노 회로 위에 내려앉으면 배선 수십 줄을 단락시키는 거대 바위와 같습니다.' },
  { nm: 193, label: 'ArF 이머전 노광 파장', short: 'ArF 빛 193nm', color: '#0284c7', desc: '불화아르곤(ArF) 엑시머 레이저의 빛 파장입니다. 초순수(물) 굴절과 멀티패터닝을 동원해 7nm 공정까지 회로를 그려냈습니다.' },
  { nm: 100, label: '호흡기 바이러스 입자', short: '바이러스 100nm', color: '#0d9488', desc: '가시광선 파장(400~700nm)보다 작아 일반 광학 현미경으로는 볼 수 없고 전자현미경(SEM/TEM)으로만 관측되는 영역입니다.' },
  { nm: 14, label: '14nm FinFET 실리콘 핀', short: 'FinFET 14nm', color: '#4f46e5', desc: '누설 전류를 막기 위해 상어 지느러미처럼 수직으로 세운 입체 채널 폭입니다. 바이러스 1개보다 약 7배 작습니다.' },
  { nm: 13.5, label: 'EUV 극자외선 노광 파장', short: 'EUV 파장 13.5nm', color: '#7c3aed', desc: '공기와 유리 렌즈에 즉시 흡수되어 초고진공 챔버와 다층 반사 거울로만 반사시킬 수 있는 극자외선 빛의 파장입니다.' },
  { nm: 2.0, label: '2nm GAA 나노시트 두께', short: '2nm GAA 시트', color: '#059669', desc: '게이트가 상하좌우 4면을 감싸는 초박막 실리콘 시트로, 두께가 실리콘 원자 약 8~9개 층에 불과한 극한 물리 영역입니다.' },
  { nm: 0.235, label: '실리콘(Si) 원자 결합 거리', short: 'Si 원자 0.235nm', color: '#db2777', desc: '다이아몬드 입방 결정 구조를 이루는 이웃한 두 실리콘 원자핵 사이의 실제 거리(2.35 옹스트롬)입니다.' }
];

function formatNmScale(nm) {
  if (nm >= 1e6) return `${(nm / 1e6).toFixed(2)} mm (${Math.round(nm).toLocaleString()} nm)`;
  if (nm >= 1e3) return `${(nm / 1e3).toFixed(1)} μm (${Math.round(nm).toLocaleString()} nm)`;
  if (nm >= 10) return `${nm.toFixed(1)} nm`;
  return `${nm.toFixed(3)} nm`;
}

function initNanoZoomExplorer() {
  const W = 1040, H = 275;
  const canvas = document.getElementById('nano-zoom-canvas');
  const ctx = setupHiDPICanvas(canvas, W, H);

  const sliderEl = document.getElementById('nano-zoom-slider');
  const readoutEl = document.getElementById('nz-scale-readout');
  const ratioEl = document.getElementById('nano-zoom-ratio');
  const milestonesEl = document.getElementById('nz-milestones');
  const detailBoxEl = document.getElementById('nz-detail-box');

  // log10(10,000,000) = 7.0  --->  log10(0.15) = -0.824
  const LOG_MAX = 7.0;
  const LOG_MIN = -0.82;

  function sliderToNm(val) {
    const t = Number(val) / 1000;
    const logVal = LOG_MAX - t * (LOG_MAX - LOG_MIN);
    return Math.pow(10, logVal);
  }

  function nmToSlider(nm) {
    const logVal = Math.log10(nm);
    const t = (LOG_MAX - logVal) / (LOG_MAX - LOG_MIN);
    return Math.round(Math.max(0, Math.min(1000, t * 1000)));
  }

  milestonesEl.innerHTML = NANO_OBJECTS.map((obj, idx) => `
    <button type="button" class="chip-btn" data-nz-idx="${idx}">${obj.short}</button>
  `).join('');

  milestonesEl.querySelectorAll('[data-nz-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const obj = NANO_OBJECTS[Number(btn.dataset.nzIdx)];
      sliderEl.value = nmToSlider(obj.nm);
      renderZoom();
    });
  });

  function renderZoom() {
    const p = getCanvasPalette();
    const viewNm = sliderToNm(sliderEl.value);

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);

    const cx = W / 2;
    const cy = H / 2 + 4;
    const refRadius = 78; // 현재 viewNm 크기 물체가 반지름 78px 원으로 표시됨

    // 배경 동심원 스케일 눈금자 (0.1x, 1x, 10x)
    [0.1, 1, 10].forEach((mult) => {
      const r = refRadius * Math.pow(mult, 0.55);
      ctx.strokeStyle = mult === 1 ? p.border : p.grid;
      ctx.lineWidth = mult === 1 ? 1.4 : 1;
      ctx.setLineDash(mult === 1 ? [5, 4] : []);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // 가장 가까운 랜드마크 찾기
    let nearest = NANO_OBJECTS[0];
    let minLogDist = Infinity;
    NANO_OBJECTS.forEach((obj) => {
      const d = Math.abs(Math.log10(obj.nm) - Math.log10(viewNm));
      if (d < minLogDist) {
        minLogDist = d;
        nearest = obj;
      }
    });

    milestonesEl.querySelectorAll('[data-nz-idx]').forEach((btn, idx) => {
      btn.classList.toggle('active', NANO_OBJECTS[idx] === nearest);
    });

    // 화면 시야 범위 내의 모든 물체 렌더링
    NANO_OBJECTS.forEach((obj) => {
      const ratio = obj.nm / viewNm;
      // 급격한 크기 차이를 부드럽게 수용하기 위한 감쇠 지수 스케일
      const r = refRadius * Math.pow(ratio, 0.55);
      if (r < 3 || r > 880) return;

      const isFocus = obj === nearest;
      const alpha = r > 220 ? Math.max(0.12, 1 - (r - 220) / 500) : (r < 12 ? r / 12 : 0.92);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = obj.color;
      ctx.lineWidth = isFocus ? 3 : 1.8;
      ctx.fillStyle = obj.color + (isFocus ? '24' : '12');

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (r >= 16 && r <= 340) {
        const labelY = cy - r - 7;
        const clampedY = Math.max(18, Math.min(H - 12, labelY));
        drawText(ctx, `${obj.label} (${obj.nm >= 1000 ? (obj.nm / 1000) + 'μm' : obj.nm + 'nm'})`, cx, clampedY, isFocus ? p.ink : p.muted, isFocus ? '12.5px' : '11px');
      }
      ctx.restore();
    });

    readoutEl.textContent = `시야 기준: ${formatNmScale(viewNm)}`;
    const mag = 10000000 / viewNm;
    ratioEl.textContent = mag >= 1000 ? `${Math.round(mag).toLocaleString()}배 확대` : `${mag.toFixed(1)}배 확대`;

    const hairCount = (80000 / viewNm);
    const atomCount = (viewNm / 0.235);
    const hairStr = hairCount >= 1
      ? `머리카락 두께(80μm)의 <strong>1 / ${Math.round(hairCount).toLocaleString()}</strong> 크기`
      : `머리카락 두께의 <strong>${(1 / hairCount).toFixed(1)}배</strong> 폭`;

    detailBoxEl.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
        <strong>가장 가까운 스케일: ${nearest.label} (${formatNmScale(nearest.nm)})</strong>
        <span class="mono-val" style="font-size:0.8rem;">실리콘 원자 약 ${atomCount >= 10 ? Math.round(atomCount).toLocaleString() : atomCount.toFixed(1)}개 나란히 선 길이</span>
      </div>
      <div style="font-size:0.83rem;color:var(--text-sub);">${hairStr} — ${nearest.desc}</div>
    `;
  }

  sliderEl.addEventListener('input', renderZoom);
  redrawHooks.push(renderZoom);
  renderZoom();
}

// ============================================================================
// PART 2: TechPowerUp 스타일 상용 칩 1:1 다이 면적(mm²) 비교 & DPW 수율 계산
// ============================================================================
const CHIP_DB = [
  {
    id: 'm4',
    name: 'Apple M4',
    category: '노트북·태블릿 SoC',
    foundry: 'TSMC N3E (3nm)',
    wMm: 12.9,
    hMm: 12.86,
    area: 165.9,
    transistorsB: 28.0,
    color: '#2563eb',
    pkg: '모놀리식 단일 다이 + 통합 메모리 패키지',
    note: '2세대 3나노 공정 기반으로 1mm²당 약 1억 6,880만 개의 트랜지스터를 집적한 고효율 단일 다이'
  },
  {
    id: 'sd8e',
    name: 'Snapdragon 8 Elite',
    category: '플래그십 모바일 AP',
    foundry: 'TSMC N3E (3nm)',
    wMm: 10.7,
    hMm: 11.62,
    area: 124.3,
    transistorsB: 19.5,
    color: '#0284c7',
    pkg: '모바일 PoP 저전력 패키징',
    note: '스마트폰 내부 공간과 배터리 발열 한계를 맞추기 위해 손톱만 한 124mm² 안에 CPU·GPU·모뎀을 통합'
  },
  {
    id: 'r9950x',
    name: 'AMD Ryzen 9 9950X',
    category: '데스크톱 16코어 CPU',
    foundry: 'TSMC N4P + N6 (칩렛)',
    wMm: 16.8,
    hMm: 15.69,
    area: 263.6,
    transistorsB: 29.4,
    color: '#059669',
    pkg: '연산 CCD(70.6mm²×2) + 입출력 IOD(122.4mm²) 3칩렛',
    note: '큰 다이를 한 번에 찍지 않고 70.6mm² 소형 연산 다이 2개로 쪼개 300mm 웨이퍼 수율을 극대화한 칩렛 교본'
  },
  {
    id: 'ad102',
    name: 'NVIDIA RTX 4090 (AD102)',
    category: '플래그십 그래픽 GPU',
    foundry: 'TSMC 4N (5nm급)',
    wMm: 24.6,
    hMm: 24.74,
    area: 608.5,
    transistorsB: 76.3,
    color: '#0d9488',
    pkg: '대형 FC-BGA 단일 모놀리식 코어',
    note: '1만 6천 개 이상의 병렬 코어를 단일 실리콘에 담아 스마트폰 AP 약 5개 면적에 달하는 거대 다이'
  },
  {
    id: 'b200',
    name: 'NVIDIA B200 (듀얼 다이)',
    category: '데이터센터 병렬 가속기',
    foundry: 'TSMC 4NP · CoWoS-L',
    wMm: 48.8,
    hMm: 32.75,
    area: 1598.0,
    transistorsB: 208.0,
    color: '#7c3aed',
    pkg: '레티클 한계급 다이 2개(799mm²×2) 초고속 브리지 결합',
    note: '노광기 1회 최대 면적(858mm²)을 넘어서기 위해 한계치까지 키운 두 다이를 10TB/s 배선으로 이어 붙인 초대형 칩'
  },
  {
    id: 'hbm3e',
    name: 'SK하이닉스 HBM3E 12단',
    category: '수직 적층 고대역폭 메모리',
    foundry: '1b DRAM · TSV + MR-MUF',
    wMm: 10.3,
    hMm: 10.7,
    area: 110.2,
    transistorsB: 98.0,
    color: '#e11d48',
    pkg: '베이스 다이 위 DRAM 12장 수직 적층 (36GB)',
    note: '바닥 면적은 110mm²로 작지만 위로 12층을 쌓고 수천 개 TSV 전극을 뚫어 1,024비트 대역폭을 구현'
  },
  {
    id: 'lunar',
    name: 'Intel Core Ultra 200V',
    category: '초저전력 노트북 SoC',
    foundry: 'TSMC N3B + N6 (Foveros)',
    wMm: 14.9,
    hMm: 9.43,
    area: 140.5,
    transistorsB: 20.5,
    color: '#4f46e5',
    pkg: 'Foveros 3D 베이스 타일 + 패키지 온 메모리(MoP)',
    note: '연산 타일과 입출력 타일을 분리 제조한 뒤 LPDDR5X 메모리까지 같은 기판 위에 올린 이종 패키징'
  },
  {
    id: 'auto28',
    name: '차량용 전장 제어 MCU',
    category: '자동차 파워트레인·샤시 제어',
    foundry: '28nm HKMG eFlash',
    wMm: 6.48,
    hMm: 6.48,
    area: 42.0,
    transistorsB: 0.85,
    color: '#d97706',
    pkg: '영하 40℃ ~ 영상 150℃ 자동차 등급(AEC-Q100) 패키지',
    note: '최신 미세공정 대신 검증된 28nm 성숙 공정과 소형 면적(42mm²)으로 웨이퍼당 1,500개 이상 안정 생산'
  }
];

// 300mm 웨이퍼 기준 면적당 추정 총 다이 수(DPW) 및 결함밀도 D0=0.08/cm² 포아송 수율 근사
function calc300mmStats(areaMm2) {
  const r = 147; // 가장자리 3mm 제외 유효 반경
  const dpw = Math.max(1, Math.floor((Math.PI * r * r) / areaMm2 - (Math.PI * 2 * r) / Math.sqrt(2 * areaMm2)));
  const areaCm2 = areaMm2 / 100;
  const yieldPct = Math.exp(-areaCm2 * 0.075) * 100;
  const goodDies = Math.max(1, Math.round(dpw * (yieldPct / 100)));
  return { dpw, yieldPct, goodDies };
}

function initDieComparator() {
  const W = 1040, H = 300;
  const canvas = document.getElementById('die-compare-canvas');
  const ctx = setupHiDPICanvas(canvas, W, H);

  const summaryEl = document.getElementById('die-summary-note');
  const cardsGridEl = document.getElementById('die-cards-grid');
  const reticleBtn = document.getElementById('die-toggle-reticle');
  const nailBtn = document.getElementById('die-toggle-nail');

  let selectedIds = ['m4', 'ad102', 'hbm3e'];
  let showReticle = true;
  let showNail = true;

  function renderCards() {
    cardsGridEl.innerHTML = CHIP_DB.map((c) => {
      const isSel = selectedIds.includes(c.id);
      const density = ((c.transistorsB * 1000) / c.area).toFixed(1);
      const st = calc300mmStats(c.area);
      return `
        <div class="die-spec-card ${isSel ? 'selected' : ''}" data-chip-id="${c.id}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
            <strong style="font-size:0.94rem;">${c.name}</strong>
            <span class="pill ${isSel ? 'pill-primary' : ''}">${c.area} mm²</span>
          </div>
          <div style="font-size:0.77rem;color:var(--primary);font-weight:700;margin-bottom:6px;">${c.foundry} · ${c.category}</div>
          <div style="font-size:0.79rem;color:var(--text-sub);display:flex;flex-direction:column;gap:2px;margin-bottom:6px;">
            <span>실제 치수: <strong>${c.wMm} × ${c.hMm} mm</strong></span>
            <span>트랜지스터: <strong>${c.transistorsB}B (${density} MTr/mm²)</strong></span>
            <span>300mm 웨이퍼 산출: <strong>약 ${st.dpw}개 (예상 수율 ${st.yieldPct.toFixed(0)}%)</strong></span>
          </div>
          <p style="font-size:0.76rem;color:var(--text-muted);margin:0;line-height:1.45;">${c.note}</p>
        </div>
      `;
    }).join('');

    cardsGridEl.querySelectorAll('[data-chip-id]').forEach((card) => {
      card.addEventListener('click', () => {
        const cid = card.dataset.chipId;
        if (selectedIds.includes(cid)) {
          if (selectedIds.length > 1) {
            selectedIds = selectedIds.filter((x) => x !== cid);
          }
        } else {
          if (selectedIds.length >= 3) selectedIds = [...selectedIds.slice(1), cid];
          else selectedIds.push(cid);
        }
        renderCards();
        drawDies();
      });
    });
  }

  function drawDies() {
    const p = getCanvasPalette();
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);

    // 1mm = scalePx 픽셀 (B200 선택 시에도 여유 있게 들어오도록 자동 배율 조정)
    const picked = selectedIds.map((id) => CHIP_DB.find((c) => c.id === id)).filter(Boolean);
    const maxH = Math.max(...picked.map((c) => c.hMm), showReticle ? 33 : 20);
    const scale = Math.min(6.4, (H - 82) / maxH);

    // 배경 5mm 모눈자
    const step5mm = 5 * scale;
    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += step5mm) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += step5mm) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    drawText(ctx, '모눈 1칸 = 실제 5mm × 5mm (25 mm²)', W - 135, 20, p.muted, '11px');

    const slotW = W / (picked.length + (showReticle || showNail ? 1 : 0));
    let idxOffset = 0;

    // 기준 프레임 (EUV 레티클 노광 한계 26×33mm = 858mm² & 검지 손톱 11×12mm)
    if (showReticle || showNail) {
      const cx = slotW * 0.5;
      const baseBottom = H - 44;

      if (showReticle) {
        const rw = 26 * scale, rh = 33 * scale;
        ctx.strokeStyle = p.danger;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(cx - rw / 2, baseBottom - rh, rw, rh);
        ctx.setLineDash([]);
        drawText(ctx, 'EUV 1회 노광 한계 (858mm²)', cx, baseBottom - rh - 8, p.danger, '11px');
      }

      if (showNail) {
        const nw = 11 * scale, nh = 12 * scale;
        ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.strokeStyle = p.muted;
        ctx.lineWidth = 1.5;
        ctx.fillRect(cx - nw / 2, baseBottom - nh, nw, nh);
        ctx.strokeRect(cx - nw / 2, baseBottom - nh, nw, nh);
        drawText(ctx, '손톱 (132mm²)', cx, baseBottom + 18, p.muted, '11px');
      }
      idxOffset = 1;
    }

    picked.forEach((chip, i) => {
      const cx = slotW * (i + idxOffset + 0.5);
      const baseBottom = H - 44;
      const dw = chip.wMm * scale;
      const dh = chip.hMm * scale;
      const x = cx - dw / 2;
      const y = baseBottom - dh;

      // 실리콘 다이 본체
      ctx.fillStyle = chip.color + '26';
      ctx.strokeStyle = chip.color;
      ctx.lineWidth = 2.4;
      ctx.fillRect(x, y, dw, dh);
      ctx.strokeRect(x, y, dw, dh);

      // 내부 코어·캐시 마이크로 블록 패턴 묘사
      ctx.strokeStyle = chip.color + '55';
      ctx.lineWidth = 1;
      const cols = chip.id === 'b200' ? 2 : 4;
      const rows = 4;
      for (let c = 1; c < cols; c++) {
        ctx.beginPath(); ctx.moveTo(x + (dw / cols) * c, y + 3); ctx.lineTo(x + (dw / cols) * c, y + dh - 3); ctx.stroke();
      }
      for (let r = 1; r < rows; r++) {
        ctx.beginPath(); ctx.moveTo(x + 3, y + (dh / rows) * r); ctx.lineTo(x + dw - 3, y + (dh / rows) * r); ctx.stroke();
      }

      drawText(ctx, chip.name, cx, baseBottom + 17, p.ink, '12.5px');
      drawText(ctx, `${chip.area} mm² (${chip.wMm}×${chip.hMm}mm)`, cx, baseBottom + 33, p.muted, '10.8px');
      drawText(ctx, `${chip.transistorsB}B Tr`, cx, Math.max(18, y - 7), chip.color, '11.5px');
    });

    const largest = picked.slice().sort((a, b) => b.area - a.area)[0];
    const smallest = picked.slice().sort((a, b) => a.area - b.area)[0];
    const stL = calc300mmStats(largest.area);
    const stS = calc300mmStats(smallest.area);

    summaryEl.innerHTML = `
      <strong>면적 대 수율 경제성 인사이트:</strong>
      현재 비교 중인 <strong>${largest.name} (${largest.area}mm²)</strong>는 <strong>${smallest.name} (${smallest.area}mm²)</strong>보다 면적이 <strong>${(largest.area / smallest.area).toFixed(1)}배</strong> 넓어,
      동일한 300mm 웨이퍼 1장에서 얻을 수 있는 추정 정상 칩 수가 <strong>약 ${stS.goodDies}개 → 약 ${stL.goodDies}개</strong>로 급감합니다. 대형 칩일수록 칩렛 분할과 첨단 패키징이 필수인 이유입니다.
    `;
  }

  reticleBtn.addEventListener('click', () => {
    showReticle = !showReticle;
    reticleBtn.classList.toggle('active', showReticle);
    drawDies();
  });

  nailBtn.addEventListener('click', () => {
    showNail = !showNail;
    nailBtn.classList.toggle('active', showNail);
    drawDies();
  });

  redrawHooks.push(drawDies);
  renderCards();
  drawDies();
}
