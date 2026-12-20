// ============================================================================
// SemiLab — 반도체 시장 · 기업 재무 구조 및 사이클 민감도 데이터 분석 엔진
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('mk-cycle-canvas')) {
    initMarketAnalyzer();
  }
});

const MARKET_CYCLE = [
  { year: '2020', total: 440.4, memory: 117.5, logic: 118.4, yoy: 6.8, phase: '비대면 IT · 클라우드 수요 회복기', note: '원격 근무·PC·서버 수요 확대로 메모리와 로직 반도체가 동반 반등했습니다.' },
  { year: '2021', total: 555.9, memory: 153.8, logic: 154.8, yoy: 26.2, phase: '글로벌 공급망 호황 사이클', note: '전 산업의 차량용·IT 칩 부족(쇼티지)으로 파운드리 가동률과 메모리 단가가 동반 급등했습니다.' },
  { year: '2022', total: 574.1, memory: 129.8, logic: 176.6, yoy: 3.3, phase: '하반기 고객사 재고 조정 진입', note: '상반기 정점 이후 스마트폰·PC 수요 둔화로 하반기부터 메모리 판가가 하락 전환했습니다.' },
  { year: '2023', total: 526.9, memory: 92.3, logic: 178.5, yoy: -8.2, phase: '메모리 다운사이클 저점 (감산 구간)', note: '일반 DRAM·NAND 가격 급락으로 메모리 제조사들이 대규모 감산을 단행한 저점 구간입니다.' },
  { year: '2024', total: 630.5, memory: 167.0, logic: 208.8, yoy: 19.7, phase: 'HBM · 데이터센터 서버 수요 급반등', note: '고대역폭 메모리(HBM)와 병렬 연산 가속기 수요 폭발로 메모리 매출이 전년 대비 80% 이상 반등했습니다.' },
  { year: '2025', total: 791.7, memory: 213.8, logic: 292.3, yoy: 25.6, phase: '선단 파운드리 · 적층 메모리 본격 확장', note: '3nm 파운드리 풀가동과 HBM3E 비중 확대로 메모리·파운드리 선두 기업의 이익률이 48~50%를 돌파했습니다.' },
  { year: '2026E', total: 975.0, memory: 295.0, logic: 374.0, yoy: 23.2, phase: '2nm GAA · HBM4 차세대 인프라 전환', note: '차세대 2nm GAA 공정 양산과 HBM4 · 첨단 2.5D/3D 패키징 설비 투자가 성장을 견인하는 구간입니다.' }
];

const COMPANIES = [
  { id: 'NVDA', ticker: 'NVDA', mcap: 3420, dayChg: 2.50, name: 'NVIDIA', country: 'US', sector: '팹리스 · IP', color: '#2563eb', rev: 130.5, margin: 62.4, growth: 114.2, rnd: 9.9, capex: 2.5, memBeta: 0.25, capexBeta: 0.85, moat: '데이터센터 병렬 연산 GPU 아키텍처 및 고속 인터커넥트 생태계 주도' },
  { id: 'ARM', ticker: 'ARM', mcap: 155, dayChg: 1.35, name: 'ARM', country: 'UK', sector: '팹리스 · IP', color: '#4f46e5', rev: 4.0, margin: 41.5, growth: 24.0, rnd: 38.0, capex: 2.0, memBeta: 0.10, capexBeta: 0.30, moat: '모바일·서버 프로세서 명령어 설계 자산(IP) 라이선스 및 출하당 로열티 모델' },
  { id: 'TSMC', ticker: 'TSM', mcap: 960, dayChg: -0.56, name: 'TSMC', country: 'TW', sector: '파운드리', color: '#059669', rev: 117.2, margin: 50.8, growth: 33.9, rnd: 6.5, capex: 31.0, memBeta: 0.20, capexBeta: 0.75, moat: '3nm·2nm 선단 공정 독보적 양산 수율 및 CoWoS 첨단 패키징 생산능력' },
  { id: 'SKH', ticker: '000660.KS', mcap: 185, dayChg: 0.08, name: 'SK하이닉스', country: 'KR', sector: '메모리 · IDM', color: '#e11d48', rev: 68.4, margin: 48.6, growth: 46.8, rnd: 6.9, capex: 24.5, memBeta: 1.15, capexBeta: 0.45, moat: 'MR-MUF 열방출 적층 공정 기반 HBM3E·HBM4 및 고성능 서버 DRAM 주도권' },
  { id: 'SEC_DS', ticker: '005930.KS', mcap: 310, dayChg: -0.50, name: '삼성전자 DS', country: 'KR', sector: '메모리 · IDM', color: '#0284c7', rev: 78.2, margin: 18.8, growth: 38.5, rnd: 11.4, capex: 35.8, memBeta: 1.05, capexBeta: 0.55, moat: '글로벌 최대 메모리 생산 캐파와 시스템LSI 설계·GAA 파운드리 일괄 보유' },
  { id: 'MU', ticker: 'MU', mcap: 118, dayChg: -6.22, name: 'Micron', country: 'US', sector: '메모리 · IDM', color: '#0d9488', rev: 31.3, margin: 26.5, growth: 48.0, rnd: 11.8, capex: 29.0, memBeta: 1.10, capexBeta: 0.40, moat: '미국 유일의 첨단 DRAM · HBM3E 및 데이터센터용 엔터프라이즈 SSD 공급' },
  { id: 'ASML', ticker: 'ASML', mcap: 350, dayChg: 2.74, name: 'ASML', country: 'NL', sector: '전공정 장비', color: '#7c3aed', rev: 35.5, margin: 34.9, growth: 15.5, rnd: 14.4, capex: 5.2, memBeta: 0.30, capexBeta: 0.90, moat: '7nm 이하 미세공정 필수 설비인 13.5nm EUV 및 High-NA 노광기 100% 독점' },
  { id: 'AMAT', ticker: 'AMAT', mcap: 148, dayChg: 0.92, name: 'Applied Materials', country: 'US', sector: '전공정 장비', color: '#9333ea', rev: 27.8, margin: 29.2, growth: 6.4, rnd: 11.9, capex: 4.5, memBeta: 0.35, capexBeta: 0.85, moat: '박막 증착(CVD/PVD), 이온주입, CMP 연마 등 전공정 최대 장비 라인업' },
  { id: 'JUSUNG', ticker: 'JUSUNG', mcap: 14, dayChg: 1.40, name: '주성엔지니어링', country: 'KR', sector: '전공정 장비', color: '#8b5cf6', rev: 0.30, margin: 23.8, growth: 32.1, rnd: 18.5, capex: 6.0, memBeta: 0.55, capexBeta: 0.95, moat: '원자층 증착(ALD) 설비 국산화 및 차세대 유리기판·비메모리 증착 확장' },
  { id: 'HANMI', ticker: '042700.KQ', mcap: 28, dayChg: -3.20, name: '한미반도체', country: 'KR', sector: '후공정 장비 · 부품', color: '#d97706', rev: 0.56, margin: 45.8, growth: 152.0, rnd: 5.8, capex: 7.5, memBeta: 0.75, capexBeta: 0.95, moat: 'HBM 수직 적층 다이를 정밀 열압착하는 듀얼 TC 본더 장비 글로벌 선두' },
  { id: 'LEENO', ticker: '058470.KQ', mcap: 19, dayChg: -1.08, name: '리노공업', country: 'KR', sector: '후공정 장비 · 부품', color: '#ea580c', rev: 0.23, margin: 44.2, growth: 14.5, rnd: 4.2, capex: 8.0, memBeta: 0.25, capexBeta: 0.45, moat: '칩 R&D 및 양산 검사용 초정밀 프로브 핀·테스트 소켓 고마진 소모성 부품' },
  { id: 'DONGJIN', ticker: 'DONGJIN', mcap: 13, dayChg: 0.45, name: '동진쎄미켐', country: 'KR', sector: '핵심 소재', color: '#64748b', rev: 1.02, margin: 14.8, growth: 7.8, rnd: 5.4, capex: 9.5, memBeta: 0.45, capexBeta: 0.40, moat: 'ArF·EUV 노광 공정용 감광액(포토레지스트) 및 습식 전자재료 국산화' }
];

function initMarketAnalyzer() {
  // --------------------------------------------------------------------------
  // 0. Finviz · 토스증권 스타일 섹터 시가총액 컬러 히트맵 (Treemap)
  // --------------------------------------------------------------------------
  const TW = 1040, TH = 305;
  const treemapCanvas = document.getElementById('mk-treemap-canvas');
  const tCtx = treemapCanvas ? setupHiDPICanvas(treemapCanvas, TW, TH) : null;
  const treemapDetailEl = document.getElementById('mk-treemap-detail');
  let mapMode = 'daily';
  let selectedTileId = 'NVDA';
  const tileHits = [];

  function syncLiveQuotesIntoCompanies(liveData) {
    if (!liveData || !Array.isArray(liveData.quotes)) return;
    liveData.quotes.forEach((q) => {
      const target = COMPANIES.find((c) => c.ticker === q.symbol);
      if (target && Number.isFinite(Number(q.change_pct))) {
        target.dayChg = Number(q.change_pct);
        target.livePrice = q.currency === 'KRW'
          ? `${Number(q.price).toLocaleString()}원`
          : `$${Number(q.price).toFixed(2)}`;
      }
    });
  }

  if (window.SEMILAB_LIVE_DATA) {
    syncLiveQuotesIntoCompanies(window.SEMILAB_LIVE_DATA);
  }
  window.addEventListener('semilab:live-ready', (ev) => {
    syncLiveQuotesIntoCompanies(ev.detail);
    drawTreemap();
  });

  function getTileColor(c) {
    if (mapMode === 'daily') {
      const v = c.dayChg;
      if (v >= 2.0) return '#059669';
      if (v >= 0.3) return '#0d9488';
      if (v > -0.3) return '#475569';
      if (v > -2.5) return '#e11d48';
      return '#be123c';
    }
    if (mapMode === 'margin') {
      if (c.margin >= 48) return '#1d4ed8';
      if (c.margin >= 34) return '#2563eb';
      if (c.margin >= 23) return '#0284c7';
      return '#475569';
    }
    if (c.growth >= 50) return '#059669';
    if (c.growth >= 30) return '#0d9488';
    if (c.growth >= 15) return '#2563eb';
    return '#64748b';
  }

  function getTileValueStr(c) {
    if (mapMode === 'daily') return `${c.dayChg >= 0 ? '+' : ''}${c.dayChg.toFixed(2)}%`;
    if (mapMode === 'margin') return `OPM ${c.margin.toFixed(1)}%`;
    return `YoY +${c.growth.toFixed(1)}%`;
  }

  function updateTreemapDetail() {
    if (!treemapDetailEl) return;
    const c = COMPANIES.find((x) => x.id === selectedTileId) || COMPANIES[0];
    const chgColor = c.dayChg >= 0 ? 'var(--success)' : 'var(--danger)';
    const priceTxt = c.livePrice ? ` · 현재가 ${c.livePrice}` : '';
    treemapDetailEl.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <strong>[${c.sector}] ${c.name} (${c.country})</strong>${priceTxt} ·
          일간 등락 <strong style="color:${chgColor};">${c.dayChg >= 0 ? '+' : ''}${c.dayChg.toFixed(2)}%</strong> ·
          영업이익률 <strong>${c.margin.toFixed(1)}%</strong> · 설비투자 비중 <strong>${c.capex.toFixed(1)}%</strong>
        </div>
        <span class="pill pill-primary">연간 매출 $${c.rev}B</span>
      </div>
      <div style="margin-top:4px;font-size:0.81rem;color:var(--text-sub);">핵심 경쟁력: ${c.moat}</div>
    `;
  }

  function drawTreemap() {
    if (!tCtx) return;
    const p = getCanvasPalette();
    tCtx.fillStyle = p.bg;
    tCtx.fillRect(0, 0, TW, TH);
    tileHits.length = 0;

    const groups = [
      { title: 'FABLESS · IP (설계)', items: COMPANIES.filter((c) => c.sector === '팹리스 · IP') },
      { title: 'FOUNDRY (파운드리)', items: COMPANIES.filter((c) => c.sector === '파운드리') },
      { title: 'MEMORY · IDM (메모리)', items: COMPANIES.filter((c) => c.sector === '메모리 · IDM') },
      { title: 'EQUIPMENT · MATERIALS (소부장)', items: COMPANIES.filter((c) => c.sector.includes('장비') || c.sector.includes('소재')) }
    ];

    // 시총 편차(3,400B vs 13B)를 완화한 제곱근 가중치로 소부장 타일 가독성까지 확보
    const weightOf = (c) => Math.pow(c.mcap, 0.44);
    const groupWeights = groups.map((g) => g.items.reduce((acc, it) => acc + weightOf(it), 0));
    const totalW = groupWeights.reduce((a, b) => a + b, 0);

    let curX = 6;
    const usableW = TW - 12;
    groups.forEach((g, gi) => {
      const colW = (groupWeights[gi] / totalW) * usableW;
      // 섹터 상단 헤더
      tCtx.fillStyle = p.surface;
      tCtx.fillRect(curX + 2, 6, colW - 4, 22);
      drawText(tCtx, g.title, curX + 8, 21, p.muted, '10.5px', 'left');

      const items = g.items.slice().sort((a, b) => b.mcap - a.mcap);
      const sumSub = groupWeights[gi];
      let curY = 30;
      const availH = TH - 36;

      // 소부장(6개)처럼 항목이 많으면 2열 분할로 정방형 타일 유지
      if (items.length >= 4) {
        const half = Math.ceil(items.length / 2);
        const leftItems = items.slice(0, half);
        const rightItems = items.slice(half);
        const leftW = leftItems.reduce((a, b) => a + weightOf(b), 0);
        const rightW = rightItems.reduce((a, b) => a + weightOf(b), 0);
        const subColW1 = (leftW / (leftW + rightW)) * colW;
        const subColW2 = colW - subColW1;

        [[leftItems, curX, subColW1, leftW], [rightItems, curX + subColW1, subColW2, rightW]].forEach(([arr, sx, sw, sSum]) => {
          let sy = curY;
          arr.forEach((item) => {
            const sh = (weightOf(item) / sSum) * availH;
            renderSingleTile(item, sx + 2, sy + 2, sw - 4, sh - 4);
            sy += sh;
          });
        });
      } else {
        items.forEach((item) => {
          const sh = (weightOf(item) / sumSub) * availH;
          renderSingleTile(item, curX + 2, curY + 2, colW - 4, sh - 4);
          curY += sh;
        });
      }

      curX += colW;
    });

    updateTreemapDetail();
  }

  function renderSingleTile(item, x, y, w, h) {
    const isSel = item.id === selectedTileId;
    tCtx.fillStyle = getTileColor(item);
    tCtx.beginPath();
    if (tCtx.roundRect) tCtx.roundRect(x, y, Math.max(8, w), Math.max(8, h), 6);
    else tCtx.rect(x, y, Math.max(8, w), Math.max(8, h));
    tCtx.fill();

    if (isSel) {
      tCtx.strokeStyle = '#ffffff';
      tCtx.lineWidth = 2.5;
      tCtx.stroke();
    }

    const cx = x + w / 2;
    const cy = y + h / 2;
    if (w > 64 && h > 36) {
      drawText(tCtx, item.name, cx, cy - (h > 58 ? 8 : 3), '#ffffff', w > 120 ? '13px' : '11px');
      drawText(tCtx, getTileValueStr(item), cx, cy + (h > 58 ? 10 : 12), 'rgba(255,255,255,0.92)', '11px');
      if (h > 78 && w > 110) {
        drawText(tCtx, `매출 $${item.rev}B`, cx, cy + 26, 'rgba(255,255,255,0.75)', '10px');
      }
    }
    tileHits.push({ x, y, w, h, id: item.id });
  }

  if (treemapCanvas) {
    treemapCanvas.style.cursor = 'pointer';
    treemapCanvas.addEventListener('click', (e) => {
      const rect = treemapCanvas.getBoundingClientRect();
      const lx = ((e.clientX - rect.left) / rect.width) * TW;
      const ly = ((e.clientY - rect.top) / rect.height) * TH;
      const hit = tileHits.find((t) => lx >= t.x && lx <= t.x + t.w && ly >= t.y && ly <= t.y + t.h);
      if (hit) {
        selectedTileId = hit.id;
        if (hit.id !== compB) {
          compA = hit.id;
          compASel.value = compA;
          renderComparison();
          drawScatter();
        }
        drawTreemap();
      }
    });
  }

  document.querySelectorAll('#mk-map-modes .chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#mk-map-modes .chip-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      mapMode = btn.dataset.mapmode;
      drawTreemap();
    });
  });

  // --------------------------------------------------------------------------
  // 1. 글로벌 반도체 사이클 차트 (2020 ~ 2026E)
  // --------------------------------------------------------------------------
  const CW = 1040, CH = 260;
  const cycleCanvas = document.getElementById('mk-cycle-canvas');
  const cCtx = setupHiDPICanvas(cycleCanvas, CW, CH);
  const cycleDetailEl = document.getElementById('mk-cycle-detail');

  let cycleView = 'size';
  let selectedYearIdx = 5; // 기본 2025년 선택
  const barHitBoxes = [];

  function drawCycleChart() {
    const p = getCanvasPalette();
    cCtx.fillStyle = p.bg;
    cCtx.fillRect(0, 0, CW, CH);

    const padL = 64, padR = 32, padT = 28, padB = 42;
    const pw = CW - padL - padR;
    const ph = CH - padT - padB;
    barHitBoxes.length = 0;

    if (cycleView === 'size') {
      const maxVal = 1050;
      for (let g = 0; g <= 4; g++) {
        const val = (maxVal / 4) * (4 - g);
        const gy = padT + (g / 4) * ph;
        cCtx.strokeStyle = p.grid;
        cCtx.lineWidth = 1;
        cCtx.beginPath(); cCtx.moveTo(padL, gy); cCtx.lineTo(padL + pw, gy); cCtx.stroke();
        drawText(cCtx, `$${Math.round(val)}B`, padL - 28, gy + 4, p.muted, '11px');
      }

      const slotW = pw / MARKET_CYCLE.length;
      MARKET_CYCLE.forEach((item, idx) => {
        const cx = padL + slotW * (idx + 0.5);
        const isSel = idx === selectedYearIdx;

        // 전체 시장 막대 + 메모리/로직 서브 막대
        const bw = 24;
        const hTotal = (item.total / maxVal) * ph;
        const hMem = (item.memory / maxVal) * ph;
        const hLog = (item.logic / maxVal) * ph;

        if (isSel) {
          cCtx.fillStyle = 'rgba(37, 99, 235, 0.08)';
          cCtx.fillRect(cx - slotW * 0.44, padT, slotW * 0.88, ph);
        }

        // 전체 규모
        cCtx.fillStyle = isSel ? p.primary : '#94a3b8';
        cCtx.fillRect(cx - bw - 14, padT + ph - hTotal, bw, hTotal);
        // 로직
        cCtx.fillStyle = '#10b981';
        cCtx.fillRect(cx - 10, padT + ph - hLog, bw, hLog);
        // 메모리
        cCtx.fillStyle = '#f59e0b';
        cCtx.fillRect(cx + 18, padT + ph - hMem, bw, hMem);

        drawText(cCtx, `$${Math.round(item.total)}B`, cx - bw / 2 - 14, padT + ph - hTotal - 7, p.ink, '11px');
        drawText(cCtx, item.year, cx, CH - 16, isSel ? p.primary : p.ink, isSel ? '12.5px' : '12px');

        barHitBoxes.push({ x1: cx - slotW * 0.45, x2: cx + slotW * 0.45, idx });
      });

      // 범례
      drawText(cCtx, '■ 전체 시장', CW - 250, 18, p.primary, '11px');
      drawText(cCtx, '■ 비메모리(로직)', CW - 160, 18, '#10b981', '11px');
      drawText(cCtx, '■ 메모리', CW - 70, 18, '#f59e0b', '11px');
    } else {
      // 연간 성장률 YoY (%) 뷰 (-15% ~ +35%)
      const minG = -15, maxG = 35, span = maxG - minG;
      const zeroY = padT + (maxG / span) * ph;

      for (const tickVal of [30, 15, 0, -15]) {
        const gy = padT + ((maxG - tickVal) / span) * ph;
        cCtx.strokeStyle = tickVal === 0 ? p.border : p.grid;
        cCtx.lineWidth = tickVal === 0 ? 1.5 : 1;
        cCtx.beginPath(); cCtx.moveTo(padL, gy); cCtx.lineTo(padL + pw, gy); cCtx.stroke();
        drawText(cCtx, `${tickVal > 0 ? '+' : ''}${tickVal}%`, padL - 26, gy + 4, p.muted, '11px');
      }

      const slotW = pw / MARKET_CYCLE.length;
      MARKET_CYCLE.forEach((item, idx) => {
        const cx = padL + slotW * (idx + 0.5);
        const barH = (Math.abs(item.yoy) / span) * ph;
        const bw = 42;
        const by = item.yoy >= 0 ? zeroY - barH : zeroY;

        cCtx.fillStyle = item.yoy >= 0 ? p.primary : p.danger;
        cCtx.globalAlpha = idx === selectedYearIdx ? 1.0 : 0.72;
        cCtx.fillRect(cx - bw / 2, by, bw, barH);
        cCtx.globalAlpha = 1.0;

        const labelY = item.yoy >= 0 ? by - 7 : by + barH + 14;
        drawText(cCtx, `${item.yoy >= 0 ? '+' : ''}${item.yoy}%`, cx, labelY, item.yoy >= 0 ? p.primary : p.danger, '11.5px');
        drawText(cCtx, item.year, cx, CH - 16, idx === selectedYearIdx ? p.primary : p.ink, '12px');

        barHitBoxes.push({ x1: cx - slotW * 0.45, x2: cx + slotW * 0.45, idx });
      });
    }

    const sel = MARKET_CYCLE[selectedYearIdx];
    const memShare = ((sel.memory / sel.total) * 100).toFixed(1);
    const logShare = ((sel.logic / sel.total) * 100).toFixed(1);
    cycleDetailEl.innerHTML = `
      <strong>[${sel.year}년 · ${sel.phase}]</strong> 전체 시장 <strong>$${sel.total}B</strong> (성장률 ${sel.yoy >= 0 ? '+' : ''}${sel.yoy}%)
      · 메모리 $${sel.memory}B (${memShare}%) · 로직 $${sel.logic}B (${logShare}%)<br>
      <span>${sel.note}</span>
    `;
  }

  cycleCanvas.addEventListener('click', (e) => {
    const rect = cycleCanvas.getBoundingClientRect();
    const lx = ((e.clientX - rect.left) / rect.width) * CW;
    const hit = barHitBoxes.find((b) => lx >= b.x1 && lx <= b.x2);
    if (hit) {
      selectedYearIdx = hit.idx;
      drawCycleChart();
    }
  });

  document.querySelectorAll('[data-cycleview]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-cycleview]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      cycleView = btn.dataset.cycleview;
      drawCycleChart();
    });
  });

  // --------------------------------------------------------------------------
  // 2. 비즈니스 모델 포지셔닝 버블 차트 & 1:1 기업 비교기
  // --------------------------------------------------------------------------
  const SW = 500, SH = 320;
  const scatterCanvas = document.getElementById('mk-scatter-canvas');
  const sCtx = setupHiDPICanvas(scatterCanvas, SW, SH);
  const compASel = document.getElementById('mk-comp-a');
  const compBSel = document.getElementById('mk-comp-b');
  const compBarsEl = document.getElementById('mk-compare-bars');
  const compMoatsEl = document.getElementById('mk-compare-moats');

  let compA = 'SKH';
  let compB = 'TSMC';
  let nextSlot = 'A';
  const bubbleHits = [];

  COMPANIES.forEach((c) => {
    compASel.add(new Option(`${c.name} (${c.country})`, c.id, false, c.id === compA));
    compBSel.add(new Option(`${c.name} (${c.country})`, c.id, false, c.id === compB));
  });

  function drawScatter() {
    const p = getCanvasPalette();
    sCtx.fillStyle = p.bg;
    sCtx.fillRect(0, 0, SW, SH);

    const padL = 48, padR = 26, padT = 22, padB = 38;
    const pw = SW - padL - padR;
    const ph = SH - padT - padB;
    const maxX = 40; // CapEx 0 ~ 40%
    const maxY = 70; // 영업이익률 0 ~ 70%
    bubbleHits.length = 0;

    for (let yv = 0; yv <= 60; yv += 20) {
      const gy = padT + ph - (yv / maxY) * ph;
      sCtx.strokeStyle = p.grid;
      sCtx.beginPath(); sCtx.moveTo(padL, gy); sCtx.lineTo(padL + pw, gy); sCtx.stroke();
      drawText(sCtx, `${yv}%`, padL - 20, gy + 4, p.muted, '10.5px');
    }
    for (let xv = 0; xv <= 40; xv += 10) {
      const gx = padL + (xv / maxX) * pw;
      sCtx.strokeStyle = p.grid;
      sCtx.beginPath(); sCtx.moveTo(gx, padT); sCtx.lineTo(gx, padT + ph); sCtx.stroke();
      drawText(sCtx, `${xv}%`, gx, SH - 14, p.muted, '10.5px');
    }

    drawText(sCtx, '설비투자(CapEx) 비중 (%) →', padL + pw / 2, SH - 2, p.muted, '10.5px');

    COMPANIES.forEach((c) => {
      const cx = padL + (c.capex / maxX) * pw;
      const cy = padT + ph - (c.margin / maxY) * ph;
      const r = Math.max(6.5, Math.min(18, 6 + Math.log10(c.rev + 1) * 5.2));
      const isSelected = c.id === compA || c.id === compB;

      sCtx.beginPath();
      sCtx.arc(cx, cy, r, 0, Math.PI * 2);
      sCtx.fillStyle = c.color;
      sCtx.globalAlpha = isSelected ? 0.92 : 0.52;
      sCtx.fill();
      sCtx.globalAlpha = 1.0;

      if (isSelected) {
        sCtx.strokeStyle = p.ink;
        sCtx.lineWidth = 2;
        sCtx.stroke();
      }

      drawText(sCtx, c.name, cx, cy - r - 4, isSelected ? p.ink : p.muted, isSelected ? '11px' : '10px');
      bubbleHits.push({ cx, cy, r: r + 4, id: c.id });
    });
  }

  scatterCanvas.addEventListener('click', (e) => {
    const rect = scatterCanvas.getBoundingClientRect();
    const lx = ((e.clientX - rect.left) / rect.width) * SW;
    const ly = ((e.clientY - rect.top) / rect.height) * SH;
    const hit = bubbleHits.find((b) => Math.hypot(lx - b.cx, ly - b.cy) <= b.r);
    if (hit) {
      if (nextSlot === 'A' && hit.id !== compB) {
        compA = hit.id;
        compASel.value = compA;
        nextSlot = 'B';
      } else if (hit.id !== compA) {
        compB = hit.id;
        compBSel.value = compB;
        nextSlot = 'A';
      }
      renderComparison();
      drawScatter();
    }
  });

  function renderComparison() {
    const a = COMPANIES.find((c) => c.id === compA) || COMPANIES[0];
    const b = COMPANIES.find((c) => c.id === compB) || COMPANIES[2];

    const metrics = [
      { label: '영업이익률', va: a.margin, vb: b.margin, max: 65, fmt: (v) => `${v.toFixed(1)}%` },
      { label: '연간 성장률', va: a.growth, vb: b.growth, max: 155, fmt: (v) => `+${v.toFixed(1)}%` },
      { label: 'R&D 투자 비중', va: a.rnd, vb: b.rnd, max: 40, fmt: (v) => `${v.toFixed(1)}%` },
      { label: '설비투자(CapEx)', va: a.capex, vb: b.capex, max: 40, fmt: (v) => `${v.toFixed(1)}%` },
      { label: '매출 규모', va: a.rev, vb: b.rev, max: 135, fmt: (v) => `$${v}B` }
    ];

    compBarsEl.innerHTML = metrics.map((m) => {
      const wa = Math.min(100, Math.round((m.va / m.max) * 100));
      const wb = Math.min(100, Math.round((m.vb / m.max) * 100));
      return `
        <div class="compare-row">
          <div style="display:flex;align-items:center;gap:6px;justify-content:flex-end;">
            <span class="mono-val" style="font-size:0.78rem;">${m.fmt(m.va)}</span>
            <div class="f-track" style="width:95px;height:8px;display:flex;justify-content:flex-end;">
              <div style="width:${wa}%;height:100%;background:${a.color};"></div>
            </div>
          </div>
          <div class="compare-label">${m.label}</div>
          <div style="display:flex;align-items:center;gap:6px;">
            <div class="f-track" style="width:95px;height:8px;">
              <div style="width:${wb}%;height:100%;background:${b.color};"></div>
            </div>
            <span class="mono-val" style="font-size:0.78rem;">${m.fmt(m.vb)}</span>
          </div>
        </div>
      `;
    }).join('');

    compMoatsEl.innerHTML = `
      <div style="margin-bottom:8px;">
        <strong style="color:${a.color};">[${a.name} · ${a.sector}]</strong> ${a.moat}
      </div>
      <div>
        <strong style="color:${b.color};">[${b.name} · ${b.sector}]</strong> ${b.moat}
      </div>
    `;
  }

  compASel.addEventListener('change', () => {
    if (compASel.value === compB) {
      compB = compA;
      compBSel.value = compB;
    }
    compA = compASel.value;
    renderComparison();
    drawScatter();
  });
  compBSel.addEventListener('change', () => {
    if (compBSel.value === compA) {
      compA = compB;
      compASel.value = compA;
    }
    compB = compBSel.value;
    renderComparison();
    drawScatter();
  });

  // --------------------------------------------------------------------------
  // 3. 업황 사이클 시나리오 민감도 시뮬레이터
  // --------------------------------------------------------------------------
  const memSlider = document.getElementById('mk-mem-slider');
  const capexSlider = document.getElementById('mk-capex-slider');
  const memValEl = document.getElementById('mk-mem-val');
  const capexValEl = document.getElementById('mk-capex-val');
  const scenRankEl = document.getElementById('mk-scen-ranking');
  const scenInsightEl = document.getElementById('mk-scen-insight');

  function renderScenario() {
    const memChg = Number(memSlider.value);
    const capChg = Number(capexSlider.value);
    memValEl.textContent = `${memChg > 0 ? '+' : ''}${memChg}%`;
    capexValEl.textContent = `${capChg > 0 ? '+' : ''}${capChg}%`;

    const simList = COMPANIES.map((c) => {
      const delta = (memChg * 0.32 * c.memBeta) + (capChg * 0.26 * c.capexBeta);
      const simM = Math.max(-12.0, Math.min(72.0, c.margin + delta));
      return { ...c, simM, delta: simM - c.margin };
    }).sort((a, b) => b.simM - a.simM);

    scenRankEl.innerHTML = simList.slice(0, 8).map((item, idx) => {
      const dStr = `${item.delta >= 0 ? '+' : ''}${item.delta.toFixed(1)}%p`;
      const dCol = item.delta > 0.2 ? 'var(--success)' : (item.delta < -0.2 ? 'var(--danger)' : 'var(--text-muted)');
      const barW = Math.max(4, Math.min(100, Math.round(((item.simM + 12) / 84) * 100)));
      return `
        <div class="sim-rank-row">
          <span style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${idx + 1}. ${item.name}</span>
          <div class="f-track" style="height:8px;">
            <div class="f-fill" style="width:${barW}%;background:${item.color};"></div>
          </div>
          <span class="mono-val" style="text-align:right;font-size:0.78rem;">
            ${item.simM.toFixed(1)}% <span style="color:${dCol};">(${dStr})</span>
          </span>
        </div>
      `;
    }).join('');

    const mostGain = [...simList].sort((a, b) => b.delta - a.delta)[0];
    const mostDrop = [...simList].sort((a, b) => a.delta - b.delta)[0];
    if (memChg === 0 && capChg === 0) {
      scenInsightEl.innerHTML = `<strong>시나리오 분석:</strong> 현재 기준 실적(변동 0%) 상태입니다. 슬라이더나 상단 시나리오 버튼을 눌러 업황 변화에 따른 이익 레버리지를 확인해 보세요.`;
    } else if (mostGain.delta >= 0 && memChg + capChg >= 0) {
      scenInsightEl.innerHTML = `<strong>상승 탄력 1위:</strong> 현재 조건에서는 <strong>${mostGain.name}</strong>(${mostGain.sector})의 예상 영업이익률이 <strong>+${mostGain.delta.toFixed(1)}%p</strong> 확대되며 가장 큰 업황 레버리지를 보입니다.`;
    } else {
      scenInsightEl.innerHTML = `<strong>다운사이클 민감도:</strong> 업황 수축 시 고정비 비중이 높은 <strong>${mostDrop.name}</strong>(${mostDrop.delta.toFixed(1)}%p)의 변동 폭이 크며, 설비 부담이 낮은 IP·소모성 소부장 기업이 상대적으로 높은 이익률 방어력을 보입니다.`;
    }
  }

  memSlider.addEventListener('input', renderScenario);
  capexSlider.addEventListener('input', renderScenario);
  document.querySelectorAll('[data-scen]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-scen]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const [m, c] = btn.dataset.scen.split(',');
      memSlider.value = m;
      capexSlider.value = c;
      renderScenario();
    });
  });

  // --------------------------------------------------------------------------
  // 4. 12대 기업 필터 · 정렬 테이블 & CSV 다운로드
  // --------------------------------------------------------------------------
  const filterSecEl = document.getElementById('mk-filter-sec');
  const sortByEl = document.getElementById('mk-sort-by');
  const tbodyEl = document.getElementById('mk-table-body');

  const sortMap = {
    op_margin_pct: 'margin',
    rev_usd_b: 'rev',
    yoy_growth_pct: 'growth',
    rnd_pct: 'rnd',
    capex_pct: 'capex'
  };

  function renderTable() {
    const f = filterSecEl.value;
    const sk = sortMap[sortByEl.value] || 'margin';

    const list = COMPANIES.filter((c) => {
      if (f === 'ALL') return true;
      if (f === 'KR') return c.country === 'KR';
      if (f === 'SO_BU_JANG') return c.sector.includes('장비') || c.sector.includes('소재');
      return c.sector === f;
    }).sort((a, b) => b[sk] - a[sk]);

    tbodyEl.innerHTML = list.map((c) => `
      <tr data-row-id="${c.id}">
        <td>
          <strong>${c.name}</strong>
          <span class="country-tag ${c.country === 'KR' ? 'kr' : ''}" style="margin-left:6px;">${c.country}</span>
        </td>
        <td style="color:var(--text-sub);">${c.sector}</td>
        <td>$${c.rev.toFixed(c.rev < 2 ? 2 : 1)}B</td>
        <td style="font-weight:700;color:var(--primary);">${c.margin.toFixed(1)}%</td>
        <td style="color:${c.growth >= 0 ? 'var(--success)' : 'var(--danger)'};">${c.growth >= 0 ? '+' : ''}${c.growth.toFixed(1)}%</td>
        <td>${c.rnd.toFixed(1)}%</td>
        <td>${c.capex.toFixed(1)}%</td>
      </tr>
    `).join('');

    tbodyEl.querySelectorAll('[data-row-id]').forEach((tr) => {
      tr.addEventListener('click', () => {
        const cid = tr.dataset.rowId;
        if (cid !== compB) {
          compA = cid;
          compASel.value = cid;
          renderComparison();
          drawScatter();
        }
      });
    });
  }

  filterSecEl.addEventListener('change', renderTable);
  sortByEl.addEventListener('change', renderTable);

  document.getElementById('mk-download-csv').addEventListener('click', () => {
    const header = ['기업코드', '기업명', '국가', '밸류체인분류', '매출규모(USD_B)', '영업이익률(%)', '연간성장률(%)', 'R&D비중(%)', 'CapEx비중(%)', '핵심경쟁력'];
    const rows = COMPANIES.map((c) => [c.id, c.name, c.country, c.sector, c.rev, c.margin, c.growth, c.rnd, c.capex, `"${c.moat}"`].join(','));
    const csvContent = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'semilab_semiconductor_market_data.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  redrawHooks.push(() => {
    drawTreemap();
    drawCycleChart();
    drawScatter();
  });

  drawTreemap();
  drawCycleChart();
  drawScatter();
  renderComparison();
  renderScenario();
  renderTable();
}
