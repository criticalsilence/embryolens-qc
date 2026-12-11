import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  console.log("Seeding EmbryoLens QC database...");

  // Clear existing data for idempotent re-seed
  await prisma.grade.deleteMany();
  await prisma.embryoCase.deleteMany();
  await prisma.atlasStage.deleteMany();
  await prisma.user.deleteMany();

  const demoPasswordHash = hashPassword("embryolens2026");
  const now = new Date();

  // 1. Seed Users (3 demo-switchable accounts + 5 peer embryologists for realistic consensus)
  const usersData = [
    {
      id: "usr-ayse",
      email: "dr.ayse@embryolens.demo",
      name: "Dr. Ayşe Kaya",
      passwordHash: demoPasswordHash,
      role: "Embryologist",
      experienceTier: "5-10y",
      researchConsentAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 12),
    },
    {
      id: "usr-admin",
      email: "admin@embryolens.demo",
      name: "Doç. Dr. Mehmet Demir",
      passwordHash: demoPasswordHash,
      role: "LabAdmin",
      experienceTier: "10+y",
      researchConsentAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 30),
    },
    {
      id: "usr-selin",
      email: "selin@embryolens.demo",
      name: "Selin Yılmaz",
      passwordHash: demoPasswordHash,
      role: "Embryologist",
      experienceTier: "<2y",
      researchConsentAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 5),
    },
    {
      id: "usr-peer1",
      email: "elena.rossi@embryolens.demo",
      name: "Dr. Elena Rossi",
      passwordHash: demoPasswordHash,
      role: "Embryologist",
      experienceTier: "10+y",
      researchConsentAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 25),
    },
    {
      id: "usr-peer2",
      email: "kenji.sato@embryolens.demo",
      name: "Dr. Kenji Sato",
      passwordHash: demoPasswordHash,
      role: "Embryologist",
      experienceTier: "5-10y",
      researchConsentAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 20),
    },
    {
      id: "usr-peer3",
      email: "zeynep.arslan@embryolens.demo",
      name: "Dr. Zeynep Arslan",
      passwordHash: demoPasswordHash,
      role: "Embryologist",
      experienceTier: "2-5y",
      researchConsentAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 18),
    },
    {
      id: "usr-peer4",
      email: "marcus.lind@embryolens.demo",
      name: "Dr. Marcus Lind",
      passwordHash: demoPasswordHash,
      role: "Embryologist",
      experienceTier: "5-10y",
      researchConsentAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 15),
    },
    {
      id: "usr-peer5",
      email: "deniz.ozturk@embryolens.demo",
      name: "Dr. Deniz Öztürk",
      passwordHash: demoPasswordHash,
      role: "Embryologist",
      experienceTier: "2-5y",
      researchConsentAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 10),
    },
  ];

  for (const u of usersData) {
    await prisma.user.create({ data: u });
  }

  // 2. Seed 10 Realistic IVF Cases (Day 3, Day 5/6, and 2 Longitudinal Day 3 -> Day 5 series)
  const casesData = [
    {
      id: "case-01",
      seriesGroupId: null,
      stageType: "DAY3_CLEAVAGE",
      dayPostFertilization: 3,
      imageUrl: "/mock-embryos/case-01-d3-8cell-clean.svg",
      privacyVerified: true,
      metadataJson: JSON.stringify({
        caseCode: "QC-D3-001",
        hpi: 68,
        maternalAgeBracket: "<35",
        imagingModality: "Hoffman Modulation Contrast (400x)",
        atlasStageKey: "cleavage_day3",
      }),
      educationalNoteTr:
        "Klasik 68. saat (3. gün) 8 hücreli klivaj embriyosu: simetrik blastomerler ve <%10 minimal fragmantasyon, embriyonik genom aktivasyonu (EGA) ile uyumlu düzenli bölünme kinetiğini yansıtır. Gözlemciler arası uyumun yüksek olduğu kalibrasyon referans vakasıdır.",
      educationalNoteEn:
        "Classic 68 hpi Day 3 8-cell cleavage embryo: even blastomeres and <10% minimal fragmentation reflect synchronized cleavage kinetics aligned with embryonic genome activation (EGA). Serves as a high-agreement calibration anchor.",
      uploadedById: "usr-admin",
      active: true,
    },
    {
      id: "case-02",
      seriesGroupId: null,
      stageType: "DAY3_CLEAVAGE",
      dayPostFertilization: 3,
      imageUrl: "/mock-embryos/case-02-d3-7cell-frag.svg",
      privacyVerified: true,
      metadataJson: JSON.stringify({
        caseCode: "QC-D3-002",
        hpi: 70,
        maternalAgeBracket: "35-39",
        imagingModality: "Hoffman Modulation Contrast (400x)",
        atlasStageKey: "cleavage_day3",
      }),
      educationalNoteTr:
        "7 hücreli asimetrik klivaj ve lokalize %10–25 fragmantasyon + küçük sitoplazmik vakuol örneği. Tek bir odak düzleminde hücre sayısı (7 vs 8) ve fragmantasyon yüzdesi sınır değerlerde olduğundan orta düzey gözlemci belirsizliği beklenir.",
      educationalNoteEn:
        "7-cell uneven cleavage with localized 10–25% fragmentation and a small cytoplasmic vacuole. Single focal-plane ambiguity around cell count (7 vs 8) and borderline fragmentation typically drives medium inter-observer uncertainty.",
      uploadedById: "usr-admin",
      active: true,
    },
    {
      id: "case-03",
      seriesGroupId: "SER-2026-A",
      stageType: "LONGITUDINAL_SERIES",
      dayPostFertilization: 3,
      imageUrl: "/mock-embryos/case-03-d3-seriesA-day3.svg",
      privacyVerified: true,
      metadataJson: JSON.stringify({
        caseCode: "QC-SER-A-D3",
        hpi: 67,
        maternalAgeBracket: "<35",
        imagingModality: "Time-Lapse Frame (Day 3)",
        seriesLabel: "Trajectory A (Day 3 → Day 5)",
        atlasStageKey: "cleavage_day3",
      }),
      educationalNoteTr:
        "Boyuna Seri A (3. Gün): Hücreler arası temas yüzeyi artmaya başlamış, erken kompaksiyon öncüsü 8 hücreli embriyo. 5. gün kavitasyon ve ekspansiyon yörüngesiyle birlikte değerlendirilmesi temporal (T1) gelişim modellemesine örnektir.",
      educationalNoteEn:
        "Longitudinal Series A (Day 3): 8-cell embryo with increasing cell-cell contact heralding early compaction. Pairing this timepoint with Day 5 cavitation illustrates non-invasive T1 temporal trajectory modeling.",
      uploadedById: "usr-admin",
      active: true,
    },
    {
      id: "case-04",
      seriesGroupId: "SER-2026-A",
      stageType: "LONGITUDINAL_SERIES",
      dayPostFertilization: 5,
      imageUrl: "/mock-embryos/case-04-d5-seriesA-day5.svg",
      privacyVerified: true,
      metadataJson: JSON.stringify({
        caseCode: "QC-SER-A-D5",
        hpi: 116,
        maternalAgeBracket: "<35",
        imagingModality: "Time-Lapse Frame (Day 5)",
        seriesLabel: "Trajectory A (Day 3 → Day 5)",
        atlasStageKey: "expanded_blastocyst",
      }),
      educationalNoteTr:
        "Boyuna Seri A (5. Gün): İncelmiş zona pellusida, sıkı paketlenmiş belirgin ICM ve kohezif çok hücreli TE tabakası (4AA konsensüsü). Bu aşamada ICM içinde NANOG+ epiblast ve GATA6+ primitif endoderm ayrışması aktifleşir.",
      educationalNoteEn:
        "Longitudinal Series A (Day 5): Thinned zona pellucida, tightly packed prominent ICM, and cohesive cobblestone TE epithelium (4AA consensus). At this stage, NANOG+ epiblast and GATA6+ primitive endoderm segregation matures within the ICM.",
      uploadedById: "usr-admin",
      active: true,
    },
    {
      id: "case-05",
      seriesGroupId: "SER-2026-B",
      stageType: "LONGITUDINAL_SERIES",
      dayPostFertilization: 3,
      imageUrl: "/mock-embryos/case-05-d3-seriesB-day3.svg",
      privacyVerified: true,
      metadataJson: JSON.stringify({
        caseCode: "QC-SER-B-D3",
        hpi: 71,
        maternalAgeBracket: "35-39",
        imagingModality: "Time-Lapse Frame (Day 3)",
        seriesLabel: "Trajectory B (Day 3 → Day 5)",
        atlasStageKey: "cleavage_day3",
      }),
      educationalNoteTr:
        "Boyuna Seri B (3. Gün): 71. saatte 6 hücreli gecikmiş klivaj, belirgin boyut asimetrisi ve bir büyük blastomerde şüpheli multinükleasyon görünümü. Yüksek belirsizlik vakası: gözlemciler fragmantasyon ve arest riski işaretlerinde ayrışabilir.",
      educationalNoteEn:
        "Longitudinal Series B (Day 3): Delayed 6-cell cleavage at 71 hpi with pronounced blastomere asymmetry and suspected multinucleation in a large blastomere. High-uncertainty case where graders diverge on fragmentation thresholds and arrest risk flags.",
      uploadedById: "usr-admin",
      active: true,
    },
    {
      id: "case-06",
      seriesGroupId: "SER-2026-B",
      stageType: "LONGITUDINAL_SERIES",
      dayPostFertilization: 5,
      imageUrl: "/mock-embryos/case-06-d5-seriesB-day5.svg",
      privacyVerified: true,
      metadataJson: JSON.stringify({
        caseCode: "QC-SER-B-D5",
        hpi: 118,
        maternalAgeBracket: "35-39",
        imagingModality: "Time-Lapse Frame (Day 5)",
        seriesLabel: "Trajectory B (Day 3 → Day 5)",
        atlasStageKey: "early_blastocyst",
      }),
      educationalNoteTr:
        "Boyuna Seri B (5. Gün): Perivitellin aralıkta dışlanmış blastomer/fragmanlarla birlikte tam blastokist (3BC / 3CC sınırında). Dışlanmış hücrelerin varlığı ve seyrek TE nedeniyle gözlemciler arası entropi yüksek seyreder; tek bir 'mutlak skor' yerine dağılımı görmek kritik önemdedir.",
      educationalNoteEn:
        "Longitudinal Series B (Day 5): Full blastocyst (borderline 3BC / 3CC) with excluded blastomeres/debris in the perivitelline space. Sparse uneven TE and small loose ICM produce high inter-observer entropy—highlighting why uncertainty distributions outperform single point scores.",
      uploadedById: "usr-admin",
      active: true,
    },
    {
      id: "case-07",
      seriesGroupId: null,
      stageType: "DAY5_6_BLASTOCYST",
      dayPostFertilization: 5,
      imageUrl: "/mock-embryos/case-07-d5-blast-4bb.svg",
      privacyVerified: true,
      metadataJson: JSON.stringify({
        caseCode: "QC-D5-007",
        hpi: 115,
        maternalAgeBracket: "<35",
        imagingModality: "Hoffman Modulation Contrast (400x)",
        atlasStageKey: "expanded_blastocyst",
      }),
      educationalNoteTr:
        "Ekspande blastokist (4BB çevresi): ICM sıkılığı A/B sınırında, TE yoğunluğu ise B/A sınırında olduğundan laboratuvarlar arası en sık kalibrasyon kaymasının görüldüğü 'gri bölge' morfolojisidir.",
      educationalNoteEn:
        "Expanded blastocyst (~4BB): Sits squarely in the classic A/B borderline zone for both ICM compaction and TE epithelial density—the most frequent source of inter-lab calibration drift in routine IVF QC.",
      uploadedById: "usr-admin",
      active: true,
    },
    {
      id: "case-08",
      seriesGroupId: null,
      stageType: "DAY5_6_BLASTOCYST",
      dayPostFertilization: 5,
      imageUrl: "/mock-embryos/case-08-d5-blast-5aa-hatching.svg",
      privacyVerified: true,
      metadataJson: JSON.stringify({
        caseCode: "QC-D5-008",
        hpi: 122,
        maternalAgeBracket: "<35",
        imagingModality: "Hoffman Modulation Contrast (400x)",
        atlasStageKey: "hatching_blastocyst",
      }),
      educationalNoteTr:
        "Hatching (tomurcuklanan) blastokist (5AA): Zona pellusidadaki açıklıktan trofektoderm herniasyonu belirgindir. Polar TE aktivitesi ve yüksek hidrostatik blastosöl basıncı hatching mekanizmasını yönlendirir.",
      educationalNoteEn:
        "Hatching blastocyst (5AA): Distinct trophectoderm herniation through the thinned zona breach. Polar TE remodeling and hydrostatic blastocoel pressure drive zona escape; high consensus across graders.",
      uploadedById: "usr-admin",
      active: true,
    },
    {
      id: "case-09",
      seriesGroupId: null,
      stageType: "DAY5_6_BLASTOCYST",
      dayPostFertilization: 5,
      imageUrl: "/mock-embryos/case-09-d5-blast-2bb-early.svg",
      privacyVerified: true,
      metadataJson: JSON.stringify({
        caseCode: "QC-D5-009",
        hpi: 112,
        maternalAgeBracket: "35-39",
        imagingModality: "Hoffman Modulation Contrast (400x)",
        atlasStageKey: "early_blastocyst",
      }),
      educationalNoteTr:
        "Erken blastokist (Evre 2 vs 3 sınırı): Blastosöl boşluğu embriyo hacminin yaklaşık yarısını doldurmuş ancak zona incelmemiştir. Erken evrede ICM/TE sınırları henüz olgunlaşmadığı için yüksek gözlemci belirsizliği tipiktir.",
      educationalNoteEn:
        "Early blastocyst (Expansion 2 vs 3 boundary): Blastocoel occupies ~55% of embryo volume with an unthinned zona. Because ICM vs TE boundaries are still maturing during early cavitation, high inter-observer variance is biologically expected.",
      uploadedById: "usr-admin",
      active: true,
    },
    {
      id: "case-10",
      seriesGroupId: null,
      stageType: "DAY5_6_BLASTOCYST",
      dayPostFertilization: 6,
      imageUrl: "/mock-embryos/case-10-d6-blast-4cb-vacuole.svg",
      privacyVerified: true,
      metadataJson: JSON.stringify({
        caseCode: "QC-D6-010",
        hpi: 136,
        maternalAgeBracket: "40+",
        imagingModality: "Hoffman Modulation Contrast (400x)",
        atlasStageKey: "expanded_blastocyst",
      }),
      educationalNoteTr:
        "6. Gün ekspande blastokist (4CB / 4CC): Seyrek ve dağınık ICM yanında saat 4 hizasında belirgin koyu TE vakuolü ve küçük nekrotik odaklar gözlenir. Vakuol işaretlemesi ve ICM B/C ayrımı için güçlü bir QC eğitim vakasıdır.",
      educationalNoteEn:
        "Day 6 expanded blastocyst (4CB / 4CC): Features a very sparse disorganized ICM alongside a prominent focal TE vacuole at 4 o'clock and minor dark foci. Ideal QC training case for vacuole flagging and ICM B vs C calibration.",
      uploadedById: "usr-admin",
      active: true,
    },
  ];

  for (const c of casesData) {
    await prisma.embryoCase.create({ data: c });
  }

  // 3. Seed 60+ Realistic Peer Grades across the 10 cases (+ 4 starter grades for Dr. Ayşe so her dashboard is alive while leaving 6 ungraded!)
  type SeedGrade = {
    caseId: string;
    userId: string;
    expansion?: number | null;
    icm?: string | null;
    te?: string | null;
    cellCount?: number | null;
    fragmentation?: string | null;
    symmetry?: string | null;
    confidenceScore: number;
    flags: string[];
    timeToGradeMs: number;
    daysAgo?: number;
  };

  const peerGrades: SeedGrade[] = [
    // Case 01 (Day 3, 8c, <10%, Even) - LOW disagreement
    { caseId: "case-01", userId: "usr-admin", cellCount: 8, fragmentation: "<10%", symmetry: "Even", confidenceScore: 5, flags: [], timeToGradeMs: 9200, daysAgo: 4 },
    { caseId: "case-01", userId: "usr-peer1", cellCount: 8, fragmentation: "<10%", symmetry: "Even", confidenceScore: 5, flags: [], timeToGradeMs: 8400, daysAgo: 4 },
    { caseId: "case-01", userId: "usr-peer2", cellCount: 8, fragmentation: "<10%", symmetry: "Even", confidenceScore: 5, flags: [], timeToGradeMs: 10100, daysAgo: 3 },
    { caseId: "case-01", userId: "usr-peer3", cellCount: 8, fragmentation: "<10%", symmetry: "Even", confidenceScore: 4, flags: [], timeToGradeMs: 12300, daysAgo: 3 },
    { caseId: "case-01", userId: "usr-peer4", cellCount: 8, fragmentation: "<10%", symmetry: "Even", confidenceScore: 5, flags: [], timeToGradeMs: 9800, daysAgo: 2 },
    { caseId: "case-01", userId: "usr-peer5", cellCount: 8, fragmentation: "<10%", symmetry: "Even", confidenceScore: 4, flags: [], timeToGradeMs: 11400, daysAgo: 2 },
    { caseId: "case-01", userId: "usr-selin", cellCount: 7, fragmentation: "<10%", symmetry: "Even", confidenceScore: 4, flags: [], timeToGradeMs: 16200, daysAgo: 1 },
    // Dr. Ayşe pre-graded Case 01
    { caseId: "case-01", userId: "usr-ayse", cellCount: 8, fragmentation: "<10%", symmetry: "Even", confidenceScore: 5, flags: [], timeToGradeMs: 8900, daysAgo: 3 },

    // Case 02 (Day 3, 7c, 10-25%, Uneven) - MEDIUM disagreement
    { caseId: "case-02", userId: "usr-admin", cellCount: 7, fragmentation: "10-25%", symmetry: "Uneven", confidenceScore: 4, flags: ["Vacuoles"], timeToGradeMs: 14500, daysAgo: 4 },
    { caseId: "case-02", userId: "usr-peer1", cellCount: 7, fragmentation: "10-25%", symmetry: "Uneven", confidenceScore: 4, flags: ["Vacuoles"], timeToGradeMs: 13800, daysAgo: 4 },
    { caseId: "case-02", userId: "usr-peer2", cellCount: 8, fragmentation: "10-25%", symmetry: "Uneven", confidenceScore: 3, flags: [], timeToGradeMs: 17200, daysAgo: 3 },
    { caseId: "case-02", userId: "usr-peer3", cellCount: 7, fragmentation: ">25%", symmetry: "Uneven", confidenceScore: 3, flags: ["Vacuoles"], timeToGradeMs: 19400, daysAgo: 3 },
    { caseId: "case-02", userId: "usr-peer4", cellCount: 7, fragmentation: "10-25%", symmetry: "Even", confidenceScore: 3, flags: [], timeToGradeMs: 15100, daysAgo: 2 },
    { caseId: "case-02", userId: "usr-peer5", cellCount: 6, fragmentation: "10-25%", symmetry: "Uneven", confidenceScore: 3, flags: ["Vacuoles"], timeToGradeMs: 18600, daysAgo: 2 },

    // Case 03 (Series A - Day 3, 8c, <10%, Even) - MEDIUM-LOW disagreement
    { caseId: "case-03", userId: "usr-admin", cellCount: 8, fragmentation: "<10%", symmetry: "Even", confidenceScore: 5, flags: [], timeToGradeMs: 10200, daysAgo: 4 },
    { caseId: "case-03", userId: "usr-peer1", cellCount: 8, fragmentation: "<10%", symmetry: "Even", confidenceScore: 5, flags: [], timeToGradeMs: 9600, daysAgo: 4 },
    { caseId: "case-03", userId: "usr-peer2", cellCount: 8, fragmentation: "<10%", symmetry: "Even", confidenceScore: 4, flags: [], timeToGradeMs: 11200, daysAgo: 3 },
    { caseId: "case-03", userId: "usr-peer3", cellCount: 8, fragmentation: "<10%", symmetry: "Uneven", confidenceScore: 4, flags: [], timeToGradeMs: 13100, daysAgo: 3 },
    { caseId: "case-03", userId: "usr-peer4", cellCount: 9, fragmentation: "<10%", symmetry: "Even", confidenceScore: 4, flags: [], timeToGradeMs: 12400, daysAgo: 2 },
    { caseId: "case-03", userId: "usr-peer5", cellCount: 8, fragmentation: "<10%", symmetry: "Even", confidenceScore: 4, flags: [], timeToGradeMs: 11800, daysAgo: 2 },

    // Case 04 (Series A - Day 5, 4AA) - LOW disagreement
    { caseId: "case-04", userId: "usr-admin", expansion: 4, icm: "A", te: "A", confidenceScore: 5, flags: [], timeToGradeMs: 8800, daysAgo: 4 },
    { caseId: "case-04", userId: "usr-peer1", expansion: 4, icm: "A", te: "A", confidenceScore: 5, flags: [], timeToGradeMs: 7900, daysAgo: 4 },
    { caseId: "case-04", userId: "usr-peer2", expansion: 4, icm: "A", te: "A", confidenceScore: 5, flags: [], timeToGradeMs: 9400, daysAgo: 3 },
    { caseId: "case-04", userId: "usr-peer3", expansion: 4, icm: "A", te: "B", confidenceScore: 4, flags: [], timeToGradeMs: 11500, daysAgo: 3 },
    { caseId: "case-04", userId: "usr-peer4", expansion: 4, icm: "A", te: "A", confidenceScore: 5, flags: [], timeToGradeMs: 8700, daysAgo: 2 },
    { caseId: "case-04", userId: "usr-peer5", expansion: 4, icm: "A", te: "A", confidenceScore: 4, flags: [], timeToGradeMs: 10300, daysAgo: 2 },
    { caseId: "case-04", userId: "usr-selin", expansion: 4, icm: "A", te: "A", confidenceScore: 4, flags: [], timeToGradeMs: 14800, daysAgo: 1 },
    // Dr. Ayşe pre-graded Case 04 (slightly stricter on TE: 4AB)
    { caseId: "case-04", userId: "usr-ayse", expansion: 4, icm: "A", te: "B", confidenceScore: 5, flags: [], timeToGradeMs: 9400, daysAgo: 2 },

    // Case 05 (Series B - Day 3, 6c delayed, multinuc, 10-25% vs >25%) - HIGH disagreement
    { caseId: "case-05", userId: "usr-admin", cellCount: 6, fragmentation: "10-25%", symmetry: "Uneven", confidenceScore: 3, flags: ["Multinucleation", "Arrest Risk"], timeToGradeMs: 21400, daysAgo: 4 },
    { caseId: "case-05", userId: "usr-peer1", cellCount: 6, fragmentation: ">25%", symmetry: "Uneven", confidenceScore: 3, flags: ["Multinucleation"], timeToGradeMs: 19800, daysAgo: 4 },
    { caseId: "case-05", userId: "usr-peer2", cellCount: 5, fragmentation: "10-25%", symmetry: "Uneven", confidenceScore: 2, flags: ["Arrest Risk"], timeToGradeMs: 24100, daysAgo: 3 },
    { caseId: "case-05", userId: "usr-peer3", cellCount: 6, fragmentation: "10-25%", symmetry: "Even", confidenceScore: 3, flags: ["Multinucleation"], timeToGradeMs: 22300, daysAgo: 3 },
    { caseId: "case-05", userId: "usr-peer4", cellCount: 7, fragmentation: ">25%", symmetry: "Uneven", confidenceScore: 2, flags: ["Out of Focus", "Arrest Risk"], timeToGradeMs: 25600, daysAgo: 2 },
    { caseId: "case-05", userId: "usr-peer5", cellCount: 6, fragmentation: "<10%", symmetry: "Uneven", confidenceScore: 3, flags: ["Multinucleation"], timeToGradeMs: 18900, daysAgo: 2 },

    // Case 06 (Series B - Day 5, 3BC / 3CC / 2CC) - HIGH disagreement
    { caseId: "case-06", userId: "usr-admin", expansion: 3, icm: "B", te: "C", confidenceScore: 3, flags: ["Arrest Risk"], timeToGradeMs: 19200, daysAgo: 4 },
    { caseId: "case-06", userId: "usr-peer1", expansion: 3, icm: "C", te: "C", confidenceScore: 3, flags: ["Arrest Risk"], timeToGradeMs: 18400, daysAgo: 4 },
    { caseId: "case-06", userId: "usr-peer2", expansion: 2, icm: "B", te: "C", confidenceScore: 2, flags: [], timeToGradeMs: 22500, daysAgo: 3 },
    { caseId: "case-06", userId: "usr-peer3", expansion: 3, icm: "B", te: "B", confidenceScore: 3, flags: [], timeToGradeMs: 20100, daysAgo: 3 },
    { caseId: "case-06", userId: "usr-peer4", expansion: 3, icm: "C", te: "B", confidenceScore: 2, flags: ["Out of Focus"], timeToGradeMs: 24200, daysAgo: 2 },
    { caseId: "case-06", userId: "usr-peer5", expansion: 4, icm: "B", te: "C", confidenceScore: 3, flags: ["Arrest Risk"], timeToGradeMs: 17900, daysAgo: 2 },

    // Case 07 (Day 5, 4BB vs 4AB vs 4BA) - MEDIUM disagreement
    { caseId: "case-07", userId: "usr-admin", expansion: 4, icm: "B", te: "B", confidenceScore: 4, flags: [], timeToGradeMs: 12400, daysAgo: 4 },
    { caseId: "case-07", userId: "usr-peer1", expansion: 4, icm: "B", te: "B", confidenceScore: 4, flags: [], timeToGradeMs: 11800, daysAgo: 4 },
    { caseId: "case-07", userId: "usr-peer2", expansion: 4, icm: "A", te: "B", confidenceScore: 4, flags: [], timeToGradeMs: 13200, daysAgo: 3 },
    { caseId: "case-07", userId: "usr-peer3", expansion: 4, icm: "B", te: "A", confidenceScore: 4, flags: [], timeToGradeMs: 14100, daysAgo: 3 },
    { caseId: "case-07", userId: "usr-peer4", expansion: 4, icm: "B", te: "B", confidenceScore: 4, flags: [], timeToGradeMs: 12900, daysAgo: 2 },
    { caseId: "case-07", userId: "usr-peer5", expansion: 4, icm: "A", te: "B", confidenceScore: 3, flags: [], timeToGradeMs: 15600, daysAgo: 2 },
    { caseId: "case-07", userId: "usr-selin", expansion: 4, icm: "B", te: "B", confidenceScore: 4, flags: [], timeToGradeMs: 16400, daysAgo: 1 },
    // Dr. Ayşe pre-graded Case 07 (slightly stricter on TE: 4BC)
    { caseId: "case-07", userId: "usr-ayse", expansion: 4, icm: "B", te: "C", confidenceScore: 4, flags: [], timeToGradeMs: 11200, daysAgo: 1 },

    // Case 08 (Day 5, Hatching 5AA) - LOW disagreement
    { caseId: "case-08", userId: "usr-admin", expansion: 5, icm: "A", te: "A", confidenceScore: 5, flags: [], timeToGradeMs: 8200, daysAgo: 4 },
    { caseId: "case-08", userId: "usr-peer1", expansion: 5, icm: "A", te: "A", confidenceScore: 5, flags: [], timeToGradeMs: 7600, daysAgo: 4 },
    { caseId: "case-08", userId: "usr-peer2", expansion: 5, icm: "A", te: "A", confidenceScore: 5, flags: [], timeToGradeMs: 8900, daysAgo: 3 },
    { caseId: "case-08", userId: "usr-peer3", expansion: 5, icm: "A", te: "A", confidenceScore: 5, flags: [], timeToGradeMs: 9500, daysAgo: 3 },
    { caseId: "case-08", userId: "usr-peer4", expansion: 5, icm: "A", te: "B", confidenceScore: 4, flags: [], timeToGradeMs: 10200, daysAgo: 2 },
    { caseId: "case-08", userId: "usr-peer5", expansion: 5, icm: "A", te: "A", confidenceScore: 5, flags: [], timeToGradeMs: 8400, daysAgo: 2 },
    // Dr. Ayşe pre-graded Case 08 (exact match 5AA)
    { caseId: "case-08", userId: "usr-ayse", expansion: 5, icm: "A", te: "A", confidenceScore: 5, flags: [], timeToGradeMs: 8100, daysAgo: 0 },

    // Case 09 (Day 5, Early Blastocyst 2 vs 3) - HIGH disagreement
    { caseId: "case-09", userId: "usr-admin", expansion: 2, icm: "B", te: "B", confidenceScore: 3, flags: [], timeToGradeMs: 20400, daysAgo: 4 },
    { caseId: "case-09", userId: "usr-peer1", expansion: 2, icm: "B", te: "C", confidenceScore: 3, flags: [], timeToGradeMs: 18900, daysAgo: 4 },
    { caseId: "case-09", userId: "usr-peer2", expansion: 3, icm: "B", te: "B", confidenceScore: 3, flags: [], timeToGradeMs: 21100, daysAgo: 3 },
    { caseId: "case-09", userId: "usr-peer3", expansion: 2, icm: "C", te: "B", confidenceScore: 2, flags: ["Out of Focus"], timeToGradeMs: 23700, daysAgo: 3 },
    { caseId: "case-09", userId: "usr-peer4", expansion: 3, icm: "C", te: "C", confidenceScore: 2, flags: [], timeToGradeMs: 22900, daysAgo: 2 },
    { caseId: "case-09", userId: "usr-peer5", expansion: 1, icm: "B", te: "B", confidenceScore: 2, flags: ["Arrest Risk"], timeToGradeMs: 24500, daysAgo: 2 },

    // Case 10 (Day 6, 4CB / 4CC + TE Vacuole) - HIGH disagreement
    { caseId: "case-10", userId: "usr-admin", expansion: 4, icm: "C", te: "B", confidenceScore: 4, flags: ["Vacuoles"], timeToGradeMs: 16800, daysAgo: 4 },
    { caseId: "case-10", userId: "usr-peer1", expansion: 4, icm: "C", te: "C", confidenceScore: 4, flags: ["Vacuoles"], timeToGradeMs: 15900, daysAgo: 4 },
    { caseId: "case-10", userId: "usr-peer2", expansion: 4, icm: "B", te: "B", confidenceScore: 3, flags: ["Vacuoles"], timeToGradeMs: 19200, daysAgo: 3 },
    { caseId: "case-10", userId: "usr-peer3", expansion: 4, icm: "C", te: "B", confidenceScore: 3, flags: ["Vacuoles", "Arrest Risk"], timeToGradeMs: 21300, daysAgo: 3 },
    { caseId: "case-10", userId: "usr-peer4", expansion: 3, icm: "C", te: "C", confidenceScore: 3, flags: ["Vacuoles"], timeToGradeMs: 20400, daysAgo: 2 },
    { caseId: "case-10", userId: "usr-peer5", expansion: 4, icm: "B", te: "C", confidenceScore: 3, flags: ["Vacuoles"], timeToGradeMs: 18700, daysAgo: 2 },
  ];

  for (const g of peerGrades) {
    await prisma.grade.create({
      data: {
        caseId: g.caseId,
        userId: g.userId,
        expansion: g.expansion ?? null,
        icm: g.icm ?? null,
        te: g.te ?? null,
        cellCount: g.cellCount ?? null,
        fragmentation: g.fragmentation ?? null,
        symmetry: g.symmetry ?? null,
        confidenceScore: g.confidenceScore,
        flagsJson: JSON.stringify(g.flags),
        timeToGradeMs: g.timeToGradeMs,
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * (g.daysAgo ?? 1)),
      },
    });
  }

  // 4. Seed 6 Bilingual Developmental Atlas Stages (Virtual Embryo Inspired)
  const atlasStages = [
    {
      stageKey: "zygote",
      orderIndex: 1,
      titleTr: "Zigot / Pronükleer Evre (1. Gün)",
      titleEn: "Zygote / Pronuclear Stage (Day 1)",
      summaryTr:
        "Fertilizasyondan 16–18 saat sonra iki pronükleus (2PN) ve iki polar cisimcik gözlenir. Bu aşamada transkripsiyon büyük ölçüde sessizdir; gelişim maternal mRNA ve protein rezervleri tarafından yönlendirilir.",
      summaryEn:
        "Observed 16–18 hours post-insemination (hpi) with two pronuclei (2PN) and two polar bodies. Embryonic transcription is largely silent; early dynamics are governed by maternal mRNA and cytoplasmic reserves.",
      markerGenesJson: JSON.stringify([
        {
          symbol: "DPPA3 (STELLA)",
          lineage: "Totipotent",
          roleTr: "Maternal epigenetik koruma ve DNA metilasyon dengesi",
          roleEn: "Maternal epigenetic protection and DNA methylation safeguard",
        },
        {
          symbol: "NLRP5 (MATER)",
          lineage: "Totipotent",
          roleTr: "Subkortikal maternal kompleks (SCMC) organizasyonu",
          roleEn: "Subcortical maternal complex (SCMC) cytoplasmic organization",
        },
        {
          symbol: "ZSCAN4",
          lineage: "Totipotent",
          roleTr: "Erken telomer uzaması ve genom stabilitesi hazırlığı",
          roleEn: "Early telomere elongation and genome stability priming",
        },
      ]),
      pathwaysJson: JSON.stringify([
        {
          name: "Pronuclear Apposition & Syngamy",
          timingHpi: "16–24 hpi",
          detailTr: "Maternal ve paternal pronükleusların merkeze göçü ve ilk mitotik iğ oluşumu.",
          detailEn: "Centripetal migration of maternal/paternal pronuclei and first mitotic spindle assembly.",
        },
        {
          name: "Maternal-to-Zygotic Transition (MZT) Priming",
          timingHpi: "18–26 hpi",
          detailTr: "Maternal transkriptlerin seçici degredasyonu için hazırlık.",
          detailEn: "Preparation for selective clearance of maternal transcripts.",
        },
      ]),
    },
    {
      stageKey: "cleavage_day3",
      orderIndex: 2,
      titleTr: "Klivaj Evresi (3. Gün · 6–8 Hücre)",
      titleEn: "Cleavage Stage (Day 3 · 6–8 Cells)",
      summaryTr:
        "66–72. saatlerde tipik olarak 8 hücreye ulaşılır. İnsan embriyosunda majör Embriyonik Genom Aktivasyonu (EGA / ZGA) 4–8 hücre geçişinde gerçekleşir. İstanbul Konsensüsü hücre sayısı, fragmantasyon oranı ve blastomer simetrisini değerlendirir.",
      summaryEn:
        "Typically reaches 8 blastomeres at 66–72 hpi. Major human Embryonic Genome Activation (EGA / ZGA) occurs across the 4-to-8-cell transition. The Istanbul Consensus structures morphological QC around cell number, fragmentation, and blastomere symmetry.",
      markerGenesJson: JSON.stringify([
        {
          symbol: "OCT4 (POU5F1)",
          lineage: "Totipotent / Early Pluripotency",
          roleTr: "Tüm blastomerlerde bazal aktivasyon başlar; ileride ICM'de yoğunlaşır",
          roleEn: "Initiates broad expression across blastomeres before restricting to ICM",
        },
        {
          symbol: "LEUTX / DUX4",
          lineage: "EGA Regulators",
          roleTr: "8 hücreli evrede majör zigotik genom aktivasyonu tetikleyicileri",
          roleEn: "Master transcriptional activators of human 8-cell zygotic genome activation",
        },
        {
          symbol: "TPRX1",
          lineage: "EGA Regulators",
          roleTr: "Klivaj dönemi transkripsiyon ağını stabilize eder",
          roleEn: "Stabilizes the human cleavage-stage transcriptional regulatory network",
        },
      ]),
      pathwaysJson: JSON.stringify([
        {
          name: "Major Embryonic Genome Activation (EGA)",
          timingHpi: "56–72 hpi",
          detailTr: "Embriyonun kendi genomundan aktif mRNA sentezine geçişi; gecikme veya multinükleasyon yüksek morfolojik belirsizlikle ilişkilidir.",
          detailEn: "Shift to active transcription from the embryonic genome; cleavage delay or multinucleation often raises QC observer disagreement.",
        },
        {
          name: "Cytoskeletal Symmetry & Cytokinesis",
          timingHpi: "48–72 hpi",
          detailTr: "Eşit sitoplazma paylaşımı ve düşük anükleer fragmantasyon korunumu.",
          detailEn: "Equal cytoplasmic partitioning and low anuclear fragmentation maintenance.",
        },
      ]),
    },
    {
      stageKey: "morula_compaction",
      orderIndex: 3,
      titleTr: "Morula ve Kompaksiyon (4. Gün)",
      titleEn: "Morula & Compaction (Day 4)",
      summaryTr:
        "88–96. saatlerde blastomerler E-kaderin aracılığıyla sıkıca birleşir ve hücre sınırları silikleşir. Apikal polarite gelişimi ve Hippo/YAP1 sinyal ayrışması ilk soy kararını (dışarıdaki TE vs içerideki ICM) başlatır.",
      summaryEn:
        "At 88–96 hpi, blastomeres flatten and maximize cell-cell contact via E-cadherin until individual outlines blur. Apical polarization and Hippo/YAP1 signaling initiate the first lineage bifurcation (outer TE vs inner ICM).",
      markerGenesJson: JSON.stringify([
        {
          symbol: "CDH1 (E-cadherin)",
          lineage: "Compaction",
          roleTr: "Kalsiyum bağımlı adherens kavşaklarla kompakt morula oluşumu",
          roleEn: "Drives calcium-dependent adherens junctions required for morula compaction",
        },
        {
          symbol: "YAP1 / TEAD4",
          lineage: "Outer Polarized Cells (TE)",
          roleTr: "Dış polarize hücrelerde nükleer YAP1 birikerek GATA3 ve CDX2'yi aktive eder",
          roleEn: "Nuclear YAP1 in outer polarized cells activates GATA3 and CDX2 transcription",
        },
        {
          symbol: "GATA3",
          lineage: "Trophectoderm Priming",
          roleTr: "İnsan embriyosunda CDX2'den önce başlayan erken trofektoderm öncü faktörü",
          roleEn: "Early human trophectoderm pioneer factor preceding robust CDX2 induction",
        },
      ]),
      pathwaysJson: JSON.stringify([
        {
          name: "Hippo / YAP1 Polarity Signaling",
          timingHpi: "84–98 hpi",
          detailTr: "Dış hücrelerde Hippo inaktif (nükleer YAP1 -> TE), iç apolar hücrelerde Hippo aktif (stoplazmik YAP1 -> ICM).",
          detailEn: "Hippo inactive in outer polarized cells (nuclear YAP1 -> TE); Hippo active in inner apolar cells (cytoplasmic YAP1 -> ICM).",
        },
        {
          name: "Tight Junction Assembly (ZO-1 / Claudins)",
          timingHpi: "92–104 hpi",
          detailTr: "Sıvı birikimine ve kavitasyona hazırlık için epitel bariyer sızdırmazlığı.",
          detailEn: "Epithelial paracellular sealing preparing the embryo for fluid pumping and cavitation.",
        },
      ]),
    },
    {
      stageKey: "early_blastocyst",
      orderIndex: 4,
      titleTr: "Erken Blastokist ve Kavitasyon (5. Gün · Evre 1–2)",
      titleEn: "Early Blastocyst & Cavitation (Day 5 · Exp 1–2)",
      summaryTr:
        "104–112. saatlerde bazolateral Na+/K+-ATPaz pompaları ve akuaporinler aracılığıyla blastosöl boşluğu oluşur. ICM ve TE arasındaki anatomik ayrım henüz erken olduğundan Gardner 2 vs 3 ve ICM/TE sınırlarında gözlemci belirsizliği yüksektir.",
      summaryEn:
        "At 104–112 hpi, basolateral Na+/K+-ATPase pumps and aquaporins drive blastocoel cavitation. Because ICM and TE boundaries are still consolidating, inter-observer uncertainty around Expansion 2 vs 3 is naturally elevated.",
      markerGenesJson: JSON.stringify([
        {
          symbol: "OCT4 (POU5F1)",
          lineage: "ICM",
          roleTr: "İç hücre kitlesinde pluripotent çekirdek kimliğini korur",
          roleEn: "Maintains pluripotent core identity within the nascent Inner Cell Mass",
        },
        {
          symbol: "CDX2",
          lineage: "Trophectoderm",
          roleTr: "Dış epitel tabakasında TE kimliğini pekiştirir ve OCT4'ü baskılar",
          roleEn: "Reinforces outer trophectoderm epithelial fate and cross-represses OCT4",
        },
        {
          symbol: "SOX2",
          lineage: "ICM",
          roleTr: "İnsan embriyosunda en erken ICM'e özgüleşen transkripsiyon faktörlerinden biri",
          roleEn: "One of the earliest transcription factors restricted specifically to human ICM",
        },
      ]),
      pathwaysJson: JSON.stringify([
        {
          name: "Na+/K+-ATPase & Aquaporin Cavitation",
          timingHpi: "102–112 hpi",
          detailTr: "Ozmotik gradyan oluşturarak suyun blastosöl içine taşınması.",
          detailEn: "Osmotic gradient generation driving water influx into the expanding blastocoel.",
        },
        {
          name: "First Lineage Segregation (ICM vs TE)",
          timingHpi: "100–114 hpi",
          detailTr: "OCT4/SOX2 iç kitlesi ile CDX2/GATA3 dış epitelinin uzaysal ayrışması.",
          detailEn: "Spatial segregation of OCT4/SOX2 inner cells from CDX2/GATA3 outer epithelium.",
        },
      ]),
    },
    {
      stageKey: "expanded_blastocyst",
      orderIndex: 5,
      titleTr: "Ekspande Blastokist (5. Gün · Evre 3–4)",
      titleEn: "Expanded Blastocyst (Day 5 · Exp 3–4)",
      summaryTr:
        "114–120. saatlerde blastosöl genişler, embriyo çapı artar ve zona pellusida belirgin şekilde incelir (Evre 4). ICM içinde ikinci soy ayrışması başlar: NANOG+ Epiblast ve GATA6+/SOX17+ Primitif Endoderm (Hipoblast).",
      summaryEn:
        "At 114–120 hpi, blastocoel expansion enlarges overall diameter and visibly thins the zona pellucida (Expansion 4). Within the ICM, the second lineage decision resolves NANOG+ Epiblast and GATA6+/SOX17+ Primitive Endoderm (Hypoblast).",
      markerGenesJson: JSON.stringify([
        {
          symbol: "NANOG",
          lineage: "Epiblast (ICM)",
          roleTr: "Naif epiblast kimliğini tanımlar; GATA6 ile karşılıklı antagonizma gösterir",
          roleEn: "Defines naive epiblast identity via mutual antagonism with GATA6",
        },
        {
          symbol: "GATA6",
          lineage: "Primitive Endoderm (ICM)",
          roleTr: "Blastosöl yüzeyine dizilecek primitif endoderm (hipoblast) soyunu belirler",
          roleEn: "Specifies primitive endoderm (hypoblast) cells lining the blastocoel face of ICM",
        },
        {
          symbol: "CDX2 / GATA2",
          lineage: "Trophectoderm",
          roleTr: "Kohezif TE epitel bütünlüğü ve polar/mural farklılaşma",
          roleEn: "Cohesive TE epithelial integrity and polar vs mural differentiation",
        },
      ]),
      pathwaysJson: JSON.stringify([
        {
          name: "Second Lineage Segregation (Epiblast vs PrE)",
          timingHpi: "114–128 hpi",
          detailTr: "ICM içinde tuz-biber (salt-and-pepper) dağılımından düzenli epiblast/hipoblast katmanlaşmasına geçiş.",
          detailEn: "Transition from salt-and-pepper NANOG/GATA6 co-expression to sorted epiblast and hypoblast layers.",
        },
        {
          name: "FGF / ERK & Nodal Signaling Modulation",
          timingHpi: "116–130 hpi",
          detailTr: "İnsan ICM'de epiblast olgunlaşması ve sinyal dengesi (Virtual Embryo T3 pertürbasyon hedefi).",
          detailEn: "Modulates human ICM fate balance (key Virtual Embryo T3 in-silico perturbation target).",
        },
      ]),
    },
    {
      stageKey: "hatching_blastocyst",
      orderIndex: 6,
      titleTr: "Hatching Blastokist (5–6. Gün · Evre 5–6)",
      titleEn: "Hatching Blastocyst (Day 5–6 · Exp 5–6)",
      summaryTr:
        "120–136. saatlerde trofektoderm hücreleri incelmiş zona pellusidadaki açıklıktan dışarı tomurcuklanır (Evre 5) veya tamamen ayrılır (Evre 6). Polar TE (ICM komşusu) ile mural TE arasında fonksiyonel kutuplaşma belirginleşir.",
      summaryEn:
        "At 120–136 hpi, trophectoderm cells herniate through a breach in the thinned zona pellucida (Expansion 5) or fully escape (Expansion 6). Functional polarization between polar TE (adjacent to ICM) and mural TE becomes distinct.",
      markerGenesJson: JSON.stringify([
        {
          symbol: "CCR7 / NR2F2",
          lineage: "Polar Trophectoderm",
          roleTr: "İnsan embriyosunda ICM komşuluğundaki polar TE olgunlaşma belirteçleri",
          roleEn: "Human polar trophectoderm maturation markers adjacent to the ICM",
        },
        {
          symbol: "SOX17 / FOXA2",
          lineage: "Primitive Endoderm",
          roleTr: "Olgunlaşmış hipoblast tabakası kimliği",
          roleEn: "Mature hypoblast lineage stabilization beneath the epiblast",
        },
        {
          symbol: "KLF17 / NANOG",
          lineage: "Naive Epiblast",
          roleTr: "İmplantasyon öncesi geç epiblast pluripotensi ağı",
          roleEn: "Late pre-implantation naive epiblast pluripotency network",
        },
      ]),
      pathwaysJson: JSON.stringify([
        {
          name: "Hydrostatic Pressure & Proteolytic Zona Escape",
          timingHpi: "120–140 hpi",
          detailTr: "Blastosöl ekspansiyon basıncı ve TE proteazlarıyla mekanik-enzimatik hatching.",
          detailEn: "Coordinated blastocoel hydrostatic pressure and TE-mediated zona breach.",
        },
        {
          name: "Polar vs Mural TE Specification",
          timingHpi: "122–144 hpi",
          detailTr: "ICM kaynaklı sinyallerin komşu polar TE üzerinde gen ekspresyon polaritesi oluşturması.",
          detailEn: "ICM-derived inductive cues establishing polar vs mural TE transcriptional asymmetry.",
        },
      ]),
    },
  ];

  for (const stage of atlasStages) {
    await prisma.atlasStage.create({ data: stage });
  }

  console.log(
    `Seed complete: ${usersData.length} users, ${casesData.length} cases, ${peerGrades.length} grades, ${atlasStages.length} atlas stages.`
  );
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
