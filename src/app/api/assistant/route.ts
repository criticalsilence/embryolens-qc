import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { benchmarkAdapter } from "@/lib/benchmark";
import { safeJsonParse } from "@/lib/utils";

/**
 * Grounded local developmental biology assistant stub ("Ask Atlas Assistant").
 * Cleanly structured to swap in an LLM or Virtual Embryo agent backend later
 * while enforcing the strict Non-Diagnostic Education & QC boundary.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const question = String(body.question || "").trim();
    const lang = body.lang === "en" ? "en" : "tr";
    const stageKey = body.stageKey ? String(body.stageKey) : undefined;

    if (!question) {
      return NextResponse.json({ error: "Question is required." }, { status: 400 });
    }

    const qLower = question.toLowerCase();

    // Strict Non-Diagnostic guardrail for clinical/transfer queries
    const clinicalKeywords = [
      "transfer",
      "implant",
      "hamile",
      "gebelik",
      "pregnant",
      "pregnancy",
      "select",
      "seçmeli",
      "hangisini",
      "euploid",
      "aneuploid",
      "diagnos",
      "tanı",
      "tedavi",
    ];
    if (clinicalKeywords.some((kw) => qLower.includes(kw))) {
      return NextResponse.json({
        reply:
          lang === "tr"
            ? "⚠️ EmbryoLens QC kesinlikle tanısal olmayan bir eğitim ve laboratuvar kalite kontrol (QC) platformudur. Embriyo transfer seçimi, gebelik olasılığı veya klinik tanı hakkında öneri üretemem. Bunun yerine ilgili gelişim evresinin morfolojik kriterleri, soy belirteç genleri (OCT4, CDX2, NANOG, GATA6) veya gözlemciler arası belirsizlik kaynakları hakkında bilgi verebilirim."
            : "⚠️ EmbryoLens QC is strictly a non-diagnostic education, QC calibration, and research platform. I cannot provide clinical diagnoses, transfer recommendations, or pregnancy predictions. I can gladly explain morphological grading criteria, lineage marker genes (OCT4, CDX2, NANOG, GATA6), or sources of inter-observer uncertainty.",
        groundedStages: [],
        benchmarkRef: null,
        mode: "non-diagnostic-guardrail",
      });
    }

    const stages = await prisma.atlasStage.findMany({ orderBy: { orderIndex: "asc" } });

    // Score each stage against user prompt keywords + optional active stageKey
    const scored = stages
      .map((s) => {
        const markers = safeJsonParse<
          Array<{ symbol: string; lineage: string; roleTr: string; roleEn: string }>
        >(s.markerGenesJson, []);
        const pathways = safeJsonParse<
          Array<{ name: string; timingHpi: string; detailTr: string; detailEn: string }>
        >(s.pathwaysJson, []);

        const blob = [
          s.stageKey,
          s.titleTr,
          s.titleEn,
          s.summaryTr,
          s.summaryEn,
          ...markers.flatMap((m) => [m.symbol, m.lineage, m.roleTr, m.roleEn]),
          ...pathways.flatMap((p) => [p.name, p.detailTr, p.detailEn]),
        ]
          .join(" ")
          .toLowerCase();

        const tokens = qLower.split(/[^a-z0-9çğıöşü]+/i).filter((t) => t.length >= 3);
        let score = stageKey && s.stageKey === stageKey ? 2 : 0;
        for (const tok of tokens) {
          if (blob.includes(tok)) score += 3;
        }
        return { stage: s, markers, pathways, score };
      })
      .sort((a, b) => b.score - a.score);

    const top = scored[0];
    const t2 = await benchmarkAdapter.predictSpatiotemporalT2({
      stageKey: top?.stage.stageKey || "expanded_blastocyst",
    });

    let reply = "";

    if (qLower.includes("belirsiz") || qLower.includes("uncertaint") || qLower.includes("entrop")) {
      reply =
        lang === "tr"
          ? `**Gözlemciler Arası Belirsizlik (Entropi) Neden Önemlidir?**\n\nTek bir odak düzleminde alınan 2B IVF mikroskopi görüntülerinde özellikle erken blastokistlerde (Evre 2 vs 3) ve A/B sınırındaki ICM/TE değerlendirmelerinde embriyologlar arası ayrışma biyolojik olarak doğaldır. EmbryoLens QC, tek bir 'mutlak skor' yerine normalize Shannon entropisi ($0.00–1.00$) ve uzman dağılım yüzdelerini raporlayarak laboratuvar kalibrasyonunu güçlendirir.`
          : `**Why Inter-Observer Uncertainty (Entropy) Matters**\n\nIn single focal-plane 2D IVF microscopy, borderline states—such as Expansion 2 vs 3 cavitation or ICM/TE Grade A vs B—naturally produce inter-observer variance. Rather than asserting a single 'absolute truth', EmbryoLens QC reports normalized Shannon entropy (0.00–1.00) alongside peer consensus distributions to guide calibration.`;
    } else if (top) {
      const title = lang === "tr" ? top.stage.titleTr : top.stage.titleEn;
      const summary = lang === "tr" ? top.stage.summaryTr : top.stage.summaryEn;
      const markerLines = top.markers
        .map((m) => `• **${m.symbol}** (${m.lineage}): ${lang === "tr" ? m.roleTr : m.roleEn}`)
        .join("\n");
      const pathwayLines = top.pathways
        .map((p) => `• **${p.name}** (${p.timingHpi}): ${lang === "tr" ? p.detailTr : p.detailEn}`)
        .join("\n");

      reply =
        lang === "tr"
          ? `### ${title}\n\n${summary}\n\n**Anahtar Belirteç Genler:**\n${markerLines}\n\n**Mekanizmalar & Sinyal Yolları:**\n${pathwayLines}\n\n*Referans: Yerel Gelişim Atlası + ${benchmarkAdapter.name} T2 uzaysal-zamansal soy önizlemesi (Eğitim/QC amaçlıdır, tanısal değildir).*`
          : `### ${title}\n\n${summary}\n\n**Key Marker Genes:**\n${markerLines}\n\n**Pathways & Lineage Events:**\n${pathwayLines}\n\n*Grounded in local Developmental Atlas + ${benchmarkAdapter.name} T2 lineage stub (Educational/QC reference only — non-diagnostic).*`;
    } else {
      reply =
        lang === "tr"
          ? "Gelişim evreleri, OCT4/CDX2/NANOG/GATA6 belirteçleri veya Gardner / İstanbul Konsensüsü kalibrasyon kuralları hakkında soru sorabilirsiniz."
          : "Ask me about pre-implantation stages, OCT4/CDX2/NANOG/GATA6 lineage markers, or Gardner / Istanbul Consensus calibration criteria.";
    }

    return NextResponse.json({
      reply,
      groundedStages: top ? [top.stage.stageKey] : [],
      benchmarkRef: t2,
      mode: "local-atlas-grounded-stub",
    });
  } catch (err) {
    console.error("POST /api/assistant error:", err);
    return NextResponse.json({ error: "Assistant stub failed." }, { status: 500 });
  }
}
