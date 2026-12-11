import fs from "node:fs";
import path from "node:path";

const outDir = path.join(process.cwd(), "public", "mock-embryos");
fs.mkdirSync(outDir, { recursive: true });

function hmcDefs(id, tint = "#c8c2b4") {
  return `
  <defs>
    <radialGradient id="bg-${id}" cx="48%" cy="46%" r="62%">
      <stop offset="0%" stop-color="${tint}"/>
      <stop offset="58%" stop-color="#9b9588"/>
      <stop offset="88%" stop-color="#5e5a52"/>
      <stop offset="100%" stop-color="#2c2a26"/>
    </radialGradient>
    <radialGradient id="zp-ring-${id}" cx="42%" cy="38%" r="58%">
      <stop offset="0%" stop-color="#e7e3d8" stop-opacity="0.12"/>
      <stop offset="76%" stop-color="#cfc9bc" stop-opacity="0.22"/>
      <stop offset="88%" stop-color="#f2efe7" stop-opacity="0.58"/>
      <stop offset="94%" stop-color="#69655c" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#3c3a35" stop-opacity="0.88"/>
    </radialGradient>
    <radialGradient id="cell-hmc-${id}" cx="35%" cy="30%" r="68%">
      <stop offset="0%" stop-color="#f4f1ea" stop-opacity="0.95"/>
      <stop offset="45%" stop-color="#c6c0b2" stop-opacity="0.88"/>
      <stop offset="82%" stop-color="#7c776c" stop-opacity="0.92"/>
      <stop offset="100%" stop-color="#47443d" stop-opacity="0.96"/>
    </radialGradient>
    <radialGradient id="cavity-${id}" cx="52%" cy="48%" r="55%">
      <stop offset="0%" stop-color="#dfdbd0" stop-opacity="0.45"/>
      <stop offset="72%" stop-color="#b5afa1" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="#6b675e" stop-opacity="0.55"/>
    </radialGradient>
    <radialGradient id="icm-grad-${id}" cx="36%" cy="32%" r="68%">
      <stop offset="0%" stop-color="#e9e4d9" stop-opacity="0.96"/>
      <stop offset="55%" stop-color="#a8a193" stop-opacity="0.94"/>
      <stop offset="100%" stop-color="#524e46" stop-opacity="0.96"/>
    </radialGradient>
    <filter id="grain-${id}" x="0%" y="0%" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="3" stitchTiles="stitch" result="noise"/>
      <feColorMatrix type="saturate" values="0" in="noise" result="grayNoise"/>
      <feComponentTransfer in="grayNoise" result="faintNoise">
        <feFuncA type="linear" slope="0.08"/>
      </feComponentTransfer>
      <feComposite in="faintNoise" in2="SourceGraphic" operator="over"/>
    </filter>
    <filter id="soft-${id}" x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur stdDeviation="1.4"/>
    </filter>
  </defs>`;
}

function wrapSvg(id, body, scaleLabel = "100 µm", tint = "#c8c2b4") {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  ${hmcDefs(id, tint)}
  <rect width="600" height="600" fill="url(#bg-${id})"/>
  <g filter="url(#grain-${id})">
    ${body}
  </g>
  <!-- Subtle optical reticle & scale bar (non-PHI) -->
  <g opacity="0.55" stroke="#22201c" fill="#22201c">
    <line x1="468" y1="560" x2="558" y2="560" stroke-width="2.5"/>
    <line x1="468" y1="554" x2="468" y2="566" stroke-width="2"/>
    <line x1="558" y1="554" x2="558" y2="566" stroke-width="2"/>
    <text x="513" y="548" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13" stroke="none">${scaleLabel}</text>
  </g>
</svg>`;
}

function renderCell(id, cx, cy, r, opts = {}) {
  const nuc = opts.nucleus !== false
    ? `<circle cx="${cx - r * 0.14}" cy="${cy - r * 0.12}" r="${r * 0.25}" fill="#ebe7dc" fill-opacity="0.45" stroke="#6c675d" stroke-width="1"/>`
    : "";
  const multiNuc = opts.multinuc
    ? `<circle cx="${cx + r * 0.18}" cy="${cy + r * 0.12}" r="${r * 0.2}" fill="#e6e2d6" fill-opacity="0.42" stroke="#635f56" stroke-width="1"/>`
    : "";
  const vacuole = opts.vacuole
    ? `<circle cx="${cx + r * 0.22}" cy="${cy - r * 0.16}" r="${r * 0.24}" fill="#535048" fill-opacity="0.65" stroke="#f0ede4" stroke-width="1.2"/>`
    : "";
  return `
  <g>
    <circle cx="${cx + 3}" cy="${cy + 3}" r="${r}" fill="#3a3730" fill-opacity="0.28" filter="url(#soft-${id})"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#cell-hmc-${id})" stroke="#58544b" stroke-width="1.6"/>
    ${nuc}${multiNuc}${vacuole}
  </g>`;
}

function renderFragments(id, frags) {
  return frags
    .map(
      ([x, y, r]) =>
        `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#cell-hmc-${id})" stroke="#5b574e" stroke-width="1" opacity="0.88"/>`
    )
    .join("\n");
}

function renderTeRing(id, cx, cy, rx, ry, count, cellRadius, irregularity = 0, gapAngle = null) {
  const cells = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    if (gapAngle !== null && Math.abs(Math.atan2(Math.sin(angle - gapAngle), Math.cos(angle - gapAngle))) < 0.28) {
      continue;
    }
    const jitter = irregularity ? Math.sin(i * 4.7) * irregularity : 0;
    const x = cx + Math.cos(angle) * (rx + jitter);
    const y = cy + Math.sin(angle) * (ry + jitter);
    const deg = (angle * 180) / Math.PI + 90;
    const w = cellRadius * (1.35 + (irregularity ? Math.cos(i * 3.1) * 0.25 : 0));
    const h = cellRadius * 0.72;
    cells.push(
      `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${w.toFixed(1)}" ry="${h.toFixed(1)}" transform="rotate(${deg.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="url(#cell-hmc-${id})" stroke="#545047" stroke-width="1.3" opacity="0.92"/>`
    );
  }
  return cells.join("\n");
}

function renderIcmCluster(id, cx, cy, cells) {
  return cells
    .map(
      ([dx, dy, r]) =>
        `<circle cx="${cx + dx}" cy="${cy + dy}" r="${r}" fill="url(#icm-grad-${id})" stroke="#4c4840" stroke-width="1.2" opacity="0.95"/>`
    )
    .join("\n");
}

const files = {
  // Case 1: Day 3, 8-cell, even, <10% fragmentation (Low disagreement)
  "case-01-d3-8cell-clean.svg": wrapSvg(
    "c1",
    `
    <circle cx="300" cy="300" r="196" fill="url(#zp-ring-c1)" stroke="#555249" stroke-width="2.5"/>
    <circle cx="300" cy="300" r="164" fill="#b7b1a3" fill-opacity="0.35" stroke="#7d786d" stroke-width="1.5"/>
    ${renderCell("c1", 256, 250, 52)}
    ${renderCell("c1", 342, 248, 51)}
    ${renderCell("c1", 242, 336, 52)}
    ${renderCell("c1", 336, 344, 50)}
    ${renderCell("c1", 298, 212, 48)}
    ${renderCell("c1", 218, 290, 49)}
    ${renderCell("c1", 374, 296, 48)}
    ${renderCell("c1", 296, 304, 50)}
    ${renderFragments("c1", [[362, 368, 9], [374, 358, 6], [244, 210, 7]])}
    `
  ),

  // Case 2: Day 3, 7-cell, uneven symmetry, 10-25% fragmentation, small vacuole (Medium disagreement)
  "case-02-d3-7cell-frag.svg": wrapSvg(
    "c2",
    `
    <circle cx="300" cy="300" r="196" fill="url(#zp-ring-c2)" stroke="#555249" stroke-width="2.5"/>
    <circle cx="300" cy="300" r="164" fill="#b4aea0" fill-opacity="0.38" stroke="#787368" stroke-width="1.5"/>
    ${renderCell("c2", 250, 246, 58)}
    ${renderCell("c2", 344, 252, 44, { vacuole: true })}
    ${renderCell("c2", 236, 342, 50)}
    ${renderCell("c2", 326, 356, 40)}
    ${renderCell("c2", 306, 206, 42)}
    ${renderCell("c2", 376, 304, 36)}
    ${renderCell("c2", 294, 300, 47)}
    ${renderFragments("c2", [
      [352, 346, 13], [368, 338, 11], [344, 326, 10], [382, 334, 9],
      [274, 376, 12], [292, 384, 10], [260, 388, 8], [312, 378, 9],
      [216, 286, 11], [206, 298, 8]
    ])}
    `,
    "100 µm",
    "#c4beb0"
  ),

  // Case 3: Longitudinal Series A - Day 3 (8-cell starting compaction, <10% frag)
  "case-03-d3-seriesA-day3.svg": wrapSvg(
    "c3",
    `
    <circle cx="300" cy="300" r="196" fill="url(#zp-ring-c3)" stroke="#535048" stroke-width="2.5"/>
    <circle cx="300" cy="300" r="164" fill="#b7b1a3" fill-opacity="0.35" stroke="#7d786d" stroke-width="1.5"/>
    ${renderCell("c3", 262, 256, 54)}
    ${renderCell("c3", 336, 258, 53)}
    ${renderCell("c3", 254, 332, 53)}
    ${renderCell("c3", 332, 336, 52)}
    ${renderCell("c3", 298, 224, 50)}
    ${renderCell("c3", 230, 294, 49)}
    ${renderCell("c3", 364, 298, 49)}
    ${renderCell("c3", 298, 298, 51)}
    ${renderFragments("c3", [[372, 232, 7], [228, 362, 8]])}
    `,
    "100 µm",
    "#cac4b7"
  ),

  // Case 4: Longitudinal Series A - Day 5 (Expanded Blastocyst 4AA)
  "case-04-d5-seriesA-day5.svg": wrapSvg(
    "c4",
    `
    <!-- Thinned Zona Pellucida -->
    <circle cx="300" cy="300" r="222" fill="url(#zp-ring-c4)" stroke="#4f4c44" stroke-width="2.2"/>
    <circle cx="300" cy="300" r="206" fill="url(#cavity-c4)" stroke="#68645b" stroke-width="1.5"/>
    <!-- Cohesive Grade A Trophectoderm -->
    ${renderTeRing("c4", 300, 300, 192, 192, 34, 15, 1.5)}
    <!-- Tightly packed prominent Grade A ICM at 8 o'clock -->
    <ellipse cx="222" cy="322" rx="54" ry="44" fill="#6d685e" fill-opacity="0.38" filter="url(#soft-c4)"/>
    ${renderIcmCluster("c4", 220, 322, [
      [-22, -16, 18], [-4, -22, 19], [16, -16, 17],
      [-28, 4, 19], [-8, 0, 21], [14, 2, 19], [28, -4, 15],
      [-18, 20, 18], [2, 20, 18], [18, 16, 16], [-4, -6, 16]
    ])}
    `,
    "100 µm",
    "#ccc6b9"
  ),

  // Case 5: Longitudinal Series B - Day 3 (6-cell delayed, uneven, 10-25% frag, multinuc)
  "case-05-d3-seriesB-day3.svg": wrapSvg(
    "c5",
    `
    <circle cx="300" cy="300" r="196" fill="url(#zp-ring-c5)" stroke="#555249" stroke-width="2.5"/>
    <circle cx="300" cy="300" r="164" fill="#b4aea0" fill-opacity="0.4" stroke="#787368" stroke-width="1.5"/>
    ${renderCell("c5", 252, 256, 62, { multinuc: true })}
    ${renderCell("c5", 346, 260, 50)}
    ${renderCell("c5", 268, 348, 52)}
    ${renderCell("c5", 352, 342, 42)}
    ${renderCell("c5", 306, 212, 40)}
    ${renderCell("c5", 220, 316, 38)}
    ${renderFragments("c5", [
      [310, 302, 14], [326, 312, 12], [296, 318, 11], [386, 298, 13],
      [394, 314, 10], [378, 322, 9], [234, 216, 11], [248, 204, 9],
      [316, 382, 12], [332, 388, 9], [298, 392, 10]
    ])}
    `,
    "100 µm",
    "#c2bcb0"
  ),

  // Case 6: Longitudinal Series B - Day 5 (Full Blastocyst 3BC with excluded debris - High Disagreement)
  "case-06-d5-seriesB-day5.svg": wrapSvg(
    "c6",
    `
    <circle cx="300" cy="300" r="200" fill="url(#zp-ring-c6)" stroke="#524f47" stroke-width="2.6"/>
    <circle cx="300" cy="300" r="172" fill="url(#cavity-c6)" stroke="#6e695f" stroke-width="1.5"/>
    <!-- Sparse uneven Grade C TE -->
    ${renderTeRing("c6", 300, 300, 158, 156, 15, 22, 6)}
    <!-- Loose small Grade B/C ICM -->
    ${renderIcmCluster("c6", 242, 258, [
      [-14, -8, 17], [8, -12, 16], [-4, 12, 18], [16, 8, 15], [-20, 10, 14]
    ])}
    <!-- Excluded dark blastomere/fragments in perivitelline space -->
    ${renderFragments("c6", [[436, 342, 18], [446, 318, 12], [428, 366, 11], [156, 356, 14]])}
    `,
    "100 µm",
    "#bfb9ab"
  ),

  // Case 7: Day 5 Blastocyst 4BB (Medium disagreement: 4AB vs 4BB vs 4BA)
  "case-07-d5-blast-4bb.svg": wrapSvg(
    "c7",
    `
    <circle cx="300" cy="300" r="218" fill="url(#zp-ring-c7)" stroke="#4f4c44" stroke-width="2.2"/>
    <circle cx="300" cy="300" r="200" fill="url(#cavity-c7)" stroke="#6a655c" stroke-width="1.5"/>
    <!-- Moderate density Grade B TE -->
    ${renderTeRing("c7", 300, 300, 186, 186, 23, 18, 3.5)}
    <!-- Moderately compacted Grade B ICM -->
    <ellipse cx="352" cy="242" rx="44" ry="38" fill="#6f6a60" fill-opacity="0.3" filter="url(#soft-c7)"/>
    ${renderIcmCluster("c7", 352, 242, [
      [-18, -10, 17], [2, -16, 18], [20, -6, 16],
      [-16, 12, 18], [4, 10, 19], [22, 14, 15], [0, -2, 15]
    ])}
    `,
    "100 µm",
    "#c9c3b6"
  ),

  // Case 8: Day 5/6 Hatching Blastocyst 5AA (Low disagreement)
  "case-08-d5-blast-5aa-hatching.svg": wrapSvg(
    "c8",
    `
    <!-- Main ZP with breach at 2 o'clock -->
    <circle cx="272" cy="316" r="196" fill="url(#zp-ring-c8)" stroke="#4f4c44" stroke-width="2.1"/>
    <circle cx="272" cy="316" r="182" fill="url(#cavity-c8)" stroke="#676359" stroke-width="1.4"/>
    <!-- Herniating hatching lobe -->
    <ellipse cx="436" cy="196" rx="76" ry="64" transform="rotate(-34 436 196)" fill="url(#cavity-c8)" stroke="#5b574e" stroke-width="1.6"/>
    ${renderTeRing("c8", 434, 198, 66, 56, 14, 13, 1.5, 2.4)}
    <!-- Main cohesive TE ring with gap at breach -->
    ${renderTeRing("c8", 272, 316, 169, 169, 32, 14, 1.4, -0.62)}
    <!-- Dense cohesive Grade A ICM -->
    <ellipse cx="204" cy="364" rx="50" ry="42" fill="#656056" fill-opacity="0.38" filter="url(#soft-c8)"/>
    ${renderIcmCluster("c8", 204, 364, [
      [-20, -14, 18], [-2, -20, 18], [16, -14, 17],
      [-24, 6, 18], [-6, 2, 20], [14, 4, 18], [26, -2, 14],
      [-14, 20, 17], [4, 18, 17], [18, 16, 15]
    ])}
    `,
    "100 µm",
    "#cdc7ba"
  ),

  // Case 9: Day 5 Early Blastocyst (Exp 2, cavity ~55%, thick ZP - High Disagreement)
  "case-09-d5-blast-2bb-early.svg": wrapSvg(
    "c9",
    `
    <!-- Thick unthinned ZP -->
    <circle cx="300" cy="300" r="198" fill="url(#zp-ring-c9)" stroke="#504d45" stroke-width="2.8"/>
    <circle cx="300" cy="300" r="162" fill="#b7b1a3" fill-opacity="0.45" stroke="#6f6a60" stroke-width="1.6"/>
    <!-- Blastocoel cavity occupying ~55% on right half -->
    <ellipse cx="348" cy="304" rx="92" ry="112" fill="url(#cavity-c9)" stroke="#7b766c" stroke-width="1.4"/>
    <!-- Thick outer trophectoderm rim -->
    ${renderTeRing("c9", 300, 300, 148, 148, 22, 18, 3)}
    <!-- Large still-compacting inner cell region on left -->
    ${renderIcmCluster("c9", 232, 296, [
      [-28, -46, 24], [-6, -54, 24], [18, -36, 22],
      [-34, -14, 26], [-8, -16, 25], [18, -6, 23],
      [-30, 22, 25], [-6, 24, 24], [16, 28, 22],
      [-18, 52, 23], [8, 52, 21]
    ])}
    `,
    "100 µm",
    "#c5bfb2"
  ),

  // Case 10: Day 6 Expanded Blastocyst 4CB with focal TE vacuole & sparse ICM (High Disagreement)
  "case-10-d6-blast-4cb-vacuole.svg": wrapSvg(
    "c10",
    `
    <circle cx="300" cy="300" r="222" fill="url(#zp-ring-c10)" stroke="#4e4b43" stroke-width="2.1"/>
    <circle cx="300" cy="300" r="206" fill="url(#cavity-c10)" stroke="#68635a" stroke-width="1.4"/>
    <!-- Moderate/uneven Grade B/C TE -->
    ${renderTeRing("c10", 300, 300, 192, 192, 20, 19, 5)}
    <!-- Focal dark TE vacuole at 4 o'clock -->
    <circle cx="428" cy="402" r="24" fill="#46433c" fill-opacity="0.72" stroke="#f0ede4" stroke-width="2"/>
    <circle cx="422" cy="396" r="8" fill="#dad5c8" fill-opacity="0.35"/>
    <!-- Very sparse disorganized Grade C ICM -->
    ${renderIcmCluster("c10", 218, 232, [
      [-14, -6, 15], [10, -14, 14], [4, 14, 15], [-20, 16, 13]
    ])}
    <!-- Minor necrotic dark foci -->
    <circle cx="294" cy="462" r="9" fill="#3d3a33" fill-opacity="0.8"/>
    <circle cx="312" cy="454" r="7" fill="#454139" fill-opacity="0.75"/>
    `,
    "100 µm",
    "#c1bbb0"
  ),
};

for (const [name, svg] of Object.entries(files)) {
  fs.writeFileSync(path.join(outDir, name), svg, "utf8");
}

console.log(`Generated ${Object.keys(files).length} mock embryo microscopy SVG images in ${outDir}`);
