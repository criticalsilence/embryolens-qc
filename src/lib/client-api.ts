"use client";

import { IS_STATIC_EXPORT, formatGardnerCode, safeJsonParse, withBasePath } from "./utils";
import { computeCaseConsensus, computeGraderBias } from "./uncertainty";
import { benchmarkAdapter } from "./benchmark";
import {
  STATIC_ATLAS_STAGES,
  STATIC_CASES,
  STATIC_GRADES,
  STATIC_USERS,
  type StaticCase,
  type StaticGrade,
  type StaticUser,
} from "./static-seed-data";

const STORE_KEY = "embryolens_qc_static_db_v1";

interface StaticDbState {
  currentUserId: string | null;
  users: StaticUser[];
  cases: StaticCase[];
  grades: StaticGrade[];
}

function loadStaticDb(): StaticDbState {
  if (typeof window === "undefined") {
    return {
      currentUserId: "usr-ayse",
      users: STATIC_USERS,
      cases: STATIC_CASES,
      grades: STATIC_GRADES,
    };
  }
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StaticDbState;
      if (Array.isArray(parsed.cases) && Array.isArray(parsed.grades)) {
        return parsed;
      }
    }
  } catch {
    // fallback to fresh seed
  }
  const initial: StaticDbState = {
    currentUserId: "usr-ayse",
    users: [...STATIC_USERS],
    cases: [...STATIC_CASES],
    grades: [...STATIC_GRADES],
  };
  saveStaticDb(initial);
  return initial;
}

function saveStaticDb(state: StaticDbState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

function simpleAnonHash(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export async function apiGetMe() {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/auth/me", { cache: "no-store" });
    return res.json();
  }
  const db = loadStaticDb();
  const user = db.users.find((u) => u.id === db.currentUserId) ?? null;
  const demoUsers = db.users.filter((u) =>
    ["dr.ayse@embryolens.demo", "admin@embryolens.demo", "selin@embryolens.demo"].includes(u.email)
  );
  return { user, demoUsers };
}

export async function apiDemoSwitch(email: string) {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/auth/demo-switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    return { ok: res.ok, data: await res.json() };
  }
  const db = loadStaticDb();
  const user = db.users.find((u) => u.email === email.toLowerCase());
  if (!user) return { ok: false, data: { error: "Demo user not found." } };
  db.currentUserId = user.id;
  saveStaticDb(db);
  return { ok: true, data: { user } };
}

export async function apiAuthSubmit(
  mode: "login" | "register",
  payload: Record<string, unknown>
) {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return { ok: res.ok, data: await res.json() };
  }
  const db = loadStaticDb();
  const email = String(payload.email || "").trim().toLowerCase();
  if (mode === "login") {
    const user = db.users.find((u) => u.email === email);
    if (!user) return { ok: false, data: { error: "Demo/static mode: use Quick Demo Switcher or register a new profile." } };
    db.currentUserId = user.id;
    saveStaticDb(db);
    return { ok: true, data: { user } };
  }
  const newUser: StaticUser = {
    id: `usr-${Date.now().toString(36)}`,
    email,
    name: String(payload.name || "Embryologist"),
    role: String(payload.role || "Embryologist"),
    experienceTier: String(payload.experienceTier || "2-5y"),
    researchConsentAt: new Date().toISOString(),
  };
  db.users.push(newUser);
  db.currentUserId = newUser.id;
  saveStaticDb(db);
  return { ok: true, data: { user: newUser } };
}

export async function apiLogout() {
  if (!IS_STATIC_EXPORT) {
    await fetch("/api/auth/logout", { method: "POST" });
    return;
  }
  const db = loadStaticDb();
  db.currentUserId = null;
  saveStaticDb(db);
}

export async function apiGetCases() {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/cases", { cache: "no-store" });
    return res.json();
  }
  const db = loadStaticDb();
  const seriesMap = new Map<
    string,
    Array<{ id: string; dayPostFertilization: number; imageUrl: string; stageType: string; hpi?: number }>
  >();

  for (const c of db.cases) {
    if (c.seriesGroupId) {
      const list = seriesMap.get(c.seriesGroupId) ?? [];
      list.push({
        id: c.id,
        dayPostFertilization: c.dayPostFertilization,
        imageUrl: withBasePath(c.imageUrl),
        stageType: c.stageType,
        hpi: c.metadata.hpi,
      });
      seriesMap.set(c.seriesGroupId, list);
    }
  }
  for (const list of seriesMap.values()) {
    list.sort((a, b) => a.dayPostFertilization - b.dayPostFertilization);
  }

  const cases = db.cases.map((c) => {
    const caseGrades = db.grades.filter((g) => g.caseId === c.id);
    const userGrade = db.currentUserId
      ? caseGrades.find((g) => g.userId === db.currentUserId) ?? null
      : null;
    const consensus = computeCaseConsensus(
      c.id,
      c.stageType,
      c.dayPostFertilization,
      caseGrades,
      userGrade
    );

    return {
      ...c,
      imageUrl: withBasePath(c.imageUrl),
      seriesFrames: c.seriesGroupId ? seriesMap.get(c.seriesGroupId) ?? [] : [],
      userGrade: userGrade
        ? {
            ...userGrade,
            flags: safeJsonParse<string[]>(userGrade.flagsJson, []),
          }
        : null,
      consensus: userGrade ? consensus : null,
      peerGradeCount: caseGrades.length,
    };
  });

  return { cases };
}

export async function apiSubmitGrade(payload: {
  caseId: string;
  expansion: number | null;
  icm: string | null;
  te: string | null;
  cellCount: number | null;
  fragmentation: string | null;
  symmetry: string | null;
  confidenceScore: number;
  flags: string[];
  timeToGradeMs: number;
}) {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/grades", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return { ok: res.ok, data: await res.json() };
  }
  const db = loadStaticDb();
  if (!db.currentUserId) return { ok: false, data: { error: "Please sign in first." } };
  const targetCase = db.cases.find((c) => c.id === payload.caseId);
  if (!targetCase) return { ok: false, data: { error: "Case not found." } };

  const existingIdx = db.grades.findIndex(
    (g) => g.caseId === payload.caseId && g.userId === db.currentUserId
  );
  const record: StaticGrade = {
    id: existingIdx >= 0 ? db.grades[existingIdx].id : `grade-${Date.now().toString(36)}`,
    caseId: payload.caseId,
    userId: db.currentUserId,
    expansion: payload.expansion,
    icm: payload.icm,
    te: payload.te,
    cellCount: payload.cellCount,
    fragmentation: payload.fragmentation,
    symmetry: payload.symmetry,
    confidenceScore: payload.confidenceScore,
    flagsJson: JSON.stringify(payload.flags || []),
    timeToGradeMs: payload.timeToGradeMs,
    createdAt: new Date().toISOString(),
  };

  if (existingIdx >= 0) db.grades[existingIdx] = record;
  else db.grades.push(record);
  saveStaticDb(db);

  const allGrades = db.grades.filter((g) => g.caseId === payload.caseId);
  const consensus = computeCaseConsensus(
    targetCase.id,
    targetCase.stageType,
    targetCase.dayPostFertilization,
    allGrades,
    record
  );

  return {
    ok: true,
    data: {
      grade: { ...record, flags: payload.flags || [] },
      consensus,
      educationalNoteTr: targetCase.educationalNoteTr,
      educationalNoteEn: targetCase.educationalNoteEn,
    },
  };
}

export async function apiUploadCase(payload: {
  stageType: string;
  maternalAgeBracket: string | null;
  educationalNote: string;
  privacyVerified: boolean;
  frames: Array<{ imageDataUrl: string; dayPostFertilization: number; hpi: number | null }>;
}) {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return { ok: res.ok, data: await res.json() };
  }
  const db = loadStaticDb();
  const seriesGroupId =
    payload.frames.length > 1 || payload.stageType === "LONGITUDINAL_SERIES"
      ? `SER-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
      : null;

  const createdCases: StaticCase[] = payload.frames.map((frame, i) => {
    const day = frame.dayPostFertilization || 5;
    const code = seriesGroupId
      ? `${seriesGroupId}-D${day}`
      : `QC-D${day}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    return {
      id: `upload-${Date.now().toString(36)}-${i}`,
      seriesGroupId,
      stageType:
        payload.frames.length > 1
          ? "LONGITUDINAL_SERIES"
          : day <= 3
          ? "DAY3_CLEAVAGE"
          : "DAY5_6_BLASTOCYST",
      dayPostFertilization: day,
      imageUrl: frame.imageDataUrl,
      privacyVerified: true,
      metadata: {
        caseCode: code,
        hpi: frame.hpi ?? undefined,
        maternalAgeBracket: payload.maternalAgeBracket ?? undefined,
        imagingModality: "Client-Sanitized Browser Upload (EXIF Stripped)",
        atlasStageKey: day <= 3 ? "cleavage_day3" : "expanded_blastocyst",
      },
      educationalNoteTr:
        payload.educationalNote ||
        "Tarayıcıda EXIF temizlenerek ve gizlilik maskesi uygulanarak eklenen anonim kalibrasyon vakası.",
      educationalNoteEn:
        payload.educationalNote ||
        "Anonymized QC calibration case added with on-device EXIF stripping and privacy masking.",
      createdAt: new Date().toISOString(),
    };
  });

  db.cases.push(...createdCases);
  saveStaticDb(db);
  return { ok: true, data: { cases: createdCases, seriesGroupId } };
}

export async function apiGetAtlas(
  stageKey = "expanded_blastocyst",
  perturbation: "FGF_ERK" | "YAP1_HIPPO" | "CDX2" | "NANOG" = "FGF_ERK"
) {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch(
      `/api/atlas?stageKey=${encodeURIComponent(stageKey)}&perturbation=${perturbation}`
    );
    return res.json();
  }
  const [t1, t2, t3] = await Promise.all([
    benchmarkAdapter.predictTemporalT1({
      caseId: "atlas-reference",
      days: stageKey === "cleavage_day3" ? [3] : [3, 5],
      stageKey,
    }),
    benchmarkAdapter.predictSpatiotemporalT2({ stageKey }),
    benchmarkAdapter.simulatePerturbationT3({ stageKey, targetGeneOrPathway: perturbation }),
  ]);
  return {
    stages: STATIC_ATLAS_STAGES,
    benchmark: {
      adapterName: benchmarkAdapter.name,
      adapterVersion: benchmarkAdapter.version,
      mode: benchmarkAdapter.mode,
      t1,
      t2,
      t3,
    },
  };
}

export async function apiAskAssistant(question: string, lang: "tr" | "en", stageKey?: string) {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, lang, stageKey }),
    });
    return res.json();
  }
  const qLower = question.toLowerCase();
  const clinicalKeywords = [
    "transfer", "implant", "hamile", "gebelik", "pregnant", "pregnancy",
    "select", "seçmeli", "hangisini", "euploid", "aneuploid", "diagnos", "tanı", "tedavi",
  ];
  if (clinicalKeywords.some((kw) => qLower.includes(kw))) {
    return {
      reply:
        lang === "tr"
          ? "⚠️ EmbryoLens QC kesinlikle tanısal olmayan bir eğitim ve laboratuvar kalite kontrol (QC) platformudur. Embriyo transfer seçimi, gebelik olasılığı veya klinik tanı hakkında öneri üretemem. Bunun yerine gelişim evreleri, soy belirteç genleri (OCT4, CDX2, NANOG, GATA6) veya gözlemciler arası belirsizlik kaynakları hakkında bilgi verebilirim."
          : "⚠️ EmbryoLens QC is strictly a non-diagnostic education, QC calibration, and research platform. I cannot provide clinical diagnoses, transfer recommendations, or pregnancy predictions. I can explain morphological grading criteria, lineage marker genes (OCT4, CDX2, NANOG, GATA6), or sources of inter-observer uncertainty.",
      mode: "non-diagnostic-guardrail",
    };
  }

  const scored = STATIC_ATLAS_STAGES.map((s) => {
    const blob = [
      s.stageKey, s.titleTr, s.titleEn, s.summaryTr, s.summaryEn,
      ...s.markerGenes.flatMap((m) => [m.symbol, m.lineage, m.roleTr, m.roleEn]),
      ...s.pathways.flatMap((p) => [p.name, p.detailTr, p.detailEn]),
    ].join(" ").toLowerCase();
    const tokens = qLower.split(/[^a-z0-9çğıöşü]+/i).filter((tok) => tok.length >= 3);
    let score = stageKey && s.stageKey === stageKey ? 2 : 0;
    for (const tok of tokens) if (blob.includes(tok)) score += 3;
    return { stage: s, score };
  }).sort((a, b) => b.score - a.score);

  const top = scored[0]?.stage ?? STATIC_ATLAS_STAGES[4];
  const title = lang === "tr" ? top.titleTr : top.titleEn;
  const summary = lang === "tr" ? top.summaryTr : top.summaryEn;
  const markers = top.markerGenes
    .map((m) => `• **${m.symbol}** (${m.lineage}): ${lang === "tr" ? m.roleTr : m.roleEn}`)
    .join("\n");
  const pathways = top.pathways
    .map((p) => `• **${p.name}** (${p.timingHpi}): ${lang === "tr" ? p.detailTr : p.detailEn}`)
    .join("\n");

  return {
    reply:
      lang === "tr"
        ? `### ${title}\n\n${summary}\n\n**Anahtar Belirteç Genler:**\n${markers}\n\n**Mekanizmalar & Sinyal Yolları:**\n${pathways}\n\n*Referans: Yerel Gelişim Atlası (Eğitim/QC amaçlıdır, tanısal değildir).*`
        : `### ${title}\n\n${summary}\n\n**Key Marker Genes:**\n${markers}\n\n**Pathways & Lineage Events:**\n${pathways}\n\n*Grounded in local Developmental Atlas (Educational/QC reference only — non-diagnostic).*`,
    mode: "local-atlas-grounded-stub",
  };
}

export async function apiGetStats() {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/stats", { cache: "no-store" });
    return res.ok ? res.json() : null;
  }
  const db = loadStaticDb();
  const user = db.users.find((u) => u.id === db.currentUserId);
  if (!user) return null;

  const userGrades = db.grades
    .filter((g) => g.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const paramHits: Record<string, { matches: number; total: number }> = {
    expansion: { matches: 0, total: 0 },
    icm: { matches: 0, total: 0 },
    te: { matches: 0, total: 0 },
    cellCount: { matches: 0, total: 0 },
    fragmentation: { matches: 0, total: 0 },
    symmetry: { matches: 0, total: 0 },
  };

  const biasPairs: Array<{ user: StaticGrade; peers: StaticGrade[] }> = [];
  const recentAssessments = [];
  const confidenceVsUncertainty = [];
  let totalMatches = 0;
  let totalChecks = 0;
  let totalTimeMs = 0;

  for (const ug of userGrades) {
    const c = db.cases.find((x) => x.id === ug.caseId);
    if (!c) continue;
    const allForCase = db.grades.filter((g) => g.caseId === c.id);
    const peers = allForCase.filter((g) => g.userId !== user.id);
    const consensus = computeCaseConsensus(
      c.id,
      c.stageType,
      c.dayPostFertilization,
      peers.length > 0 ? peers : allForCase,
      ug
    );
    if (peers.length > 0) biasPairs.push({ user: ug, peers });

    let caseMatches = 0;
    let caseChecks = 0;
    for (const p of consensus.parameters) {
      if (p.userValue && p.mode) {
        caseChecks++;
        totalChecks++;
        if (paramHits[p.parameter]) paramHits[p.parameter].total++;
        if (p.userMatchesMode) {
          caseMatches++;
          totalMatches++;
          if (paramHits[p.parameter]) paramHits[p.parameter].matches++;
        }
      }
    }
    totalTimeMs += ug.timeToGradeMs || 0;
    const isDay3 = c.stageType === "DAY3_CLEAVAGE" || c.dayPostFertilization <= 3;
    const userScoreLabel = isDay3
      ? `${ug.cellCount ?? "—"}c · ${ug.fragmentation ?? "—"} · ${ug.symmetry ?? "—"}`
      : formatGardnerCode(ug.expansion, ug.icm, ug.te);

    recentAssessments.push({
      caseId: c.id,
      caseCode: c.metadata.caseCode || c.id,
      dayPostFertilization: c.dayPostFertilization,
      stageType: c.stageType,
      userScoreLabel,
      consensusLabel: consensus.consensusLabel,
      alignmentPct: caseChecks > 0 ? Math.round((caseMatches / caseChecks) * 100) : 100,
      uncertaintyLevel: consensus.uncertaintyLevel,
      uncertaintyScore: consensus.uncertaintyScore,
      confidenceScore: ug.confidenceScore,
      timeToGradeMs: ug.timeToGradeMs,
      gradedAt: ug.createdAt,
    });

    confidenceVsUncertainty.push({
      caseCode: (c.metadata.caseCode || c.id).replace("QC-", ""),
      confidencePct: Math.round((ug.confidenceScore / 5) * 100),
      uncertaintyPct: Math.round(consensus.uncertaintyScore * 100),
      agreementPct: consensus.overallAgreementPct,
    });
  }

  const uniqueDayKeys = Array.from(new Set(userGrades.map((g) => g.createdAt.slice(0, 10)))).sort(
    (a, b) => b.localeCompare(a)
  );
  let streakDays = uniqueDayKeys.length > 0 ? 1 : 0;
  for (let i = 1; i < uniqueDayKeys.length; i++) {
    const diffDays = Math.round(
      (new Date(uniqueDayKeys[i - 1]).getTime() - new Date(uniqueDayKeys[i]).getTime()) /
        (1000 * 60 * 60 * 24)
    );
    if (diffDays <= 1) streakDays++;
    else break;
  }

  return {
    user,
    summary: {
      totalGraded: userGrades.length,
      totalActiveCases: db.cases.length,
      consensusAlignmentPct: totalChecks > 0 ? Math.round((totalMatches / totalChecks) * 100) : 0,
      calibrationStreakDays: streakDays,
      avgTimeToGradeMs: userGrades.length > 0 ? Math.round(totalTimeMs / userGrades.length) : 0,
    },
    biasIndicators: computeGraderBias(biasPairs),
    parameterBreakdown: Object.entries(paramHits)
      .filter(([, v]) => v.total > 0)
      .map(([parameter, v]) => ({
        parameter,
        alignmentPct: Math.round((v.matches / v.total) * 100),
        count: v.total,
      })),
    confidenceVsUncertainty: confidenceVsUncertainty.reverse(),
    recentAssessments,
  };
}

export async function apiGetAdminSummary() {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/admin/summary", { cache: "no-store" });
    return res.ok ? res.json() : null;
  }
  const db = loadStaticDb();
  const rows = db.cases.map((c) => {
    const grades = db.grades.filter((g) => g.caseId === c.id);
    const consensus = computeCaseConsensus(c.id, c.stageType, c.dayPostFertilization, grades);
    return {
      caseId: c.id,
      caseCode: c.metadata.caseCode || c.id,
      seriesGroupId: c.seriesGroupId,
      stageType: c.stageType,
      dayPostFertilization: c.dayPostFertilization,
      privacyVerified: c.privacyVerified,
      totalGrades: consensus.totalGrades,
      consensusLabel: consensus.consensusLabel,
      overallAgreementPct: consensus.overallAgreementPct,
      uncertaintyScore: consensus.uncertaintyScore,
      uncertaintyLevel: consensus.uncertaintyLevel,
      meanConfidence: consensus.meanConfidence,
      meanTimeMs: consensus.meanTimeMs,
      topFlags: consensus.topFlags,
    };
  });

  const totalGrades = rows.reduce((acc, r) => acc + r.totalGrades, 0);
  const highUncertaintyCases = rows.filter((r) => r.uncertaintyLevel === "HIGH").length;
  const meanLabAgreement =
    rows.length > 0
      ? Math.round(rows.reduce((acc, r) => acc + r.overallAgreementPct, 0) / rows.length)
      : 0;

  return {
    kpis: { totalCases: rows.length, totalGrades, highUncertaintyCases, meanLabAgreement },
    cases: rows,
  };
}

export function triggerResearchExport(format: "csv" | "jsonl") {
  if (!IS_STATIC_EXPORT) {
    window.location.href = `/api/admin/export?format=${format}`;
    return;
  }
  const db = loadStaticDb();
  const records = [];

  for (const c of db.cases) {
    const grades = db.grades.filter((g) => g.caseId === c.id);
    const consensus = computeCaseConsensus(c.id, c.stageType, c.dayPostFertilization, grades);
    for (const g of grades) {
      const u = db.users.find((x) => x.id === g.userId);
      if (!u?.researchConsentAt) continue;
      const flags = safeJsonParse<string[]>(g.flagsJson, []);
      records.push({
        case_id: c.id,
        series_group_id: c.seriesGroupId ?? "",
        day: c.dayPostFertilization,
        stage_type: c.stageType,
        anonymized_user_hash: simpleAnonHash(g.userId),
        experience_tier: u.experienceTier,
        gardner_exp: g.expansion ?? "",
        gardner_icm: g.icm ?? "",
        gardner_te: g.te ?? "",
        day3_cell_count: g.cellCount ?? "",
        day3_fragmentation: g.fragmentation ?? "",
        day3_symmetry: g.symmetry ?? "",
        confidence: g.confidenceScore,
        uncertainty_score: consensus.uncertaintyScore,
        time_to_grade_ms: g.timeToGradeMs,
        flags: flags.join("|"),
        created_at: g.createdAt,
      });
    }
  }

  const stamp = new Date().toISOString().slice(0, 10);
  let content = "";
  let mime = "text/csv;charset=utf-8;";
  if (format === "jsonl") {
    mime = "application/x-ndjson;charset=utf-8;";
    content =
      records.map((r) => JSON.stringify({ ...r, flags: r.flags ? r.flags.split("|") : [] })).join("\n") +
      "\n";
  } else {
    const headers = [
      "case_id", "series_group_id", "day", "stage_type", "anonymized_user_hash",
      "experience_tier", "gardner_exp", "gardner_icm", "gardner_te",
      "day3_cell_count", "day3_fragmentation", "day3_symmetry",
      "confidence", "uncertainty_score", "time_to_grade_ms", "flags", "created_at",
    ] as const;
    content =
      [headers.join(","), ...records.map((r) => headers.map((h) => escapeCsvCell(r[h])).join(","))].join(
        "\r\n"
      ) + "\r\n";
  }

  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `embryolens-qc-export-${stamp}.${format}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
