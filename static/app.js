// ── Subdivisions ──────────────────────────────────────────────
const SUBDIVISIONS = {
  '8th notes':     { beats:4, subs:2, labels:['1','+','2','+','3','+','4','+'] },
  '16th notes':    { beats:4, subs:4, labels:['1','e','+','a','2','e','+','a','3','e','+','a','4','e','+','a'] },
  'Triplets':      { beats:4, subs:3, labels:['1','t','a','2','t','a','3','t','a','4','t','a'] },
  '8th notes 3/4': { beats:3, subs:2, labels:['1','+','2','+','3','+'] },
  '8th notes 6/8': { beats:6, subs:2, labels:['1','+','2','+','3','+','4','+','5','+','6','+'] },
};
const STATES  = ['rest','down','up','mute'];
const GLYPHS  = { rest:'', down:'↓', up:'↑', mute:'×' };

// Track accents separately as a Set for each pattern/measure/cell
let accents = {}; // Key: "pi-mi-ci", Value: true

let patterns = [];
let pid = 0;

// ── Focus state ────────────────────────────────────────────────
let focusedCell = null; // { pi, mi, ci }

function setFocus(pi, mi, ci) {
  focusedCell = { pi, mi, ci };
  render();
}

function clearFocus() {
  focusedCell = null;
  render();
}

function getFlatMeasureIndex(pi, mi) {
  let flatIndex = 0;
  for (let i = 0; i < pi; i++) {
    flatIndex += patterns[i].measures.length;
  }
  flatIndex += mi;
  return flatIndex;
}

function getMeasureFromFlatIndex(flatIndex) {
  let currentFlat = 0;
  for (let pi = 0; pi < patterns.length; pi++) {
    for (let mi = 0; mi < patterns[pi].measures.length; mi++) {
      if (currentFlat === flatIndex) {
        return { pi, mi };
      }
      currentFlat++;
    }
  }
  return null;
}

function getTotalMeasures() {
  return patterns.reduce((sum, p) => sum + p.measures.length, 0);
}

// ── Pattern state ──────────────────────────────────────────────
function makeMeasure(subdiv) {
  const info = SUBDIVISIONS[subdiv];
  return Array(info.beats * info.subs).fill('rest');
}

function addPattern(subdiv = '8th notes') {
  patterns.push({ id: pid++, label:'', subdiv, measures:[makeMeasure(subdiv)] });
  render();
}

function addMeasure(pi) {
  patterns[pi].measures.push(makeMeasure(patterns[pi].subdiv));
  render();
}

function removeMeasure(pi) {
  patterns[pi].measures.splice(1, 1);
  render();
}

function cycleCell(pi, mi, ci) {
  const s = patterns[pi].measures[mi][ci];
  patterns[pi].measures[mi][ci] = STATES[(STATES.indexOf(s)+1) % STATES.length];
  render();
}

function changeSubdiv(pi, subdiv) {
  const info = SUBDIVISIONS[subdiv];
  const len  = info.beats * info.subs;
  patterns[pi].subdiv   = subdiv;
  patterns[pi].measures = patterns[pi].measures.map(m =>
    Array(len).fill('rest').map((_,i) => m[i] || 'rest')
  );
  render();
}

function deletePattern(pi) { patterns.splice(pi,1); render(); }

function clearPattern(pi) {
  patterns[pi].measures = patterns[pi].measures.map(m => m.map(() => 'rest'));
  // Clear accents for this pattern
  Object.keys(accents).forEach(key => {
    const [kpi] = key.split('-').map(Number);
    if (kpi === pi) delete accents[key];
  });
  render();
}

function toggleAccent(pi, mi, ci) {
  const key = `${pi}-${mi}-${ci}`;
  if (accents[key]) {
    delete accents[key];
  } else {
    accents[key] = true;
  }
  render();
}

// ── Render ─────────────────────────────────────────────────────
function renderMeasureGrid(pat, pi, mi) {
  const info    = SUBDIVISIONS[pat.subdiv];
  const measure = pat.measures[mi];
  const pg      = document.createElement('div');
  pg.className  = 'pattern-grid';
  const inner   = document.createElement('div');
  inner.className = 'grid-inner';

  for (let b = 0; b < info.beats; b++) {
    if (b > 0) {
      const sep = document.createElement('div');
      sep.className = 'beat-sep';
      inner.appendChild(sep);
    }
    const bg = document.createElement('div');
    bg.className = 'beat-group';
    for (let s = 0; s < info.subs; s++) {
      const idx   = b * info.subs + s;
      const state = measure[idx] || 'rest';
      const cell  = document.createElement('div');
      cell.className = 'cell';
      cell.onclick = () => {
        cycleCell(pi, mi, idx);
        setFocus(pi, mi, idx);
      };

      // Accent indicator
      const accentKey = `${pi}-${mi}-${idx}`;
      const hasAccent = accents[accentKey];
      const accentMark = document.createElement('div');
      accentMark.className = 'accent-mark';
      accentMark.textContent = hasAccent ? '<' : '';

      const arrow = document.createElement('div');
      const isFocused = focusedCell && focusedCell.pi === pi && focusedCell.mi === mi && focusedCell.ci === idx;
      arrow.className = 'cell-arrow' + (state !== 'rest' ? ' '+state : '') + (isFocused ? ' focused' : '');
      arrow.textContent = GLYPHS[state];
      const lbl = document.createElement('div');
      lbl.className = 'cell-label';
      lbl.textContent = info.labels[idx] || '';
      cell.append(accentMark, arrow, lbl);
      bg.appendChild(cell);
    }
    inner.appendChild(bg);
  }
  pg.appendChild(inner);
  return pg;
}

function render() {
  const container = document.getElementById('patterns');
  container.innerHTML = '';

  patterns.forEach((pat, pi) => {
    const card = document.createElement('div');
    card.className = 'pattern-card';

    // Header
    const hdr = document.createElement('div');
    hdr.className = 'pattern-header';

    const lbl = document.createElement('input');
    lbl.className = 'pattern-label-input';
    lbl.placeholder = 'Pattern label (optional)';
    lbl.value = pat.label;
    lbl.oninput = e => { patterns[pi].label = e.target.value; };

    const sel = document.createElement('select');
    Object.keys(SUBDIVISIONS).forEach(k => {
      const o = document.createElement('option');
      o.value = k; o.textContent = k;
      if (k === pat.subdiv) o.selected = true;
      sel.appendChild(o);
    });
    sel.onchange = e => changeSubdiv(pi, e.target.value);

    const clr = document.createElement('button');
    clr.className = 'clear-btn';
    clr.textContent = 'Clear';
    clr.onclick = () => clearPattern(pi);

    const del = document.createElement('button');
    del.className = 'del-btn';
    del.textContent = 'Remove';
    del.onclick = () => deletePattern(pi);

    hdr.append(lbl, sel, clr, del);
    card.appendChild(hdr);

    // Measures
    const measuresDiv = document.createElement('div');
    measuresDiv.className = 'measures';
    pat.measures.forEach((_, mi) => {
      const row = document.createElement('div');
      row.className = 'measure-row';
      const mnum = document.createElement('div');
      mnum.className = 'measure-num';
      mnum.textContent = pat.measures.length > 1 ? (mi+1) : '';
      row.append(mnum, renderMeasureGrid(pat, pi, mi));
      measuresDiv.appendChild(row);
    });
    card.appendChild(measuresDiv);

    // Measure toggle
    const actions = document.createElement('div');
    actions.className = 'measure-actions';
    if (pat.measures.length < 2) {
      const addBtn = document.createElement('button');
      addBtn.className = 'add-measure-btn';
      addBtn.textContent = '+ Add measure 2';
      addBtn.onclick = () => addMeasure(pi);
      actions.appendChild(addBtn);
    } else {
      const delBtn = document.createElement('button');
      delBtn.className = 'del-measure-btn';
      delBtn.textContent = '− Remove measure 2';
      delBtn.onclick = () => removeMeasure(pi);
      actions.appendChild(delBtn);
    }
    card.appendChild(actions);
    container.appendChild(card);
  });
}

// ── Metronome ──────────────────────────────────────────────────
let audioCtx   = null;
let metroTimer = null;
let metroRunning = false;
let bpm        = 80;
let beatCount  = 0;
const BEATS    = 4;

function getAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function playWoodblock(isAccent) {
  const ctx  = getAudioCtx();
  const now  = ctx.currentTime;

  // Tuned woodblock: short noise burst shaped like a click
  const bufSize = ctx.sampleRate * 0.05;
  const buf  = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 6);
  }

  const src  = ctx.createBufferSource();
  src.buffer = buf;

  // Bandpass to give it that hollow wood tone
  const bpf  = ctx.createBiquadFilter();
  bpf.type   = 'bandpass';
  bpf.frequency.value = isAccent ? 1200 : 900;
  bpf.Q.value = 4;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(isAccent ? 1.0 : 0.65, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

  src.connect(bpf);
  bpf.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
}

function flashBeat(beat) {
  for (let i = 0; i < BEATS; i++) {
    const el = document.getElementById('bl'+i);
    el.classList.remove('active','active-1');
  }
  const el = document.getElementById('bl'+beat);
  if (el) el.classList.add(beat === 0 ? 'active-1' : 'active');
}

function metroTick() {
  playWoodblock(beatCount === 0);
  flashBeat(beatCount);
  beatCount = (beatCount + 1) % BEATS;
}

function startMetronome() {
  if (metroRunning) return;
  metroRunning = true;
  beatCount = 0;
  const ctx = getAudioCtx();
  if (ctx.state === 'suspended') ctx.resume();
  metroTick();
  metroTimer = setInterval(metroTick, (60 / bpm) * 1000);
  const btn = document.getElementById('metroBtn');
  btn.textContent = '■ Stop';
  btn.classList.add('running');
}

function stopMetronome() {
  if (!metroRunning) return;
  clearInterval(metroTimer);
  metroTimer   = null;
  metroRunning = false;
  for (let i = 0; i < BEATS; i++) {
    const el = document.getElementById('bl'+i);
    if (el) el.classList.remove('active','active-1');
  }
  const btn = document.getElementById('metroBtn');
  btn.textContent = '▶ Start';
  btn.classList.remove('running');
}

function toggleMetronome() {
  metroRunning ? stopMetronome() : startMetronome();
}

function updateBpm(val) {
  bpm = parseInt(val);
  document.getElementById('bpmVal').textContent = bpm;
  if (metroRunning) {
    clearInterval(metroTimer);
    metroTimer = setInterval(metroTick, (60 / bpm) * 1000);
  }
}

// ── Export ─────────────────────────────────────────────────────
async function exportSheet() {
  const fmt    = document.getElementById('exportFmt').value;
  const title  = document.getElementById('sheetTitle').value.trim();
  const btn    = document.getElementById('exportBtn');

  btn.disabled = true;
  btn.textContent = 'Exporting…';

  try {
    const res = await fetch('/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, patterns, format: fmt }),
    });

    if (!res.ok) throw new Error('Export failed');

    const blob = await res.blob();
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = (title || 'strumsheet') + '.' + fmt.toLowerCase();
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    alert('Export failed: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Export';
  }
}

// ── Keyboard navigation ────────────────────────────────────────
document.addEventListener('keydown', (e) => {
  if (!focusedCell || patterns.length === 0) return;

  const { pi, mi, ci } = focusedCell;
  const pattern = patterns[pi];
  if (!pattern) return;

  const measure = pattern.measures[mi];
  if (!measure) return;

  const info = SUBDIVISIONS[pattern.subdiv];
  const maxCells = info.beats * info.subs;

  // Accent toggle key
  if (e.key === 'a') {
    e.preventDefault();
    toggleAccent(pi, mi, ci);
    return;
  }

  // State change keys: d, u, x, r
  if (e.key === 'd') {
    e.preventDefault();
    patterns[pi].measures[mi][ci] = 'down';
    render();
    // Auto-advance to next cell
    if (ci < maxCells - 1) {
      setFocus(pi, mi, ci + 1);
    }
    return;
  }

  if (e.key === 'u') {
    e.preventDefault();
    patterns[pi].measures[mi][ci] = 'up';
    render();
    // Auto-advance to next cell
    if (ci < maxCells - 1) {
      setFocus(pi, mi, ci + 1);
    }
    return;
  }

  if (e.key === 'x') {
    e.preventDefault();
    patterns[pi].measures[mi][ci] = 'mute';
    render();
    // Auto-advance to next cell
    if (ci < maxCells - 1) {
      setFocus(pi, mi, ci + 1);
    }
    return;
  }

  if (e.key === 'r') {
    e.preventDefault();
    patterns[pi].measures[mi][ci] = 'rest';
    render();
    // Auto-advance to next cell
    if (ci < maxCells - 1) {
      setFocus(pi, mi, ci + 1);
    }
    return;
  }

  // Navigation keys
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    if (ci > 0) {
      setFocus(pi, mi, ci - 1);
    }
    return;
  }

  if (e.key === 'ArrowRight') {
    e.preventDefault();
    if (ci < maxCells - 1) {
      setFocus(pi, mi, ci + 1);
    }
    return;
  }

  if (e.key === 'ArrowUp') {
    e.preventDefault();
    const flatIndex = getFlatMeasureIndex(pi, mi);
    if (flatIndex > 0) {
      const prev = getMeasureFromFlatIndex(flatIndex - 1);
      if (prev) {
        setFocus(prev.pi, prev.mi, 0); // Focus first cell
      }
    }
    return;
  }

  if (e.key === 'ArrowDown') {
    e.preventDefault();
    const flatIndex = getFlatMeasureIndex(pi, mi);
    const totalMeasures = getTotalMeasures();
    if (flatIndex < totalMeasures - 1) {
      const next = getMeasureFromFlatIndex(flatIndex + 1);
      if (next) {
        setFocus(next.pi, next.mi, 0); // Focus first cell
      }
    }
    return;
  }
});

// ── Init ───────────────────────────────────────────────────────
addPattern();
