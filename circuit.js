// ============================================================================
// SemiLab — NandGame · Logic.ly 스타일 단계별 하드웨어 논리회로 조립 & 신호 시뮬레이터
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('circuit-canvas')) {
    initCircuitPuzzle();
  }
});

const CP_STORAGE_KEY = 'semilab_circuit_cleared_v1';

const GATE_OPS = {
  NAND: { unary: false, fn: (a, b) => ((a & b) ^ 1), verilog: (w1, w2) => `~(${w1} & ${w2})` },
  AND: { unary: false, fn: (a, b) => (a & b), verilog: (w1, w2) => `(${w1} & ${w2})` },
  OR: { unary: false, fn: (a, b) => (a | b), verilog: (w1, w2) => `(${w1} | ${w2})` },
  XOR: { unary: false, fn: (a, b) => (a ^ b), verilog: (w1, w2) => `(${w1} ^ ${w2})` },
  NOT: { unary: true, fn: (a) => (a ^ 1), verilog: (w1) => `(~${w1})` }
};

const PUZZLE_STAGES = [
  {
    id: 'and_from_nand',
    num: 'STAGE 01',
    name: 'NAND로 AND 만들기',
    moduleName: 'nand_to_and',
    goal: '사용 가능한 게이트는 오직 범용 게이트인 NAND 뿐입니다. NAND 2개를 직렬로 배선해 두 입력(A, B)이 모두 1일 때만 1을 출력하는 AND 회로를 완성하세요.',
    hint: '힌트: G1을 NAND(A, B)로 설정한 뒤, G2의 입력 1과 입력 2에 모두 G1을 연결하면 NAND(G1, G1) = NOT(G1)이 되어 AND가 완성됩니다.',
    inputs: ['A', 'B'],
    allowedGates: ['NAND'],
    slots: [
      { id: 'G1', col: 0, row: 0, defaultGate: 'NAND', defaultIn1: 'A', defaultIn2: 'B' },
      { id: 'G2', col: 1, row: 0, defaultGate: 'NAND', defaultIn1: 'G1', defaultIn2: 'B' }
    ],
    outputs: [
      { id: 'OUT', label: 'OUT (A·B)', defaultSrc: 'G2', targetFn: (ins) => (ins.A & ins.B) }
    ],
    solution: {
      slots: [
        { gate: 'NAND', in1: 'A', in2: 'B' },
        { gate: 'NAND', in1: 'G1', in2: 'G1' }
      ],
      outputs: { OUT: 'G2' }
    }
  },
  {
    id: 'xor_synth',
    num: 'STAGE 02',
    name: 'XOR 배타적 논리합 합성',
    moduleName: 'xor_from_basic',
    goal: 'XOR 전용 게이트 없이 기본 게이트(OR, NAND, AND, NOT) 3개만 조합해 두 입력 A, B가 서로 다를 때(01 또는 10)만 1이 켜지는 XOR 회로를 조립하세요.',
    hint: '힌트: G1 = OR(A, B) [둘 중 하나 이상 1], G2 = NAND(A, B) [둘 다 1은 아님]을 만든 뒤, G3 = AND(G1, G2)로 묶으면 완벽한 XOR가 됩니다!',
    inputs: ['A', 'B'],
    allowedGates: ['NAND', 'AND', 'OR', 'NOT'],
    slots: [
      { id: 'G1', col: 0, row: 0, defaultGate: 'OR', defaultIn1: 'A', defaultIn2: 'B' },
      { id: 'G2', col: 0, row: 1, defaultGate: 'NAND', defaultIn1: 'A', defaultIn2: 'B' },
      { id: 'G3', col: 1, row: 0.5, defaultGate: 'OR', defaultIn1: 'G1', defaultIn2: 'G2' }
    ],
    outputs: [
      { id: 'XOR_OUT', label: 'XOR (A⊕B)', defaultSrc: 'G3', targetFn: (ins) => (ins.A ^ ins.B) }
    ],
    solution: {
      slots: [
        { gate: 'OR', in1: 'A', in2: 'B' },
        { gate: 'NAND', in1: 'A', in2: 'B' },
        { gate: 'AND', in1: 'G1', in2: 'G2' }
      ],
      outputs: { XOR_OUT: 'G3' }
    }
  },
  {
    id: 'half_adder',
    num: 'STAGE 03',
    name: '1비트 반가산기 (Half Adder)',
    moduleName: 'half_adder_1bit',
    goal: '이제 해제된 XOR 게이트와 AND 게이트를 사용해 이진수 덧셈 A + B의 합(SUM)과 자리올림(CARRY) 두 출력을 동시에 계산하는 반가산기를 배선하세요.',
    hint: '힌트: 1 + 1 = 10₂ 이므로 합(SUM) 단자에는 XOR(A, B) 게이트를, 자리올림(CARRY) 단자에는 AND(A, B) 게이트를 연결하면 됩니다.',
    inputs: ['A', 'B'],
    allowedGates: ['XOR', 'AND', 'OR', 'NAND', 'NOT'],
    slots: [
      { id: 'G1', col: 0, row: 0, defaultGate: 'XOR', defaultIn1: 'A', defaultIn2: 'B' },
      { id: 'G2', col: 0, row: 1, defaultGate: 'OR', defaultIn1: 'A', defaultIn2: 'B' }
    ],
    outputs: [
      { id: 'SUM', label: 'SUM (합)', defaultSrc: 'G1', targetFn: (ins) => (ins.A ^ ins.B) },
      { id: 'CARRY', label: 'CARRY (올림)', defaultSrc: 'G2', targetFn: (ins) => (ins.A & ins.B) }
    ],
    solution: {
      slots: [
        { gate: 'XOR', in1: 'A', in2: 'B' },
        { gate: 'AND', in1: 'A', in2: 'B' }
      ],
      outputs: { SUM: 'G1', CARRY: 'G2' }
    }
  },
  {
    id: 'mux_2to1',
    num: 'STAGE 04',
    name: '2:1 멀티플렉서 (MUX 선택기)',
    moduleName: 'mux_2to1',
    goal: '선택 신호 SEL이 0일 때는 입력 A의 신호를 통과시키고, SEL이 1일 때는 입력 B의 신호를 출력(OUT)으로 라우팅하는 CPU 데이터 선택기를 설계하세요.',
    hint: '힌트: G1 = NOT(SEL), G2 = AND(A, G1), G3 = AND(B, SEL)로 두 채널을 만든 뒤 G4 = OR(G2, G3)로 합치면 완성됩니다.',
    inputs: ['A', 'B', 'SEL'],
    allowedGates: ['NOT', 'AND', 'OR', 'NAND', 'XOR'],
    slots: [
      { id: 'G1', col: 0, row: 0, defaultGate: 'NOT', defaultIn1: 'SEL', defaultIn2: 'SEL' },
      { id: 'G2', col: 1, row: 0, defaultGate: 'AND', defaultIn1: 'A', defaultIn2: 'G1' },
      { id: 'G3', col: 1, row: 1, defaultGate: 'AND', defaultIn1: 'B', defaultIn2: 'SEL' },
      { id: 'G4', col: 2, row: 0.5, defaultGate: 'AND', defaultIn1: 'G2', defaultIn2: 'G3' }
    ],
    outputs: [
      { id: 'OUT', label: 'MUX_OUT', defaultSrc: 'G4', targetFn: (ins) => (ins.SEL === 0 ? ins.A : ins.B) }
    ],
    solution: {
      slots: [
        { gate: 'NOT', in1: 'SEL', in2: 'SEL' },
        { gate: 'AND', in1: 'A', in2: 'G1' },
        { gate: 'AND', in1: 'B', in2: 'SEL' },
        { gate: 'OR', in1: 'G2', in2: 'G3' }
      ],
      outputs: { OUT: 'G4' }
    }
  },
  {
    id: 'full_adder',
    num: 'STAGE 05',
    name: '1비트 전가산기 (ALU 코어)',
    moduleName: 'full_adder_1bit',
    goal: '최종 미션! 아랫자리에서 올라온 자리올림(Cin)까지 포함한 세 비트(A + B + Cin)를 더해 최종 합(SUM)과 윗자리 올림(Cout)을 출력하는 CPU ALU 코어를 완성하세요.',
    hint: '힌트: G1 = XOR(A, B), G2 = XOR(G1, Cin) -> SUM 연결! 자리올림은 G3 = AND(A, B), G4 = AND(G1, Cin) 두 경우를 G5 = OR(G3, G4)로 묶어 Cout에 연결합니다.',
    inputs: ['A', 'B', 'Cin'],
    allowedGates: ['XOR', 'AND', 'OR', 'NAND', 'NOT'],
    slots: [
      { id: 'G1', col: 0, row: 0, defaultGate: 'XOR', defaultIn1: 'A', defaultIn2: 'B' },
      { id: 'G2', col: 1, row: 0, defaultGate: 'XOR', defaultIn1: 'G1', defaultIn2: 'Cin' },
      { id: 'G3', col: 0, row: 1.1, defaultGate: 'AND', defaultIn1: 'A', defaultIn2: 'B' },
      { id: 'G4', col: 1, row: 1.1, defaultGate: 'AND', defaultIn1: 'G1', defaultIn2: 'Cin' },
      { id: 'G5', col: 2, row: 1.1, defaultGate: 'AND', defaultIn1: 'G3', defaultIn2: 'G4' }
    ],
    outputs: [
      { id: 'SUM', label: 'SUM (최종합)', defaultSrc: 'G2', targetFn: (ins) => (ins.A ^ ins.B ^ ins.Cin) },
      { id: 'Cout', label: 'Cout (자리올림)', defaultSrc: 'G5', targetFn: (ins) => ((ins.A & ins.B) | ((ins.A ^ ins.B) & ins.Cin)) }
    ],
    solution: {
      slots: [
        { gate: 'XOR', in1: 'A', in2: 'B' },
        { gate: 'XOR', in1: 'G1', in2: 'Cin' },
        { gate: 'AND', in1: 'A', in2: 'B' },
        { gate: 'AND', in1: 'G1', in2: 'Cin' },
        { gate: 'OR', in1: 'G3', in2: 'G4' }
      ],
      outputs: { SUM: 'G2', Cout: 'G5' }
    }
  }
];

function initCircuitPuzzle() {
  const CW = 1040, CH = 310;
  const canvas = document.getElementById('circuit-canvas');
  const ctx = setupHiDPICanvas(canvas, CW, CH);

  const stageBarEl = document.getElementById('cp-stage-bar');
  const clearCountEl = document.getElementById('cp-clear-count');
  const kickerEl = document.getElementById('cp-stage-kicker');
  const titleEl = document.getElementById('cp-stage-title');
  const goalEl = document.getElementById('cp-stage-goal');
  const hintBoxEl = document.getElementById('cp-hint-box');
  const inputTogglesEl = document.getElementById('cp-input-toggles');
  const slotsBoxEl = document.getElementById('cp-slots-box');
  const outWireBoxEl = document.getElementById('cp-outputs-wire-box');
  const ttHeadEl = document.getElementById('cp-tt-head');
  const ttBodyEl = document.getElementById('cp-tt-body');
  const verdictPillEl = document.getElementById('cp-verdict-pill');
  const verilogEl = document.getElementById('cp-verilog-code');

  let clearedMap = {};
  try {
    clearedMap = JSON.parse(localStorage.getItem(CP_STORAGE_KEY) || '{}') || {};
  } catch (_) {}

  let stageIdx = 0;
  let liveInputs = { A: 1, B: 1, SEL: 0, Cin: 0 };
  let slotConfig = [];
  let outputConfig = {};
  let inputHitBoxes = [];
  let pulsePhase = 0;

  function loadStage(idx) {
    stageIdx = idx;
    const st = PUZZLE_STAGES[stageIdx];
    liveInputs = {};
    st.inputs.forEach((k, i) => { liveInputs[k] = i < 2 ? 1 : 0; });

    slotConfig = st.slots.map((s) => ({
      id: s.id,
      col: s.col,
      row: s.row,
      gate: s.defaultGate,
      in1: s.defaultIn1,
      in2: s.defaultIn2
    }));

    outputConfig = {};
    st.outputs.forEach((o) => { outputConfig[o.id] = o.defaultSrc; });

    kickerEl.textContent = st.num;
    titleEl.textContent = st.name;
    goalEl.textContent = st.goal;
    hintBoxEl.textContent = st.hint;
    hintBoxEl.classList.add('hidden');

    renderStageBar();
    renderInputToggles();
    renderSlotControls();
    renderOutputWireControls();
    evaluateTruthTable(false);
    renderVerilog();
  }

  function evaluateNetwork(inValues) {
    const sig = { ...inValues };
    slotConfig.forEach((s) => {
      const op = GATE_OPS[s.gate] || GATE_OPS.NAND;
      const v1 = sig[s.in1] ?? 0;
      const v2 = sig[s.in2] ?? 0;
      sig[s.id] = op.unary ? op.fn(v1) : op.fn(v1, v2);
    });
    const outs = {};
    PUZZLE_STAGES[stageIdx].outputs.forEach((o) => {
      outs[o.id] = sig[outputConfig[o.id]] ?? 0;
    });
    return { sig, outs };
  }

  function renderStageBar() {
    const clearedCnt = PUZZLE_STAGES.filter((s) => clearedMap[s.id]).length;
    clearCountEl.textContent = `달성 ${clearedCnt} / ${PUZZLE_STAGES.length} 스테이지`;

    stageBarEl.innerHTML = PUZZLE_STAGES.map((s, idx) => {
      const isClr = Boolean(clearedMap[s.id]);
      const isAct = idx === stageIdx;
      return `
        <button type="button" class="stage-btn ${isAct ? 'active' : ''} ${isClr ? 'cleared' : ''}" data-st-idx="${idx}">
          <span class="stage-num">${s.num} ${isClr ? '· 통과 완료' : ''}</span>
          <span class="stage-name">${s.name}</span>
        </button>
      `;
    }).join('');

    stageBarEl.querySelectorAll('[data-st-idx]').forEach((btn) => {
      btn.addEventListener('click', () => loadStage(Number(btn.dataset.stIdx)));
    });
  }

  function renderInputToggles() {
    const st = PUZZLE_STAGES[stageIdx];
    inputTogglesEl.innerHTML = st.inputs.map((k) => {
      const v = liveInputs[k];
      return `<button type="button" class="chip-btn ${v ? 'active' : ''}" data-in-key="${k}">입력 ${k} = ${v}</button>`;
    }).join('');

    inputTogglesEl.querySelectorAll('[data-in-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.inKey;
        liveInputs[k] ^= 1;
        renderInputToggles();
        renderSlotControls();
      });
    });
  }

  function getAvailableSourcesForSlot(slotIndex) {
    const st = PUZZLE_STAGES[stageIdx];
    // 순환 참조(피드백 발진) 방지를 위해 입력 단자와 앞선 번호의 게이트만 입력 소스로 제공
    return [...st.inputs, ...slotConfig.slice(0, slotIndex).map((s) => s.id)];
  }

  function renderSlotControls() {
    const st = PUZZLE_STAGES[stageIdx];
    const { sig } = evaluateNetwork(liveInputs);

    slotsBoxEl.innerHTML = slotConfig.map((s, idx) => {
      const sources = getAvailableSourcesForSlot(idx);
      const isUnary = GATE_OPS[s.gate]?.unary;
      const outVal = sig[s.id];

      const gateOpts = st.allowedGates.map((g) => `<option value="${g}" ${s.gate === g ? 'selected' : ''}>${g}</option>`).join('');
      const in1Opts = sources.map((src) => `<option value="${src}" ${s.in1 === src ? 'selected' : ''}>${src}</option>`).join('');
      const in2Opts = sources.map((src) => `<option value="${src}" ${s.in2 === src ? 'selected' : ''}>${src}</option>`).join('');

      return `
        <div class="slot-card ${outVal ? 'active-out' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>게이트 ${s.id}</strong>
            <span class="pill ${outVal ? 'pill-primary' : ''}">현재 출력: ${outVal}</span>
          </div>
          <div class="slot-row">
            <span>소자 종류</span>
            <select class="slot-select" data-slot-idx="${idx}" data-field="gate">${gateOpts}</select>
          </div>
          <div class="slot-row">
            <span>입력 단자 1</span>
            <select class="slot-select" data-slot-idx="${idx}" data-field="in1">${in1Opts}</select>
          </div>
          <div class="slot-row" style="${isUnary ? 'opacity:0.45;' : ''}">
            <span>입력 단자 2</span>
            <select class="slot-select" data-slot-idx="${idx}" data-field="in2" ${isUnary ? 'disabled' : ''}>${in2Opts}</select>
          </div>
        </div>
      `;
    }).join('');

    slotsBoxEl.querySelectorAll('.slot-select').forEach((sel) => {
      sel.addEventListener('change', () => {
        const idx = Number(sel.dataset.slotIdx);
        const field = sel.dataset.field;
        slotConfig[idx][field] = sel.value;
        renderSlotControls();
        evaluateTruthTable(false);
        renderVerilog();
      });
    });
  }

  function renderOutputWireControls() {
    const st = PUZZLE_STAGES[stageIdx];
    const allSources = [...st.inputs, ...slotConfig.map((s) => s.id)];

    outWireBoxEl.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:14px;">
        <strong style="font-size:0.84rem;">최종 출력 프로브 배선 연결:</strong>
        ${st.outputs.map((o) => {
          const opts = allSources.map((src) => `<option value="${src}" ${outputConfig[o.id] === src ? 'selected' : ''}>${src}</option>`).join('');
          return `
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.82rem;font-weight:600;">
              <span>${o.label} ←</span>
              <select class="slot-select" data-out-id="${o.id}" style="width:auto;min-width:86px;">${opts}</select>
            </label>
          `;
        }).join('')}
      </div>
    `;

    outWireBoxEl.querySelectorAll('[data-out-id]').forEach((sel) => {
      sel.addEventListener('change', () => {
        outputConfig[sel.dataset.outId] = sel.value;
        evaluateTruthTable(false);
        renderVerilog();
      });
    });
  }

  function evaluateTruthTable(markClear = true) {
    const st = PUZZLE_STAGES[stageIdx];
    const nIn = st.inputs.length;
    const totalRows = 1 << nIn;

    ttHeadEl.innerHTML = `
      <tr>
        ${st.inputs.map((k) => `<th>${k}</th>`).join('')}
        ${st.outputs.map((o) => `<th>내 출력 (${o.id})</th><th>목표 (${o.id})</th>`).join('')}
        <th>판정</th>
      </tr>
    `;

    let allPass = true;
    const rowsHtml = [];
    for (let mask = 0; mask < totalRows; mask++) {
      const testIn = {};
      st.inputs.forEach((k, bitIdx) => {
        testIn[k] = (mask >> (nIn - 1 - bitIdx)) & 1;
      });
      const { outs } = evaluateNetwork(testIn);
      let rowPass = true;
      const outCells = st.outputs.map((o) => {
        const expected = o.targetFn(testIn);
        const actual = outs[o.id];
        if (actual !== expected) rowPass = false;
        return `<td><strong>${actual}</strong></td><td style="color:var(--text-muted);">${expected}</td>`;
      }).join('');

      if (!rowPass) allPass = false;
      rowsHtml.push(`
        <tr class="${rowPass ? 'truth-row-pass' : 'truth-row-fail'}">
          ${st.inputs.map((k) => `<td>${testIn[k]}</td>`).join('')}
          ${outCells}
          <td style="font-weight:700;color:${rowPass ? 'var(--success)' : 'var(--danger)'};">${rowPass ? '일치' : '불일치'}</td>
        </tr>
      `);
    }

    ttBodyEl.innerHTML = rowsHtml.join('');

    if (allPass) {
      verdictPillEl.textContent = '진리표 100% 통과!';
      verdictPillEl.className = 'pill pill-primary';
      if (markClear || !clearedMap[st.id]) {
        clearedMap[st.id] = true;
        try { localStorage.setItem(CP_STORAGE_KEY, JSON.stringify(clearedMap)); } catch (_) {}
        renderStageBar();
      }
    } else {
      verdictPillEl.textContent = '배선 조정 필요';
      verdictPillEl.className = 'pill';
    }
  }

  function renderVerilog() {
    const st = PUZZLE_STAGES[stageIdx];
    const inList = st.inputs.join(', ');
    const outList = st.outputs.map((o) => o.id).join(', ');

    const wires = slotConfig.map((s) => {
      const op = GATE_OPS[s.gate] || GATE_OPS.NAND;
      const expr = op.unary ? op.verilog(s.in1) : op.verilog(s.in1, s.in2);
      return `  wire ${s.id} = ${expr}; // ${s.gate} gate`;
    }).join('\n');

    const assigns = st.outputs.map((o) => `  assign ${o.id} = ${outputConfig[o.id]};`).join('\n');

    verilogEl.textContent =
`module ${st.moduleName} (
  input  wire ${inList},
  output wire ${outList}
);
${wires}

${assigns}
endmodule`;
  }

  // --------------------------------------------------------------------------
  // 실시간 전류 펄스 애니메이션 캔버스 렌더링 (Logic.ly / Falstad 감성)
  // --------------------------------------------------------------------------
  function drawWire(x1, y1, x2, y2, isHigh, p) {
    const cpOffset = Math.max(42, Math.abs(x2 - x1) * 0.45);
    ctx.strokeStyle = isHigh ? p.primary : p.wireOff;
    ctx.lineWidth = isHigh ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(x1 + cpOffset, y1, x2 - cpOffset, y2, x2, y2);
    ctx.stroke();

    // 논리 1(High) 배선 위를 흐르는 실시간 신호 펄스 점
    if (isHigh) {
      for (const offset of [0, 0.5]) {
        const t = (pulsePhase + offset) % 1;
        const mt = 1 - t;
        const cx1 = x1 + cpOffset, cy1 = y1;
        const cx2 = x2 - cpOffset, cy2 = y2;
        const px = mt * mt * mt * x1 + 3 * mt * mt * t * cx1 + 3 * mt * t * t * cx2 + t * t * t * x2;
        const py = mt * mt * mt * y1 + 3 * mt * mt * t * cy1 + 3 * mt * t * t * cy2 + t * t * t * y2;
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
      }
    }
  }

  function drawWorkbench() {
    const p = getCanvasPalette();
    const st = PUZZLE_STAGES[stageIdx];
    const { sig, outs } = evaluateNetwork(liveInputs);

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, CW, CH);

    // 모눈 그리드 배경
    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    for (let x = 0; x < CW; x += 26) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CH); ctx.stroke(); }
    for (let y = 0; y < CH; y += 26) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CW, y); ctx.stroke(); }

    const coords = {};
    inputHitBoxes = [];

    // 1. 좌측 입력 스위치 노드 좌표 산출
    st.inputs.forEach((k, idx) => {
      const y = (CH / (st.inputs.length + 1)) * (idx + 1);
      coords[k] = { outX: 118, outY: y, boxX: 28, boxY: y - 20, w: 90, h: 40 };
      inputHitBoxes.push({ key: k, x: 28, y: y - 20, w: 90, h: 40 });
    });

    // 2. 중앙 게이트 슬롯 노드 좌표 산출
    const maxCol = Math.max(...slotConfig.map((s) => s.col), 0);
    const colSpan = Math.max(1, maxCol + 1);
    const startX = 250;
    const endX = 720;
    slotConfig.forEach((s) => {
      const gx = colSpan === 1 ? 450 : startX + (s.col / Math.max(1, colSpan - 1)) * (endX - startX - 120);
      const gy = 78 + s.row * 130;
      coords[s.id] = {
        boxX: gx,
        boxY: gy - 26,
        w: 116,
        h: 52,
        in1X: gx,
        in1Y: gy - 10,
        in2X: gx,
        in2Y: gy + 10,
        outX: gx + 116,
        outY: gy
      };
    });

    // 3. 우측 출력 프로브 좌표 산출
    const outCoords = st.outputs.map((o, idx) => {
      const y = (CH / (st.outputs.length + 1)) * (idx + 1);
      return { ...o, inX: CW - 165, inY: y, boxX: CW - 165, boxY: y - 24, w: 138, h: 48 };
    });

    // 4. 배선 먼저 그리기 (게이트 입력선 + 최종 출력선)
    slotConfig.forEach((s) => {
      const dst = coords[s.id];
      const src1 = coords[s.in1];
      if (src1) drawWire(src1.outX, src1.outY, dst.in1X, dst.in1Y, Boolean(sig[s.in1]), p);
      if (!GATE_OPS[s.gate]?.unary) {
        const src2 = coords[s.in2];
        if (src2) drawWire(src2.outX, src2.outY, dst.in2X, dst.in2Y, Boolean(sig[s.in2]), p);
      }
    });

    outCoords.forEach((oc) => {
      const srcName = outputConfig[oc.id];
      const src = coords[srcName];
      if (src) drawWire(src.outX, src.outY, oc.inX, oc.inY, Boolean(sig[srcName]), p);
    });

    // 5. 입력 스위치 박스 렌더링
    st.inputs.forEach((k) => {
      const c = coords[k];
      const v = liveInputs[k];
      ctx.fillStyle = v ? p.primary : p.surface;
      ctx.strokeStyle = v ? p.primary : p.border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(c.boxX, c.boxY, c.w, c.h, 10);
      else ctx.rect(c.boxX, c.boxY, c.w, c.h);
      ctx.fill();
      ctx.stroke();

      drawText(ctx, `${k} = ${v}`, c.boxX + c.w / 2, c.boxY + 25, v ? '#ffffff' : p.ink, '13px');
    });

    // 6. 게이트 IC 블록 렌더링
    slotConfig.forEach((s) => {
      const c = coords[s.id];
      const v = sig[s.id];
      ctx.fillStyle = p.surface;
      ctx.strokeStyle = v ? p.primary : p.border;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(c.boxX, c.boxY, c.w, c.h, 11);
      else ctx.rect(c.boxX, c.boxY, c.w, c.h);
      ctx.fill();
      ctx.stroke();

      drawText(ctx, `${s.id} · ${s.gate}`, c.boxX + c.w / 2, c.boxY + 22, p.ink, '12.5px');
      drawText(ctx, `OUT = ${v}`, c.boxX + c.w / 2, c.boxY + 40, v ? p.primary : p.muted, '11px');
    });

    // 7. 우측 출력 LED 프로브 렌더링
    outCoords.forEach((oc) => {
      const actual = outs[oc.id];
      const expected = oc.targetFn(liveInputs);
      const match = actual === expected;

      ctx.fillStyle = p.surface;
      ctx.strokeStyle = match ? p.success : p.danger;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(oc.boxX, oc.boxY, oc.w, oc.h, 11);
      else ctx.rect(oc.boxX, oc.boxY, oc.w, oc.h);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(oc.boxX + 20, oc.boxY + 24, 8, 0, Math.PI * 2);
      ctx.fillStyle = actual ? p.success : p.wireOff;
      ctx.fill();

      drawText(ctx, `${oc.id} = ${actual}`, oc.boxX + 80, oc.boxY + 21, p.ink, '12.5px');
      drawText(ctx, `목표 ${expected} (${match ? '일치' : '오차'})`, oc.boxX + 80, oc.boxY + 38, match ? p.success : p.danger, '10.5px');
    });
  }

  canvas.style.cursor = 'pointer';
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const lx = ((e.clientX - rect.left) / rect.width) * CW;
    const ly = ((e.clientY - rect.top) / rect.height) * CH;
    const hit = inputHitBoxes.find((b) => lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h);
    if (hit) {
      liveInputs[hit.key] ^= 1;
      renderInputToggles();
      renderSlotControls();
    }
  });

  document.getElementById('cp-hint-btn').addEventListener('click', () => {
    hintBoxEl.classList.toggle('hidden');
  });

  document.getElementById('cp-solve-btn').addEventListener('click', () => {
    const sol = PUZZLE_STAGES[stageIdx].solution;
    sol.slots.forEach((ss, idx) => {
      slotConfig[idx].gate = ss.gate;
      slotConfig[idx].in1 = ss.in1;
      slotConfig[idx].in2 = ss.in2;
    });
    Object.assign(outputConfig, sol.outputs);
    renderSlotControls();
    renderOutputWireControls();
    evaluateTruthTable(true);
    renderVerilog();
  });

  document.getElementById('cp-verify-btn').addEventListener('click', () => {
    evaluateTruthTable(true);
  });

  document.getElementById('cp-copy-verilog').addEventListener('click', () => {
    const btn = document.getElementById('cp-copy-verilog');
    copyTextSafe(verilogEl.textContent, () => {
      btn.textContent = '복사 완료!';
      setTimeout(() => { btn.textContent = '코드 복사'; }, 1600);
    });
  });

  function animate() {
    pulsePhase = (pulsePhase + 0.012) % 1;
    drawWorkbench();
    requestAnimationFrame(animate);
  }

  loadStage(0);
  requestAnimationFrame(animate);
}
