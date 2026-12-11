"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Lang = "tr" | "en";

const dictionary = {
  tr: {
    appTitle: "EmbryoLens QC",
    appSubtitle: "IVF Kalite Kontrol & Gelişim Biyolojisi Platformu",
    disclaimerShort:
      "Tanısal DEĞİLDİR — Yalnızca eğitim, embriyolog kalibrasyonu (QC) ve anonim araştırma amaçlıdır. Klinik tanı veya transfer önerisi sunmaz.",
    disclaimerTitle: "Tanısal Olmayan Eğitim & QC Platformu",
    disclaimerBody:
      "EmbryoLens QC tıbbi cihaz (SaMD) değildir. Hiçbir skor, konsensüs veya biyoloji modeli klinik tanı ya da embriyo transfer önerisi yerine geçmez.",
    nav: {
      grade: "Skorla",
      upload: "Yükle",
      atlas: "Atlas",
      stats: "İstatistik",
      admin: "Yönetim",
    },
    auth: {
      welcome: "EmbryoLens QC'ye Hoş Geldiniz",
      subtitle: "Çoklu uzman kalibrasyonu, belirsizlik analizi ve boyuna gelişim atlası.",
      quickDemoTitle: "Hızlı Demo Kullanıcısı Seç",
      quickDemoSub: "Tek tıkla tüm ekranları hazır verilerle deneyin",
      orEmail: "veya e-posta ile giriş / kayıt",
      loginTab: "Giriş Yap",
      registerTab: "Kayıt Ol",
      email: "E-posta",
      password: "Şifre",
      fullName: "Ad Soyad",
      role: "Rol",
      roleEmbryologist: "Embriyolog",
      roleAdmin: "Laboratuvar Yöneticisi",
      experienceTier: "Deneyim Düzeyi",
      consentLabel:
        "Anonimleştirilmiş skorlarımın ve gizlilikten arındırılmış görsellerimin laboratuvar kalite kontrol (QC) kıyaslaması ve non-invaziv gelişim biyolojisi yapay zeka araştırmalarında kullanılmasına onay veriyorum.",
      disclaimerConfirm:
        "Bu platformun tanısal olmayan bir eğitim/QC aracı olduğunu ve klinik karar için kullanılamayacağını anlıyorum.",
      signInBtn: "Giriş Yap",
      createAccountBtn: "Hesap Oluştur ve Başla",
      consentRequired: "Devam etmek için Araştırma Veri Onayı gereklidir.",
      logout: "Çıkış",
      switchUser: "Kullanıcı Değiştir",
      consentedBadge: "Araştırma Onaylı",
    },
    grade: {
      title: "Hızlı Mobil Kalibrasyon & QC",
      queueProgress: "Vaka",
      ungradedOnly: "Sadece Skorlanmayanlar",
      allCases: "Tüm Vakalar",
      longitudinalBadge: "Boyuna Seri",
      dayLabel: "Gün",
      hpiLabel: "saat (hpi)",
      gardnerTitle: "Gardner Blastokist Skorlaması",
      istanbulTitle: "İstanbul Konsensüsü (3. Gün Klivaj)",
      expansion: "Ekspansiyon (1–6)",
      icm: "İç Hücre Kitlesi (ICM)",
      te: "Trofektoderm (TE)",
      earlyBlastHint: "Evre 1–2 erken blastokistlerde ICM/TE isteğe bağlıdır.",
      cellCount: "Hücre Sayısı",
      fragmentation: "Fragmantasyon",
      symmetry: "Blastomer Simetrisi",
      even: "Eşit (Simetrik)",
      uneven: "Eşitsiz (Asimetrik)",
      confidence: "Skorlama Güveniniz",
      confidenceLow: "Düşük (1)",
      confidenceHigh: "Çok Yüksek (5)",
      flags: "Morfolojik İşaretler",
      submitBtn: "Skoru Kaydet ve Konsensüsü Gör",
      submitting: "Hesaplanıyor...",
      nextCaseBtn: "Sonraki Vakaya Geç",
      alreadyGraded: "Bu vakayı daha önce skorladınız — güncelleyebilir veya konsensüsü inceleyebilirsiniz.",
      openAtlas: "Gelişim Atlası",
      askAssistant: "Atlas Asistanına Sor",
      allDoneTitle: "Tüm Kalibrasyon Vakaları Tamamlandı!",
      allDoneBody: "Harika iş! Yeni vaka yükleyebilir veya mevcut vakaları tekrar inceleyebilirsiniz.",
      viewAllCases: "Tüm Vakaları Göster",
      consensusTitle: "Anlık Çoklu Uzman Konsensüsü & Belirsizlik",
      yourScore: "Sizin Skorunuz",
      peerConsensus: "Uzman Konsensüsü",
      agreement: "Uyum",
      entropyLabel: "Belirsizlik (Entropi)",
      uncertaintyLow: "Düşük Ayrışma",
      uncertaintyMedium: "Orta Ayrışma",
      uncertaintyHigh: "Yüksek Ayrışma",
      peerCount: "uzman değerlendirmesi",
      avgConfidence: "Ort. Güven",
      yourSpeed: "Skorlama Süreniz",
      learningNote: "Morfolojik & Biyolojik Not",
      noAbsoluteTruth:
        "Not: Tek bir 'mutlak doğru' yerine çoklu gözlemci dağılımı ve belirsizlik düzeyi gösterilir.",
      zoomHint: "Yakınlaştırmak için iki parmakla büyütün veya kaydırın",
      resetZoom: "Sıfırla",
      gridOverlay: "Izgara",
      contrastBoost: "Kontrast",
      trajectoryTitle: "Boyuna Yörünge (Aynı Embriyo)",
    },
    upload: {
      title: "Gizlilik Korumalı Vaka Yükleme",
      subtitle:
        "Mikroskop ekranından fotoğraf çekin veya galeriden seçin. Görsel sunucuya gönderilmeden önce tarayıcıda 100% EXIF temizlenir ve kırpma/maskeleme yapılır.",
      cameraBtn: "Kamera ile Çek",
      galleryBtn: "Galeriden Seç (Tek / Seri)",
      seriesHint: "Birden fazla görsel seçerseniz otomatik olarak boyuna seri (örn. 3. Gün → 5. Gün) olarak gruplanır.",
      sanitizerTitle: "Zorunlu İstemci Tarafı Gizlilik Temizleyici",
      exifStripped: "EXIF / GPS / Kamera Metaverisi %100 Silindi (Canvas Yeniden Kodlama)",
      toolMask: "Karart / Maskele",
      toolBlur: "Bulanıklaştır",
      toolCrop: "Kırpma Alanı",
      undo: "Geri Al",
      reset: "Sıfırla",
      applySanitizer: "Temizlemeyi Onayla",
      sanitizerHint:
        "Mikroskop monitör köşesindeki hasta adı, kimlik numarası veya tarih/saat yazılarını parmağınızla karartın ya da kırpın.",
      metadataTitle: "Vaka Metaverisi (Anonim)",
      stageType: "Evre / Seri Türü",
      stageDay3: "3. Gün Klivaj",
      stageDay5: "5–6. Gün Blastokist",
      stageSeries: "Boyuna Seri (Çoklu Gün)",
      dayNumber: "Fertilizasyon Sonrası Gün",
      hpiOptional: "Gelişim Saati (hpi — isteğe bağlı)",
      maternalAge: "Anne Yaşı Aralığı (isteğe bağlı)",
      noteOptional: "Eğitim / Gözlem Notu (isteğe bağlı)",
      privacyCheckbox:
        "Görselde hiçbir hasta tanımlayıcı metin, kimlik bilgisi veya metaveri bulunmadığını onaylıyorum.",
      uploadBtn: "Anonim Vakayı Yayınla",
      uploading: "Yükleniyor...",
      successTitle: "Vaka Başarıyla Eklendi!",
      successBody: "Gizlilik doğrulandı ve kalibrasyon kuyruğuna alındı.",
      goGrade: "Skorlamaya Git",
      uploadAnother: "Yeni Vaka Yükle",
      frameLabel: "Kare",
      removeFrame: "Kaldır",
    },
    atlas: {
      title: "Gelişim Biyolojisi Atlası & Virtual Embryo Katmanı",
      subtitle:
        "Morfolojik skorlamayı erken insan embriyogenezi, soy ayrışması (ICM/TE, Epiblast/PrE) ve T1/T2/T3 hesaplamalı kıyaslama mimarisiyle bağlayın.",
      timelineTitle: "Embriyonik Gelişim Zaman Çizelgesi",
      markerGenes: "Anahtar Belirteç Genler",
      pathways: "Biyolojik Mekanizmalar & Sinyal Yolları",
      benchmarkTitle: "Virtual Embryo Kıyaslama Arayüzü (Modüler Stub)",
      benchmarkSub:
        "Gelecekteki zamansal (T1), uzaysal-zamansal (T2) ve pertürbasyon (T3) modellerine bağlanmaya hazır TypeScript BenchmarkAdapter çıktısı.",
      tabT1: "T1 · Zamansal",
      tabT2: "T2 · Soy & Uzay",
      tabT3: "T3 · Pertürbasyon",
      selectPerturbation: "Sinyal / Gen Pertürbasyonu Seçin",
      askTitle: "Atlas Asistanına Sor",
      askSubtitle: "Yerel gelişim biyolojisi referans verisine dayalı eğitim asistanı (tanısal değildir)",
      askPlaceholder: "Örn: OCT4 ve CDX2 ayrışması ne zaman başlar?",
      send: "Gönder",
      quickPrompts: [
        "3. günde EGA ve fragmantasyon ilişkisi nedir?",
        "ICM ve TE ayrışmasında YAP1/Hippo rolü nedir?",
        "NANOG ve GATA6 arasındaki denge nasıl işler?",
        "Erken blastokistte neden yüksek gözlemci belirsizliği görülür?",
      ],
    },
    dashboard: {
      title: "Kişisel QC & Kalibrasyon Paneli",
      subtitle: "Çoklu uzman konsensüsüne göre kendi skorlama uyumunuzu ve kalibrasyon eğilimlerinizi izleyin.",
      totalGraded: "Skorlanan Vaka",
      alignmentPct: "Konsensüs Uyumu",
      streak: "Kalibrasyon Serisi",
      streakUnit: "gün",
      avgSpeed: "Ort. Skorlama Süresi",
      biasTitle: "Kişisel Kalibrasyon Eğilimi (Bias Analizi)",
      biasEmpty: "Bias analizi için en az 2 blastokist vakası skorlayın.",
      paramChartTitle: "Parametre Bazlı Konsensüs Uyumu (%)",
      confidenceChartTitle: "Vaka Bazlı Güven vs. Uzman Belirsizliği",
      recentGrades: "Son Değerlendirmeleriniz",
      openAdmin: "Lab Admin & Dışa Aktarım",
      continueGrading: "Kalibrasyona Devam Et",
    },
    admin: {
      title: "Laboratuvar QC Yönetimi & Araştırma Dışa Aktarımı",
      subtitle:
        "Vaka bazlı gözlemciler arası uyum (entropi/belirsizlik) özeti ve SHA-256 anonimleştirilmiş veri seti dışa aktarımı.",
      exportCsv: "CSV İndir",
      exportJsonl: "JSONL İndir",
      totalCases: "Toplam Aktif Vaka",
      totalGrades: "Toplam Değerlendirme",
      highUncertaintyCases: "Yüksek Belirsizlikli Vaka",
      meanLabAgreement: "Ort. Lab Uyumu",
      caseTableTitle: "Vaka Bazlı Gözlemciler Arası Uyum Özeti",
      colCase: "Vaka / Seri",
      colStage: "Evre",
      colGrades: "Skor Sayısı",
      colConsensus: "Konsensüs",
      colAgreement: "Uyum %",
      colEntropy: "Entropi",
      colUncertainty: "Belirsizlik",
      colConf: "Ort. Güven",
      privacyExportNote:
        "Dışa aktarılan tüm CSV/JSONL dosyalarında kullanıcı kimlikleri tek yönlü SHA-256 hash (`anonymized_user_hash`) ile anonimleştirilir; hiçbir e-posta veya hasta verisi bulunmaz.",
      adminNotice: "Not: Bu ekran tüm demo rollerinden önizlenebilir; üretimde LabAdmin rolüyle sınırlandırılır.",
    },
  },
  en: {
    appTitle: "EmbryoLens QC",
    appSubtitle: "IVF Lab Quality Control & Developmental Biology Platform",
    disclaimerShort:
      "NON-DIAGNOSTIC — Strictly for education, embryologist QC calibration, and anonymized research. Never provides clinical diagnosis or transfer recommendations.",
    disclaimerTitle: "Non-Diagnostic Education & QC Platform",
    disclaimerBody:
      "EmbryoLens QC is NOT a clinical medical device (SaMD). No score, consensus metric, or developmental model output should ever be used for clinical diagnosis or embryo transfer selection.",
    nav: {
      grade: "Grade",
      upload: "Upload",
      atlas: "Atlas",
      stats: "Stats",
      admin: "Admin",
    },
    auth: {
      welcome: "Welcome to EmbryoLens QC",
      subtitle: "Multi-expert grading calibration, uncertainty quantification, and longitudinal developmental atlas.",
      quickDemoTitle: "Quick Demo User Switcher",
      quickDemoSub: "Explore every screen immediately with pre-seeded lab data",
      orEmail: "or sign in / register with email",
      loginTab: "Sign In",
      registerTab: "Register",
      email: "Email",
      password: "Password",
      fullName: "Full Name",
      role: "Role",
      roleEmbryologist: "Embryologist",
      roleAdmin: "Lab Admin",
      experienceTier: "Experience Tier",
      consentLabel:
        "I confirm that my anonymized grades and privacy-sanitized uploaded images may be used for IVF laboratory QC benchmarking and non-invasive developmental biology AI research.",
      disclaimerConfirm:
        "I acknowledge this is strictly a non-diagnostic education, QC, and research platform—not a clinical device.",
      signInBtn: "Sign In",
      createAccountBtn: "Create Account & Continue",
      consentRequired: "Research Data Consent is required to continue.",
      logout: "Sign Out",
      switchUser: "Switch User",
      consentedBadge: "Research Consented",
    },
    grade: {
      title: "Fast Mobile Calibration & QC",
      queueProgress: "Case",
      ungradedOnly: "Ungraded Only",
      allCases: "All Cases",
      longitudinalBadge: "Longitudinal Series",
      dayLabel: "Day",
      hpiLabel: "hpi",
      gardnerTitle: "Gardner Blastocyst Grading",
      istanbulTitle: "Istanbul Consensus (Day 3 Cleavage)",
      expansion: "Expansion (1–6)",
      icm: "Inner Cell Mass (ICM)",
      te: "Trophectoderm (TE)",
      earlyBlastHint: "For early blastocysts (Exp 1–2), ICM/TE grades are optional.",
      cellCount: "Cell Count",
      fragmentation: "Fragmentation",
      symmetry: "Blastomere Symmetry",
      even: "Even",
      uneven: "Uneven",
      confidence: "Your Grading Confidence",
      confidenceLow: "Low (1)",
      confidenceHigh: "Very High (5)",
      flags: "Morphological Flags",
      submitBtn: "Submit Grade & Reveal Consensus",
      submitting: "Computing...",
      nextCaseBtn: "Next Case",
      alreadyGraded: "You already graded this case — update your score or inspect peer consensus below.",
      openAtlas: "Dev Atlas",
      askAssistant: "Ask Atlas Assistant",
      allDoneTitle: "All Calibration Cases Graded!",
      allDoneBody: "Great session! Upload a new anonymized case or review all cases.",
      viewAllCases: "Show All Cases",
      consensusTitle: "Instant Multi-Expert Consensus & Uncertainty",
      yourScore: "Your Score",
      peerConsensus: "Peer Consensus",
      agreement: "Agreement",
      entropyLabel: "Uncertainty (Entropy)",
      uncertaintyLow: "Low Disagreement",
      uncertaintyMedium: "Medium Disagreement",
      uncertaintyHigh: "High Disagreement",
      peerCount: "peer assessments",
      avgConfidence: "Mean Conf.",
      yourSpeed: "Time to Grade",
      learningNote: "Biological & Morphological Note",
      noAbsoluteTruth:
        "Note: Displays multi-observer consensus distribution and entropy rather than a single 'absolute truth' score.",
      zoomHint: "Pinch to zoom on mobile or scroll/drag on desktop",
      resetZoom: "Reset",
      gridOverlay: "Grid",
      contrastBoost: "Contrast",
      trajectoryTitle: "Longitudinal Trajectory (Same Embryo)",
    },
    upload: {
      title: "Privacy-Safe Mobile Case Upload",
      subtitle:
        "Capture directly from the microscope screen or select from gallery. Images are 100% EXIF-stripped and cropped/masked on-device BEFORE leaving your browser.",
      cameraBtn: "Capture with Camera",
      galleryBtn: "Gallery / Multi-File",
      seriesHint: "Selecting multiple images automatically groups them as a longitudinal sequence (e.g. Day 3 → Day 5).",
      sanitizerTitle: "Mandatory Client-Side Privacy Sanitizer",
      exifStripped: "100% EXIF / GPS / Camera Metadata Stripped (HTML5 Canvas Re-encoded)",
      toolMask: "Black-Out Mask",
      toolBlur: "Blur Brush",
      toolCrop: "Crop Box",
      undo: "Undo",
      reset: "Reset",
      applySanitizer: "Confirm Sanitized Image",
      sanitizerHint:
        "Draw over any patient name, ID, or timestamp printed on the microscope monitor corner, or crop it out.",
      metadataTitle: "Anonymized Case Metadata",
      stageType: "Stage / Series Type",
      stageDay3: "Day 3 Cleavage",
      stageDay5: "Day 5–6 Blastocyst",
      stageSeries: "Longitudinal Series (Multi-Day)",
      dayNumber: "Day Post-Fertilization",
      hpiOptional: "Hours Post-Insemination (hpi — optional)",
      maternalAge: "Maternal Age Bracket (optional)",
      noteOptional: "Educational / Morphology Note (optional)",
      privacyCheckbox:
        "I confirm no patient-identifying text or metadata is visible.",
      uploadBtn: "Publish Anonymized Case",
      uploading: "Uploading...",
      successTitle: "Case Published Safely!",
      successBody: "Privacy verified and added to the QC calibration queue.",
      goGrade: "Go to Grading",
      uploadAnother: "Upload Another",
      frameLabel: "Frame",
      removeFrame: "Remove",
    },
    atlas: {
      title: "Developmental Atlas & Virtual Embryo Layer",
      subtitle:
        "Connect routine IVF morphology with human pre-implantation lineage segregation (ICM/TE, Epiblast/PrE) and T1/T2/T3 computational benchmarks.",
      timelineTitle: "Pre-Implantation Developmental Timeline",
      markerGenes: "Key Marker Genes",
      pathways: "Biological Pathways & Lineage Events",
      benchmarkTitle: "Virtual Embryo Benchmark Layer (Modular Stub)",
      benchmarkSub:
        "Typed BenchmarkAdapter interface ready for external temporal (T1), spatiotemporal (T2), and perturbation (T3) model endpoints.",
      tabT1: "T1 · Temporal",
      tabT2: "T2 · Spatiotemporal",
      tabT3: "T3 · Perturbation",
      selectPerturbation: "Select Gene / Pathway Perturbation",
      askTitle: "Ask Atlas Assistant",
      askSubtitle: "Educational assistant grounded in local developmental reference JSON (non-diagnostic)",
      askPlaceholder: "e.g. When does OCT4 vs CDX2 segregation begin?",
      send: "Send",
      quickPrompts: [
        "How does Day 3 fragmentation relate to EGA?",
        "What is the role of Hippo/YAP1 in ICM vs TE fate?",
        "How do NANOG and GATA6 balance epiblast vs PrE?",
        "Why do early blastocysts show high observer uncertainty?",
      ],
    },
    dashboard: {
      title: "Personal QC & Calibration Dashboard",
      subtitle: "Track your consensus alignment, systematic grading tendencies, and calibration streak.",
      totalGraded: "Cases Graded",
      alignmentPct: "Consensus Alignment",
      streak: "Calibration Streak",
      streakUnit: "days",
      avgSpeed: "Avg. Time to Grade",
      biasTitle: "Personal Calibration Tendency (Bias Analysis)",
      biasEmpty: "Grade at least 2 blastocyst cases to unlock peer bias indicators.",
      paramChartTitle: "Consensus Alignment by Parameter (%)",
      confidenceChartTitle: "Your Confidence vs. Peer Uncertainty",
      recentGrades: "Recent Assessments",
      openAdmin: "Lab Admin & Research Export",
      continueGrading: "Continue Grading",
    },
    admin: {
      title: "Lab QC Overview & Research Export",
      subtitle:
        "Per-case inter-observer agreement, Shannon entropy metrics, and one-click SHA-256 anonymized dataset exports.",
      exportCsv: "Export CSV",
      exportJsonl: "Export JSONL",
      totalCases: "Active Cases",
      totalGrades: "Total Grades",
      highUncertaintyCases: "High-Disagreement Cases",
      meanLabAgreement: "Mean Lab Agreement",
      caseTableTitle: "Per-Case Inter-Observer Agreement Summary",
      colCase: "Case / Series",
      colStage: "Stage",
      colGrades: "Grades",
      colConsensus: "Consensus",
      colAgreement: "Agree %",
      colEntropy: "Entropy",
      colUncertainty: "Disagreement",
      colConf: "Mean Conf.",
      privacyExportNote:
        "All CSV/JSONL exports replace user IDs with one-way salted SHA-256 hashes (`anonymized_user_hash`) — zero emails or PHI are ever exported.",
      adminNotice: "Note: Previewable across demo roles; restricted to LabAdmin in production deployments.",
    },
  },
} as const;

export type TranslationDict = (typeof dictionary)["tr"] | (typeof dictionary)["en"];

interface I18nContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  t: TranslationDict;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("tr");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("embryolens_lang");
      if (saved === "tr" || saved === "en") {
        setLangState(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      window.localStorage.setItem("embryolens_lang", l);
    } catch {
      // ignore
    }
  };

  const toggleLang = () => setLang(lang === "tr" ? "en" : "tr");

  return (
    <I18nContext.Provider value={{ lang, setLang, toggleLang, t: dictionary[lang] }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
