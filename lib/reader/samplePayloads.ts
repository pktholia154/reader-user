/**
 * Real, domain-authentic sample payloads illustrating BOTH:
 * 1. Canonical Mega-Read v2 JSON (all 52+ block kinds + 10 rich summative MCQs)
 * 2. Raw Prompt Master JSON (nested sections, d[] envelopes, "::" / "||" pairs,
 *    Prompt chart/plot shapes, stringified stim, letter answers, legacy inline MCQ)
 */

export const CANONICAL_V2_SAMPLE = {
  id: 'phys-wave-interference-v2',
  schemaVersion: 2,
  title: 'Wave Interference & Harmonic Resonance',
  subtitle: 'Superposition principles, standing waves, and acoustic spectra',
  summary:
    'A complete reference chapter exercising every Mega-Read v2 MicroBlock kind alongside a 10-question summative assessment with rich mathematical, tabular, and visual stimuli.',
  author: 'Dr. Ananya Mehta',
  subject: 'Physics · Acoustics',
  estReadMins: 14,
  dir: 'ltr',
  blocks: [
    {
      k: 'lead',
      t: 'When two or more coherent waves overlap in the same medium, their instantaneous displacements add algebraically. That single rule—the **principle of superposition**—explains noise-canceling headphones, concert-hall acoustics, laser cavities, and atomic energy levels.',
    },
    {
      k: 'stats',
      sub: 'Chapter Benchmark Reference',
      pairs: [
        { key: 'Speed of Sound (20 °C)', value: '343 m/s', meta: 'Dry air at 1 atm' },
        { key: 'Human Hearing Band', value: '20 Hz–20 kHz', meta: 'Approx. 10 octaves' },
        { key: 'Constructive Phase', value: 'Δφ = 2nπ', meta: 'n ∈ ℤ (integer cycles)' },
      ],
    },
    {
      k: 'h2',
      id: 'sec-superposition',
      t: '1. Principle of Superposition',
    },
    {
      k: 'def',
      sub: 'Definition — Linear Superposition',
      t: 'If $y_1(x,t)$ and $y_2(x,t)$ are individual solutions to the linear wave equation, then the resultant displacement is:\n\n$$y(x,t) = y_1(x,t) + y_2(x,t)$$\n\nEach wave passes through the overlap region *without permanently altering* the amplitude, frequency, or velocity of the other.',
    },
    {
      k: 'formula',
      sub: 'Two-Wave Interference Amplitude',
      t: 'A_{\\text{res}} = 2A \\left|\\cos\\!\\left(\\frac{\\Delta \\phi}{2}\\right)\\right|',
      pairs: [
        { key: '$A_{\\text{res}}$', value: 'Resultant peak amplitude of combined wave', meta: 'm' },
        { key: '$A$', value: 'Amplitude of each identical source wave', meta: 'm' },
        { key: '$\\Delta\\phi$', value: 'Relative phase difference $\\frac{2\\pi}{\\lambda}\\Delta r$', meta: 'rad' },
        { key: '$\\Delta r$', value: 'Path-length difference $|r_2 - r_1|$', meta: 'm' },
      ],
      c: 'Valid for two coherent harmonic sources of equal amplitude and frequency.',
    },
    {
      k: 'exam_trap',
      sub: 'Exam Trap — Path Difference vs. Phase Difference',
      t: 'Students routinely confuse **destructive** and **constructive** conditions when a wave reflects off a denser boundary.\n\nA fixed-end reflection introduces an extra **$180^\\circ$ ($\\pi$ rad) phase flip**, which turns a $\\Delta r = m\\lambda$ path difference into *destructive* interference instead of constructive.',
    },
    {
      k: 'plot',
      sub: 'Superposition of Two Equal-Amplitude Sine Waves',
      c: 'Adjust the coordinate scrubber below to inspect the resultant envelope $y_1 + y_2$ against the individual waves.',
      p: {
        xDomain: [0, 12.56],
        yDomain: [-2.4, 2.4],
        xLabel: 'x (rad)',
        yLabel: 'Displacement',
        expressions: [
          { fn: 'sin(x)', label: '$y_1 = \\sin(x)$', color: '#2563eb' },
          { fn: 'sin(x + 1.05)', label: '$y_2 = \\sin(x + \\pi/3)$', color: '#0d9488', dashed: true },
          { fn: 'sin(x) + sin(x + 1.05)', label: '$y_1 + y_2$', color: '#d97706' },
        ],
        points: [
          { x: 1.05, y: 1.73, label: 'Peak' },
          { x: 4.19, y: -1.73, label: 'Trough' },
        ],
      },
    },
    {
      k: 'example',
      sub: 'Worked Example — Double-Slit Fringe Spacing',
      t: 'Coherent red light ($\\lambda = 650\\text{ nm}$) illuminates two slits separated by $d = 0.25\\text{ mm}$. A screen sits $L = 1.8\\text{ m}$ away.\n\n**Step 1.** Apply the small-angle fringe spacing formula $\\Delta y = \\frac{\\lambda L}{d}$.\n\n**Step 2.** Substitute SI values: $\\Delta y = \\frac{650 \\times 10^{-9} \\times 1.8}{0.25 \\times 10^{-3}} = 4.68 \\times 10^{-3}\\text{ m} = 4.68\\text{ mm}$.',
    },
    {
      k: 'quote',
      sub: 'Richard Feynman, Lectures on Physics',
      t: 'The phenomenon of interference is the only mystery of quantum mechanics—yet it reveals itself first on the surface of an ordinary pond.',
      c: 'Vol. III, Chapter 1',
    },
    {
      k: 'h2',
      id: 'sec-harmonics',
      t: '2. Standing Waves & Acoustic Spectra',
    },
    {
      k: 'h3',
      id: 'sec-modes',
      t: 'Normal Modes on a Fixed String',
    },
    {
      k: 'p',
      t: 'When a guitar string of length $L$ is clamped at both ends, reflections trap energy into discrete spatial patterns called **normal modes**. Only wavelengths fitting an integer number of half-wavelengths survive destructive cancellation.',
    },
    {
      k: 'table',
      sub: 'First Four Harmonics of a Fixed String',
      headers: ['Mode ($n$)', 'Name', 'Wavelength $\\lambda_n$', 'Frequency $f_n$', 'Nodes / Antinodes'],
      rows: [
        ['1', 'Fundamental', '$2L$', '$v / 2L$', '2 nodes · 1 antinode'],
        ['2', '1st Overtone', '$L$', '$2f_1$', '3 nodes · 2 antinodes'],
        ['3', '2nd Overtone', '$2L/3$', '$3f_1$', '4 nodes · 3 antinodes'],
        ['4', '3rd Overtone', '$L/2$', '$4f_1$', '5 nodes · 4 antinodes'],
      ],
      c: 'Boundary condition: zero displacement at $x = 0$ and $x = L$.',
    },
    {
      k: 'chart',
      sub: 'Harmonic Intensity Spectrum — Violin vs. Flute',
      c: 'Normalized relative amplitude across the first five harmonic partials.',
      p: {
        chartType: 'bar',
        xAxisKey: 'harmonic',
        unit: 'rel. %',
        series: [
          { key: 'violin', label: 'Violin (sawtooth-rich)' },
          { key: 'flute', label: 'Flute (fundamental-dominant)' },
        ],
        data: [
          { harmonic: 'f₁', violin: 100, flute: 100 },
          { harmonic: '2f₁', violin: 76, flute: 42 },
          { harmonic: '3f₁', violin: 54, flute: 18 },
          { harmonic: '4f₁', violin: 38, flute: 8 },
          { harmonic: '5f₁', violin: 25, flute: 3 },
        ],
      },
    },
    {
      k: 'svg',
      sub: 'Standing Wave Envelope (n = 3 Harmonic)',
      c: 'Solid and dashed curves show opposite extrema half a period apart; note the four stationary nodes.',
      t: `<svg viewBox="0 0 560 150" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="560" height="150" fill="#ffffff"/>
  <line x1="30" y1="75" x2="530" y2="75" stroke="#64748b" stroke-width="1.2" stroke-dasharray="4 4"/>
  <path d="M 30 75 Q 113 10 196.7 75 T 363.3 75 T 530 75" fill="none" stroke="#1d4ed8" stroke-width="2.5"/>
  <path d="M 30 75 Q 113 140 196.7 75 T 363.3 75 T 530 75" fill="none" stroke="#0f766e" stroke-width="2" stroke-dasharray="6 4"/>
  <circle cx="30" cy="75" r="5" fill="#0f172a"/>
  <circle cx="196.7" cy="75" r="5" fill="#0f172a"/>
  <circle cx="363.3" cy="75" r="5" fill="#0f172a"/>
  <circle cx="530" cy="75" r="5" fill="#0f172a"/>
  <text x="113" y="24" text-anchor="middle" font-size="11" fill="#0f172a" font-family="sans-serif">Antinode</text>
  <text x="196.7" y="100" text-anchor="middle" font-size="11" fill="#334155" font-family="sans-serif">Node</text>
  <text x="363.3" y="100" text-anchor="middle" font-size="11" fill="#334155" font-family="sans-serif">Node</text>
</svg>`,
    },
    {
      k: 'compare',
      sub: 'Standing Waves vs. Traveling Waves',
      leftTitle: 'Traveling Wave',
      rightTitle: 'Standing Wave',
      pairs: [
        { key: 'Net energy transfer along medium', value: 'Zero net energy transfer past any node' },
        { key: 'All particles reach identical peak amplitude', value: 'Amplitude varies spatially as $|2A\\sin(kx)|$' },
        { key: 'Phase varies continuously with position $x$', value: 'All points in one loop oscillate in phase' },
      ],
    },
    {
      k: 'tip',
      sub: 'Quick Mental Shortcut — Beat Frequency',
      t: 'Two tuning forks sounded together at $f_1 = 440\\text{ Hz}$ and $f_2 = 444\\text{ Hz}$ produce an audible loudness pulse at $f_{\\text{beat}} = |f_1 - f_2| = 4\\text{ Hz}$.',
    },
    {
      k: 'h2',
      id: 'sec-interactive',
      t: '3. Interactive Tools, Code & Active Recall',
    },
    {
      k: 'html5',
      sub: 'Live Two-Source Interference Simulator (Synced Theme)',
      c: 'Drag the phase slider to sweep smoothly from constructive reinforcement to complete destructive cancellation.',
      height: 290,
      t: `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<style>
  :root { --bg:#fafafc; --surface:#ffffff; --fg:#1e293b; --muted:#526074; --border:rgba(15,23,42,.12); --accent:#1d4ed8; --accent2:#065f46; }
  * { box-sizing:border-box; margin:0; padding:0; }
  body { background:var(--bg); color:var(--fg); font-family:system-ui,-apple-system,sans-serif; padding:16px; display:flex; flex-direction:column; gap:12px; }
  canvas { width:100%; height:170px; background:var(--surface); border:1px solid var(--border); border-radius:10px; display:block; }
  .row { display:flex; align-items:center; justify-content:space-between; gap:12px; font-size:12px; color:var(--muted); flex-wrap:wrap; }
  input[type=range] { flex:1; min-width:140px; accent-color:var(--accent); }
  strong { color:var(--fg); font-variant-numeric:tabular-nums; }
</style>
</head>
<body>
  <canvas id="c" width="600" height="170"></canvas>
  <div class="row">
    <label for="ph">Phase shift Δφ:</label>
    <input id="ph" type="range" min="0" max="360" value="60"/>
    <strong id="out">60° · A_res = 1.73A</strong>
  </div>
<script>
  const c = document.getElementById('c'), ctx = c.getContext('2d');
  const ph = document.getElementById('ph'), out = document.getElementById('out');
  let tokens = { fg:'#1e293b', muted:'#526074', border:'rgba(15,23,42,.12)', accent:'#1d4ed8', accent2:'#065f46' };
  function draw(){
    const deg = +ph.value, rad = deg * Math.PI / 180;
    const amp = 2 * Math.abs(Math.cos(rad/2));
    out.textContent = deg + '° · A_res = ' + amp.toFixed(2) + 'A';
    ctx.clearRect(0,0,c.width,c.height);
    const mid = c.height/2;
    ctx.strokeStyle = tokens.border; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0,mid); ctx.lineTo(c.width,mid); ctx.stroke();
    function curve(fn, color, w, dash){
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w; if(dash) ctx.setLineDash([5,4]);
      ctx.beginPath();
      for(let x=0;x<=c.width;x+=3){
        const t = x/c.width * Math.PI * 6;
        const y = mid - fn(t) * 32;
        if(x===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      ctx.stroke(); ctx.restore();
    }
    curve(t=>Math.sin(t), tokens.muted, 1.3, true);
    curve(t=>Math.sin(t+rad), tokens.accent2, 1.5, true);
    curve(t=>Math.sin(t)+Math.sin(t+rad), tokens.accent, 2.6, false);
  }
  window.addEventListener('message', e => {
    if (!e.data || e.data.type !== 'mr:theme') return;
    const { theme, tokens: nextTokens } = e.data;
    const root = document.documentElement;
    root.style.colorScheme = theme === 'dark' ? 'dark' : 'light';
    Object.entries(nextTokens || {}).forEach(([k, v]) => {
      if (k.startsWith('--') && typeof v === 'string') root.style.setProperty(k, v);
    });
    window.__MR_THEME__ = { theme, tokens: nextTokens };
    window.dispatchEvent(new CustomEvent('mr-theme-change', { detail: { theme, tokens: nextTokens } }));
    if (nextTokens) {
      tokens = nextTokens;
      draw();
    }
  });
  ph.addEventListener('input', draw);
  draw();
</script>
</body>
</html>`,
    },
    {
      k: 'code',
      sub: 'python :: Computing Resultant Amplitude',
      t: `import math

def resultant_amplitude(A: float, phase_rad: float) -> float:
    return 2 * A * abs(math.cos(phase_rad / 2))

for deg in (0, 90, 120, 180):
    print(f"Δφ={deg:3d}° -> {resultant_amplitude(1.0, math.radians(deg)):.3f} A")`,
      items: [
        'Δφ=  0° -> 2.000 A',
        'Δφ= 90° -> 1.414 A',
        'Δφ=120° -> 1.000 A',
        'Δφ=180° -> 0.000 A',
      ],
    },
    {
      k: 'diff',
      sub: 'Correcting a Common Phase-Shift Bug',
      items: [
        'amp = 2 * A * Math.cos(phase_deg / 2)',
        'amp = 2 * A * Math.abs(Math.cos(phase_rad / 2))',
      ],
      c: 'Convert degrees to radians and take the absolute value since amplitude is non-negative.',
    },
    {
      k: 'derivation',
      sub: 'Trigonometric Proof of Interference Envelope',
      pairs: [
        { key: 'y = A\\sin(kx-\\omega t) + A\\sin(kx-\\omega t+\\Delta\\phi)', value: 'Superposition of two equal-amplitude harmonic waves' },
        { key: '\\sin\\alpha + \\sin\\beta = 2\\cos\\!\\left(\\frac{\\alpha-\\beta}{2}\\right)\\sin\\!\\left(\\frac{\\alpha+\\beta}{2}\\right)', value: 'Sum-to-product trigonometric identity' },
        { key: 'y = \\left[2A\\cos\\!\\left(\\frac{\\Delta\\phi}{2}\\right)\\right]\\sin\\!\\left(kx-\\omega t+\\frac{\\Delta\\phi}{2}\\right)', value: 'Factor constant amplitude envelope from carrier oscillation' },
      ],
    },
    {
      k: 'timeline',
      sub: 'Historical Milestones in Wave Theory',
      pairs: [
        { key: '1678 · Christiaan Huygens', value: 'Proposed secondary wavelets explaining reflection and refraction' },
        { key: '1801 · Thomas Young', value: 'Demonstrated double-slit optical interference fringes' },
        { key: '1822 · Joseph Fourier', value: 'Showed any periodic waveform decomposes into harmonic sinusoids' },
      ],
    },
    {
      k: 'flow',
      sub: 'Acoustic Design Workflow',
      pairs: [
        { key: 'Measure Room Modes', value: 'Identify standing-wave peaks along length, width, and height' },
        { key: 'Compute Wavelengths', value: 'Map problem frequencies using $\\lambda = v / f$' },
        { key: 'Place Bass Traps', value: 'Position porous absorbers at pressure antinodes near corners' },
      ],
    },
    {
      k: 'steps',
      sub: 'Lab Procedure — Measuring Speed of Sound in a Tube',
      items: [
        'Fill a vertical resonance tube with water and lower the water column slightly.',
        'Hold a vibrating tuning fork of known frequency $f$ over the open end.',
        'Record the first ($L_1$) and second ($L_2$) resonance lengths.',
        'Compute $v = 2f(L_2 - L_1)$ to cancel out end-correction error.',
      ],
    },
    {
      k: 'leadin',
      sub: 'Key Boundary Rules',
      pairs: [
        { key: 'Open End', value: 'displacement antinode', meta: 'Pressure remains near atmospheric baseline' },
        { key: 'Closed End', value: 'displacement node', meta: 'Air molecules cannot penetrate the rigid wall' },
      ],
    },
    {
      k: 'oleadin',
      sub: 'Priority Checklist for Problem Solving',
      pairs: [
        { key: 'Check Coherence', value: 'step 1', meta: 'Sources must share a constant phase relation' },
        { key: 'Count Reflections', value: 'step 2', meta: 'Add $\\pi$ phase shift for each hard-boundary bounce' },
      ],
    },
    {
      k: 'tree',
      sub: 'Classification of Wave Phenomena',
      items: [
        'Waves',
        '├── Mechanical',
        '│   ├── Transverse (string, seismic S-wave)',
        '│   └── Longitudinal (sound, seismic P-wave)',
        '└── Electromagnetic',
        '    ├── Radio & Microwave',
        '    └── Visible & X-ray',
      ],
    },
    {
      k: 'kv',
      sub: 'Symbol Reference Table',
      pairs: [
        { key: '$k$ (wavenumber)', value: '$2\\pi / \\lambda$ (rad/m)' },
        { key: '$\\omega$ (angular frequency)', value: '$2\\pi f$ (rad/s)' },
        { key: '$v$ (phase speed)', value: '$\\omega / k = f\\lambda$ (m/s)' },
      ],
    },
    {
      k: 'dialogue',
      sub: 'Office Hours Check-In',
      pairs: [
        { key: 'Student', value: 'Wait—if energy is conserved, where does it go at a destructive node?' },
        { key: 'Instructor', value: 'Great question! Destructive cancellation at one point is always paired with *constructive* doubling nearby, so total integrated energy is strictly conserved.' },
      ],
    },
    {
      k: 'quadrant',
      sub: 'Interference Behavior Matrix',
      pairs: [
        { key: 'In Phase · Same Amplitude', value: 'Amplitude doubles ($2A$), intensity quadruples ($4I_0$).' },
        { key: 'Out of Phase · Same Amplitude', value: 'Complete cancellation ($0$) at the overlap point.' },
        { key: 'In Phase · Different Frequency', value: 'Periodic beat envelope moving between max and min.' },
        { key: 'Incoherent Sources', value: 'Intensities simply add linearly ($I_1 + I_2$).' },
      ],
    },
    {
      k: 'geo',
      sub: 'Euclidean Geometry of Double-Slit Path Difference',
      c: 'Right triangle approximation gives $\\Delta r = d\\sin\\theta$ for distant screens ($L \\gg d$).',
      p: {
        mode: 'euclidean',
        points: [
          { id: 'S1', label: 'S₁', x: 0, y: 1.5 },
          { id: 'S2', label: 'S₂', x: 0, y: -1.5 },
          { id: 'P', label: 'P', x: 8, y: 2.2 },
          { id: 'H', label: 'H', x: 1.6, y: -0.7 },
        ],
        segments: [
          { from: 'S1', to: 'S2', label: 'd' },
          { from: 'S1', to: 'P', label: 'r₁' },
          { from: 'S2', to: 'P', label: 'r₂' },
          { from: 'S1', to: 'H', dashed: true, label: '90°' },
        ],
        polygons: [{ vertices: ['S1', 'S2', 'H'], stroke: '#0f766e', fill: '#0f766e' }],
      },
    },
    {
      k: 'mermaid',
      sub: 'Signal Processing Chain',
      t: `flowchart LR
  Source[Coherent Source] -->|Split| Paths[Dual Paths]
  Paths -->|Δr| Combine[Superposition]
  Combine --> Fringes[Interference Pattern]`,
    },
    {
      k: 'smiles',
      sub: 'Reference Indicator Molecule (Caffeine)',
      t: 'CN1C=NC2=C1C(=O)N(C(=O)N2C)C',
      c: 'Demonstrates clean monospace fallback for chemical SMILES blocks.',
    },
    {
      k: 'abc',
      sub: 'Harmonic Series Motif (Middle C)',
      t: `X:1
T:Overtone Series
M:4/4
K:C
C G c e | g _b c'2 |`,
    },
    {
      k: 'activity',
      sub: 'Guided Activity — Acoustic Beat Detection',
      t: 'Play two pure sine tones at $261.6\\text{ Hz}$ and $265.6\\text{ Hz}$ simultaneously. Count the loudness swells over **5 seconds**—you should hear exactly **20 beats**, confirming $f_{\\text{beat}} = 4\\text{ Hz}$.',
    },
    {
      k: 'flashcard',
      sub: 'Active Recall Flashcards',
      pairs: [
        { key: 'What is the intensity ratio of a bright fringe to one slit alone ($I_{\\max}/I_0$)?', value: '**$4:1$**, because $I \\propto A^2$ and constructive amplitude doubles to $2A$.' },
        { key: 'How many nodes appear on the $n$-th harmonic of a string fixed at both ends?', value: '**$n + 1$ nodes** (including both fixed endpoints).' },
      ],
    },
    {
      k: 'reveal',
      sub: 'Pause & Check',
      pairs: [
        { key: 'If you double the tension $T$ of a fixed string, how does its fundamental frequency $f_1$ change?', value: 'Since $v = \\sqrt{T/\\mu}$ and $f_1 = v/(2L)$, doubling tension multiplies $f_1$ by **$\\sqrt{2} \\approx 1.414$**.' },
      ],
    },
    {
      k: 'accordion',
      sub: 'Frequently Asked Conceptual Questions',
      pairs: [
        { key: 'Why don’t two car headlights create visible interference fringes?', value: 'Thermal filaments emit **incoherent** light whose phase fluctuates randomly every few nanoseconds, washing out interference patterns.' },
        { key: 'Can longitudinal sound waves exhibit polarization?', value: 'No. Polarization requires transverse oscillation perpendicular to propagation direction.' },
      ],
    },
    {
      k: 'mcq',
      id: 's1-q-01',
      topic: 'Quick Check',
      diff: 'easy',
      stim: [
        { k: 'p', t: 'Two coherent waves of equal amplitude $A$ arrive at a point with a phase difference of $\\Delta\\phi = \\pi$. What is the resultant amplitude?' },
      ],
      opts: ['$2A$', '$\\sqrt{2}A$', '$A$', '$0$'],
      a: 3,
      expBlocks: [
        { k: 'p', t: 'Using $A_{\\text{res}} = 2A|\\cos(\\pi/2)| = 2A \\cdot 0 = 0$, the waves undergo complete destructive interference.' },
      ],
    },
    {
      k: 'custom_sensor_note',
      sub: 'Unknown Block Preservation Demo',
      t: 'This block uses an unrecognized kind (`custom_sensor_note`) to verify the reader never silently drops unknown JSON blocks.',
    },
  ],
  questions: [
    {
      id: 'q-01',
      topic: 'Superposition',
      diff: 'easy',
      stim: [
        { k: 'p', t: 'Two coherent waves of amplitude $A$ interfere constructively. If a single wave has intensity $I_0$, what is the peak intensity?' },
      ],
      opts: ['$I_0$', '$2I_0$', '$4I_0$', '$8I_0$'],
      a: 2,
      expBlocks: [
        { k: 'p', t: 'Constructive overlap doubles amplitude ($2A$), and intensity scales with amplitude squared: $I = (2A)^2 \\propto 4I_0$.' },
      ],
    },
    {
      id: 'q-02',
      topic: 'Interference Envelope',
      diff: 'medium',
      stim: [
        { k: 'p', t: 'What is the resultant amplitude when two equal waves ($A = 3\\text{ cm}$) meet with a phase difference of $\\Delta\\phi = \\frac{2\\pi}{3}$?' },
      ],
      opts: ['$0\\text{ cm}$', '$3\\text{ cm}$', '$4.5\\text{ cm}$', '$6\\text{ cm}$'],
      a: 1,
      expBlocks: [
        { k: 'p', t: '$A_{\\text{res}} = 2(3)\\cos(\\pi/3) = 6 \\times 0.5 = 3\\text{ cm}$.' },
      ],
    },
    {
      id: 'q-03',
      topic: 'Standing Waves',
      diff: 'easy',
      stim: [
        {
          k: 'table',
          headers: ['String Length $L$', 'Harmonic $n$', 'Wave Speed $v$'],
          rows: [['$1.2\\text{ m}$', '$3$', '$240\\text{ m/s}$']],
        },
        { k: 'p', t: 'Compute the frequency of the third harmonic shown in the table.' },
      ],
      opts: ['$100\\text{ Hz}$', '$200\\text{ Hz}$', '$300\\text{ Hz}$', '$400\\text{ Hz}$'],
      a: 2,
      expBlocks: [
        { k: 'p', t: '$f_n = \\frac{nv}{2L} = \\frac{3 \\times 240}{2 \\times 1.2} = \\frac{720}{2.4} = 300\\text{ Hz}$.' },
      ],
    },
    {
      id: 'q-04',
      topic: 'Acoustic Beats',
      diff: 'easy',
      stim: [
        { k: 'p', t: 'A tuning fork vibrates at $512\\text{ Hz}$. When played with a guitar string, $3$ beats per second are heard. Which frequencies are possible for the string?' },
      ],
      opts: ['$506$ or $518\\text{ Hz}$', '$509$ or $515\\text{ Hz}$', '$512$ or $515\\text{ Hz}$', '$256$ or $1024\\text{ Hz}$'],
      a: 1,
      expBlocks: [
        { k: 'p', t: 'Since $f_{\\text{beat}} = |f_1 - f_2| = 3\\text{ Hz}$, the string is either $512 - 3 = 509\\text{ Hz}$ or $512 + 3 = 515\\text{ Hz}$.' },
      ],
    },
    {
      id: 'q-05',
      topic: 'Boundary Phase Flip',
      diff: 'hard',
      stim: [
        { k: 'p', t: 'A thin soap film ($n = 1.33$) floats in air ($n = 1.00$). How many $\\pi$-radian phase inversions occur when light reflects off the front and back surfaces respectively?' },
      ],
      opts: ['Front: $0$, Back: $0$', 'Front: $\\pi$, Back: $0$', 'Front: $0$, Back: $\\pi$', 'Front: $\\pi$, Back: $\\pi$'],
      a: 1,
      expBlocks: [
        { k: 'p', t: 'Reflection from optically denser air→soap adds $\\pi$. Reflection from denser soap→air adds $0$.' },
      ],
    },
    {
      id: 'q-06',
      topic: 'Double-Slit Optics',
      diff: 'medium',
      stim: [
        { k: 'p', t: 'In a double-slit setup, doubling the slit separation $d$ while keeping $\\lambda$ and $L$ fixed will:' },
      ],
      opts: ['Double fringe spacing $\\Delta y$', 'Halve fringe spacing $\\Delta y$', 'Quadruple fringe spacing $\\Delta y$', 'Leave $\\Delta y$ unchanged'],
      a: 1,
      expBlocks: [
        { k: 'p', t: 'Fringe spacing $\\Delta y = \\lambda L / d$ is inversely proportional to slit separation $d$.' },
      ],
    },
    {
      id: 'q-07',
      topic: 'Energy Conservation',
      diff: 'medium',
      stim: [
        { k: 'p', t: 'When two coherent beams interfere destructively at a point on a screen, what happens to the missing electromagnetic energy?' },
      ],
      opts: ['It converts into heat inside the slits', 'It is redistributed to the constructive bright fringes', 'It reflects back into the laser cavity only', 'Energy is not conserved for waves'],
      a: 1,
      expBlocks: [
        { k: 'p', t: 'Interference spatially redistributes energy: minima fall to $0$ while maxima rise to $4I_0$, preserving the average intensity $2I_0$.' },
      ],
    },
    {
      id: 'q-08',
      topic: 'Closed Pipe Resonance',
      diff: 'medium',
      stim: [
        { k: 'p', t: 'A cylindrical pipe closed at one end supports only which subset of harmonics?' },
      ],
      opts: ['All integers ($1, 2, 3, 4, \\dots$)', 'Even harmonics only ($2, 4, 6, \\dots$)', 'Odd harmonics only ($1, 3, 5, \\dots$)', 'Prime harmonics only'],
      a: 2,
      expBlocks: [
        { k: 'p', t: 'A node at the closed end and an antinode at the open end requires $L = (2m-1)\\lambda/4$, allowing only odd integer multiples of $f_1$.' },
      ],
    },
    {
      id: 'q-09',
      topic: 'Standing Wave Nodes',
      diff: 'easy',
      stim: [
        { k: 'p', t: 'What is the spatial distance between two adjacent nodes on a standing wave of wavelength $\\lambda$?' },
      ],
      opts: ['$\\lambda / 4$', '$\\lambda / 2$', '$\\lambda$', '$2\\lambda$'],
      a: 1,
      expBlocks: [
        { k: 'p', t: 'One full wavelength contains two half-wavelength loops, so consecutive nodes are separated by $\\lambda / 2$.' },
      ],
    },
    {
      id: 'q-10',
      topic: 'String Tension',
      diff: 'hard',
      stim: [
        { k: 'p', t: 'To raise a guitar string’s pitch by one full octave (doubling its fundamental frequency $f_1$) without changing length or mass per unit length, the tension must be multiplied by:' },
      ],
      opts: ['$\\sqrt{2}$', '$2$', '$4$', '$8$'],
      a: 2,
      expBlocks: [
        { k: 'p', t: 'Because $f_1 \\propto v = \\sqrt{T/\\mu}$, doubling $f_1$ requires quadrupling tension: $\\sqrt{4} = 2$.' },
      ],
    },
  ],
};

/**
 * Raw Prompt Master format demonstrating nested root wrapping, d[] envelopes,
 * " :: " and " || " delimiters, stringified JSON for chart/plot, letter & text
 * answer keys, legacy inline MCQ inside Section 1, and stringified stim.
 */
export const RAW_PROMPT_MASTER_SAMPLE = {
  id: 'prompt-master-thermo-raw',
  title: 'Thermodynamics — Heat Engines & Entropy',
  subject: 'Physics · Thermal',
  author: 'Prompt Master Generator',
  estReadMins: 8,
  sections: {
    content: {
      blocks: [
        {
          k: 'lead',
          t: 'Overview',
          d: ['Heat engines convert thermal energy into mechanical work by operating cyclically between a hot reservoir $T_H$ and a cold reservoir $T_C$.'],
        },
        {
          k: 'h2',
          t: '1. Carnot Efficiency Limit',
          d: ['This d[] array is dropped on h2 normalization'],
        },
        {
          k: 'def',
          t: 'Definition — Carnot Cycle',
          d: [
            'The **Carnot cycle** consists of two reversible isothermal steps and two reversible adiabatic steps.',
            'No real engine operating between the same two temperatures can exceed its efficiency.',
          ],
        },
        {
          k: 'formula',
          t: 'Maximum Theoretical Efficiency',
          d: [
            '$$\\eta_{\\max} = 1 - \\frac{T_C}{T_H}$$',
            '$\\eta_{\\max}$ :: Dimensionless upper bound on efficiency :: ratio',
            '$T_C$ :: Absolute cold reservoir temperature :: K',
            '$T_H$ :: Absolute hot reservoir temperature :: K',
          ],
        },
        {
          k: 'exam_trap',
          t: 'Exam Trap — Always Use Kelvin',
          d: ['Substituting Celsius temperatures directly into $1 - T_C/T_H$ produces invalid answers and can even predict efficiencies above $100\\%$.'],
        },
        {
          k: 'table',
          t: 'Carnot Efficiency Across Temperature Ratios',
          d: [
            'Cold $T_C$ (K) || Hot $T_H$ (K) || Efficiency $\\eta_{\\max}$',
            '300 || 600 || 50.0%',
            '300 || 900 || 66.7%',
            '300 || 1200 || 75.0%',
          ],
        },
        {
          k: 'chart',
          t: 'Engine Efficiency Comparison :: Real vs. Carnot Upper Bound',
          p: JSON.stringify({
            chartType: 'bar',
            xAxisKey: 'engine',
            unit: '%',
            series: [
              { key: 'actual', label: 'Actual Thermal η' },
              { key: 'carnot', label: 'Carnot Ceiling' },
            ],
            data: [
              { engine: 'Steam', actual: 38, carnot: 62 },
              { engine: 'Diesel', actual: 42, carnot: 68 },
              { engine: 'Gas CCGT', actual: 60, carnot: 78 },
            ],
          }),
        },
        {
          k: 'plot',
          t: 'Isothermal Expansion Curve :: $P(V) = nRT/V$ at two temperatures',
          d: [
            '{"xDomain":[1,10],"yDomain":[0,12],"expressions":[{"fn":"10/x","label":"$T_H = 600$ K"},{"fn":"5/x","label":"$T_C = 300$ K"}]}',
          ],
        },
        {
          k: 'mcq',
          q: 'A Carnot engine operates between $T_H = 500\\text{ K}$ and $T_C = 300\\text{ K}$. What is its maximum efficiency?',
          o: ['20%', '40%', '60%', '80%'],
          a: 'B',
          exp: '$\\eta = 1 - 300/500 = 1 - 0.6 = 0.40 = 40\\%$.',
          diff: 'easy',
          topic: 'Carnot Efficiency',
        },
      ],
    },
    assessment: {
      mcqs: [
        {
          stim: '{"k":"p","t":"Which temperature scale MUST be used inside the Carnot efficiency equation?"}',
          opts: ['Celsius (°C)', 'Fahrenheit (°F)', 'Kelvin (K)', 'Rankine only'],
          a: 'Kelvin (K)',
          exp: 'Only absolute thermodynamic temperature scales anchored at absolute zero yield valid ratios.',
          diff: 'easy',
          topic: 'Temperature Scales',
        },
        {
          q: 'For an isolated spontaneous process, total entropy change $\\Delta S_{\\text{univ}}$ satisfies:',
          options: ['$\\Delta S < 0$', '$\\Delta S = 0$', '$\\Delta S > 0$', '$\\Delta S$ is undefined'],
          a: '2',
          exp: 'By the Second Law of Thermodynamics, irreversible spontaneous processes strictly increase total entropy.',
          diff: 'medium',
          topic: 'Second Law',
        },
        {
          q: 'Which cycle step exchanges zero heat with the surroundings ($Q = 0$)?',
          opts: ['Isothermal', 'Isobaric', 'Isochoric', 'Adiabatic'],
          a: 'D',
          exp: 'An adiabatic transformation is thermally insulated so $Q = 0$.',
          diff: 'easy',
          topic: 'Thermodynamic Processes',
        },
      ],
    },
  },
};
