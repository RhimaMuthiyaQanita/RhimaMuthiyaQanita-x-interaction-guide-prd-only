import { useEffect, useMemo, useRef, useState } from "react";

type FeatureId = "like" | "reply" | "retweet" | "quotes" | "bookmark" | "share";
type Section = "beranda" | "panduan" | "perbandingan" | "simulator" | "kuis" | "progres" | "detail";
type Progress = { viewed: FeatureId[]; quizComplete: boolean; latestScore: number | null };
type SimulatedActivity = { id: number; kind: "reply" | "retweet" | "quotes"; text?: string };
type ComposerKind = "reply" | "quotes" | null;

const simulatedPostText = "Baru tahu kalau jalan kaki 20 menit sehari bisa bantu jaga suasana hati. Mulai pelan-pelan juga nggak apa-apa 🌿";

type Feature = {
  id: FeatureId;
  name: string;
  short: string;
  what: string;
  result: string;
  example: string;
  tip: string;
  color: string;
};

const features: Feature[] = [
  {
    id: "like", name: "Like", short: "Tunjukkan apresiasi", color: "coral",
    what: "Like adalah interaksi untuk menunjukkan apresiasi terhadap sebuah post. Like berbeda dari Bookmark, yang dipakai untuk menyimpan post agar bisa dirujuk lagi nanti.",
    result: "X memperkenalkan bagian History yang, tergantung versi aplikasi dan ketersediaan rollout, dapat menggabungkan Bookmarks, Likes, Videos, dan Articles. Jika History tersedia, post yang kamu Like mungkin bisa ditemukan di sana. Riwayat Likes dalam pengalaman History bersifat pribadi bagi pemilik akun; hal ini khusus untuk History, bukan klaim tentang semua tampilan Like di X.",
    example: "Teman membagikan foto kucing yang lucu? Tekan Like untuk menunjukkan apresiasi tanpa perlu menulis balasan.",
    tip: "Like menyatakan apresiasi, bukan selalu berarti kamu setuju dengan semua isi post.",
  },
  {
    id: "reply", name: "Reply", short: "Balas dan ikut berbincang", color: "blue",
    what: "Reply digunakan untuk membalas sebuah post dan memulai atau melanjutkan percakapan.",
    result: "Balasanmu muncul dalam rangkaian percakapan bersama post tersebut dan dapat dilihat orang lain.",
    example: "Ada yang bertanya rekomendasi tempat makan? Gunakan Reply untuk menjawab langsung di percakapannya.",
    tip: "Balasan biasanya terlihat oleh publik. Periksa isi dan nada tulisanmu sebelum mengirim.",
  },
  {
    id: "retweet", name: "Retweet", short: "Bagikan tanpa komentar", color: "green",
    what: "Retweet membagikan kembali post orang lain ke audiensmu tanpa menambahkan tulisan sendiri.",
    result: "Post asli muncul di timeline pengikutmu dengan penanda bahwa kamu membagikannya.",
    example: "Kamu menemukan pengumuman penting yang ingin diketahui pengikutmu? Gunakan Retweet agar pesan aslinya tersebar.",
    tip: "Retweet menyebarkan isi post apa adanya. Pastikan kamu nyaman membagikan pesan tersebut.",
  },
  {
    id: "quotes", name: "Quotes Retweet", short: "Bagikan dengan pendapatmu", color: "purple",
    what: "Quotes Retweet membagikan post orang lain sambil menambahkan komentar atau konteks darimu.",
    result: "Komentarmu tampil bersama post asli, sehingga audiens bisa melihat post sumber dan pendapatmu.",
    example: "Bagikan tips yang kamu temukan lalu tambahkan pengalaman atau alasan mengapa tips itu berguna.",
    tip: "Post sumber tetap menjadi bagian dari Quotes Retweet. Komentarmu tidak menggantikan isinya.",
  },
  {
    id: "bookmark", name: "Bookmark", short: "Simpan untuk nanti", color: "amber",
    what: "Bookmark digunakan untuk menyimpan post agar bisa kamu rujuk atau baca lagi nanti. Fungsinya berbeda dari Like, yang menunjukkan apresiasi.",
    result: "Post masuk ke daftar Bookmark pribadimu dan tidak dibagikan ke timeline pengikut. X memperkenalkan History yang pada versi dan rollout tertentu dapat menggabungkan Bookmarks, Likes, Videos, dan Articles; jika tersedia, kamu mungkin bisa menemukan post tersimpan melalui History.",
    example: "Menemukan resep yang ingin dicoba akhir pekan ini? Simpan dengan Bookmark supaya mudah dicari lagi.",
    tip: "Bookmark bersifat pribadi dan berbeda dari Like yang menunjukkan apresiasi.",
  },
  {
    id: "share", name: "Share", short: "Kirim ke tempat lain", color: "slate",
    what: "Share membantu membagikan tautan post ke aplikasi lain atau menyalin tautannya.",
    result: "Orang lain bisa membuka post melalui tautan yang kamu bagikan, sesuai ketersediaan post tersebut.",
    example: "Kamu ingin mengirim post informatif ke grup keluarga? Gunakan Share untuk menyalin tautan atau memilih aplikasi.",
    tip: "Share berbeda dari Retweet: tautan dikirim ke tempat lain, bukan otomatis tampil di timeline pengikutmu.",
  },
];

const questions = [
  {
    prompt: "Kamu ingin menyimpan resep untuk dibaca akhir pekan nanti. Fitur mana yang tepat?",
    options: ["Like", "Bookmark", "Reply", "Retweet"], answer: 1,
    explain: "Bookmark menyimpan post secara pribadi agar mudah dibuka lagi nanti.",
  },
  {
    prompt: "Kamu ingin menyebarkan pengumuman tanpa menambahkan komentar. Pilih apa?",
    options: ["Quotes Retweet", "Reply", "Retweet", "Share"], answer: 2,
    explain: "Retweet membagikan post asli ke audiensmu tanpa menambahkan tulisan.",
  },
  {
    prompt: "Bagaimana cara membagikan repost sekaligus komentar didalam akun kita?",
    options: ["Like", "Quotes Retweet", "Bookmark", "Retweet"], answer: 1,
    explain: "Quotes Retweet menampilkan post asli bersama komentar atau konteks darimu.",
  },
  {
    prompt: "Kamu ingin menjawab pertanyaan di dalam percakapan sebuah post. Gunakan…",
    options: ["Reply", "Share", "Like", "Bookmark"], answer: 0,
    explain: "Reply digunakan untuk membalas post dan melanjutkan percakapan.",
  },
  {
    prompt: "Tindakan mana yang menunjukkan apresiasi dengan cepat?",
    options: ["Share", "Retweet", "Like", "Quotes Retweet"], answer: 2,
    explain: "Like adalah cara cepat menunjukkan apresiasi. Like tidak selalu berarti setuju.",
  },
  {
    prompt: "Kamu ingin mengirim tautan post ke grup chat. Fitur yang sesuai adalah…",
    options: ["Reply", "Share", "Like", "Bookmark"], answer: 1,
    explain: "Share membantu mengirim tautan post ke aplikasi lain atau menyalinnya.",
  },
];

const navItems: { id: Section; label: string; icon: string }[] = [
  { id: "beranda", label: "Beranda", icon: "⌂" },
  { id: "panduan", label: "Panduan fitur", icon: "▤" },
  { id: "perbandingan", label: "Bandingkan", icon: "⇄" },
  { id: "simulator", label: "Simulator", icon: "◉" },
  { id: "kuis", label: "Kuis", icon: "✓" },
  { id: "progres", label: "Progres belajar", icon: "▥" },
];

const defaultProgress: Progress = { viewed: [], quizComplete: false, latestScore: null };

function readProgress(): Progress {
  try {
    const stored = localStorage.getItem("x-guide-progress");
    if (!stored) return defaultProgress;
    const parsed: unknown = JSON.parse(stored);
    if (!parsed || typeof parsed !== "object") return defaultProgress;
    const value = parsed as Partial<Progress>;
    return {
      viewed: Array.isArray(value.viewed) ? value.viewed.filter((id): id is FeatureId => features.some((feature) => feature.id === id)) : [],
      quizComplete: value.quizComplete === true,
      latestScore: typeof value.latestScore === "number" && Number.isFinite(value.latestScore) ? value.latestScore : null,
    };
  } catch (error) {
    console.warn("Progres belajar tidak dapat dibaca dari penyimpanan lokal.", error);
    return defaultProgress;
  }
}

function Icon({ id, size = 20 }: { id: FeatureId | "home" | "book" | "compare" | "quiz" | "progress" | "arrow" | "check" | "spark"; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    like: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />,
    reply: <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" /></>,
    retweet: <><path d="m17 1 4 4-4 4" /><path d="M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></>,
    quotes: <><path d="M3 21c3-1 5-3.3 5-7V5H2v7h4c0 3-1 5-3 6v3Zm12 0c3-1 5-3.3 5-7V5h-6v7h4c0 3-1 5-3 6v3Z" /></>,
    bookmark: <path d="M6 4.8A1.8 1.8 0 0 1 7.8 3h8.4A1.8 1.8 0 0 1 18 4.8V21l-6-4-6 4V4.8Z" />,
    share: <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.7 10.7 6.6-3.4m-6.6 6 6.6 3.4" /></>,
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v12h14V9M9 21v-7h6v7" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z" /><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h8" /></>,
    compare: <><path d="M7 3v18M17 3v18M3 7l4-4 4 4M13 17l4 4 4-4" /></>,
    quiz: <><path d="m5 12 4 4L19 6" /><circle cx="12" cy="12" r="10" /></>,
    progress: <><path d="M4 19V5m0 14h17" /><path d="m7 15 4-4 3 2 6-7" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 1 2.5 2.5 1-2.5 1L19 21l-1-2.5-2.5-1 2.5-1L19 14Z" /></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[id]}</svg>;
}

function App() {
  const [section, setSection] = useState<Section>("beranda");
  const [selectedFeature, setSelectedFeature] = useState<FeatureId>("like");
  const [progress, setProgress] = useState<Progress>(readProgress);
  const [liked, setLiked] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [reposted, setReposted] = useState(false);
  const [quoteText, setQuoteText] = useState("");
  const [replyText, setReplyText] = useState("");
  const [activeComposer, setActiveComposer] = useState<ComposerKind>(null);
  const [activities, setActivities] = useState<SimulatedActivity[]>([]);
  const [simFeedback, setSimFeedback] = useState("Coba salah satu tombol di bawah post untuk melihat apa yang terjadi.");
  const nextActivityId = useRef(0);
  const [answers, setAnswers] = useState<(number | null)[]>(Array(questions.length).fill(null));
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem("x-guide-progress", JSON.stringify(progress));
    } catch (error) {
      console.warn("Progres belajar tidak dapat disimpan di browser ini.", error);
    }
  }, [progress]);

  const score = useMemo(() => answers.reduce<number>((total, answer, index) => total + (answer === questions[index].answer ? 1 : 0), 0), [answers]);
  const completion = Math.round(((progress.viewed.length + (progress.quizComplete ? 1 : 0)) / (features.length + 1)) * 100);

  function navigate(next: Section) {
    setSection(next);
    if (next === "detail") {
      setProgress((current) => ({ ...current, viewed: current.viewed.includes(selectedFeature) ? current.viewed : [...current.viewed, selectedFeature] }));
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openFeature(id: FeatureId) {
    setSelectedFeature(id);
    setProgress((current) => ({ ...current, viewed: current.viewed.includes(id) ? current.viewed : [...current.viewed, id] }));
    setSection("detail");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function finishQuiz() {
    setSubmitted(true);
    setProgress((current) => ({ ...current, quizComplete: true, latestScore: Math.round((score / questions.length) * 100) }));
  }

  function retryQuiz() {
    setAnswers(Array(questions.length).fill(null));
    setSubmitted(false);
  }

  function openComposer(kind: Exclude<ComposerKind, null>) {
    setActiveComposer(kind);
    setReplyText("");
    setQuoteText("");
    setSimFeedback(kind === "reply"
      ? "Tulis balasan untuk melanjutkan percakapan pada post asli."
      : "Tambahkan komentarmu; post asli akan ditampilkan di bawahnya.");
  }

  function cancelComposer() {
    if (activeComposer === "reply") setSimFeedback("Balasan dibatalkan. Belum ada Reply yang disimulasikan.");
    if (activeComposer === "quotes") setSimFeedback("Quotes Retweet dibatalkan. Belum ada post kutipan yang disimulasikan.");
    setActiveComposer(null);
    setReplyText("");
    setQuoteText("");
  }

  function submitReply() {
    const text = replyText.trim();
    if (!text) return;
    setActivities((current) => [{ id: nextActivityId.current++, kind: "reply", text }, ...current]);
    setActiveComposer(null);
    setReplyText("");
    setSimFeedback("Reply berhasil disimulasikan. Balasanmu tampil di Aktivitas simulasi dan terhubung ke post Andi.");
  }

  function submitQuote() {
    const text = quoteText.trim();
    if (!text) return;
    setActivities((current) => [{ id: nextActivityId.current++, kind: "quotes", text }, ...current]);
    setActiveComposer(null);
    setQuoteText("");
    setSimFeedback("Quotes Retweet berhasil disimulasikan. Komentarmu tampil bersama post asli di Aktivitas simulasi.");
  }

  function toggleRetweet() {
    setActiveComposer(null);
    setReplyText("");
    setQuoteText("");
    if (reposted) {
      setReposted(false);
      setActivities((current) => current.filter((activity) => activity.kind !== "retweet"));
      setSimFeedback("Retweet dibatalkan. Post asli dihapus dari Aktivitas simulasi.");
      return;
    }
    setReposted(true);
    setActivities((current) => [{ id: nextActivityId.current++, kind: "retweet" }, ...current.filter((activity) => activity.kind !== "retweet")]);
    setSimFeedback("Retweet berhasil disimulasikan. Post asli dibagikan tanpa komentar dan tampil di Aktivitas simulasi.");
  }

  const activeFeature = features.find((feature) => feature.id === selectedFeature) ?? features[0];
  const answeredAll = answers.every((answer) => answer !== null);
  const navigation = (
    <nav className="nav-list" aria-label="Navigasi utama">
      {navItems.map((item) => (
        <button key={item.id} className={`nav-item ${section === item.id || (section === "detail" && item.id === "panduan") ? "active" : ""}`} onClick={() => navigate(item.id)}>
          <span className="nav-icon">{item.icon}</span><span>{item.label}</span>
          {item.id === "progres" && progress.quizComplete && <span className="nav-dot" aria-label="Kuis selesai" />}
        </button>
      ))}
    </nav>
  );

  return (
    <div className="app-shell">
      <header className="mobile-header">
        <button className="brand brand-button" onClick={() => navigate("beranda")} aria-label="Ke beranda"><span className="brand-mark">x</span><span>X Interaction Guide</span></button>
        <button className="mobile-progress" onClick={() => navigate("progres")} aria-label={`Progres belajar ${completion}%`}><span>{completion}%</span><span className="tiny-progress"><i style={{ width: `${completion}%` }} /></span></button>
      </header>
      <aside className="sidebar">
        <button className="brand brand-button" onClick={() => navigate("beranda")}><span className="brand-mark">x</span><span className="brand-name">interaction<br />guide</span></button>
        <div className="sidebar-label">MENU BELAJAR</div>
        {navigation}
        <div className="sidebar-bottom">
          <div className="mini-progress-heading"><span>Progres belajar</span><strong>{completion}%</strong></div>
          <div className="progress-track"><span style={{ width: `${completion}%` }} /></div>
          <p>{progress.viewed.length} dari 6 fitur dipelajari</p>
          <div className="sidebar-note"><span className="note-spark">✳</span><span>Belajar santai,<br />satu fitur setiap kali.</span></div>
        </div>
        <div className="sidebar-foot">Panduan independen · Bukan produk X</div>
      </aside>
      <main className="main-content">
        <div className="topbar"><div className="breadcrumbs">Belajar <span>/</span> <b>{section === "detail" ? activeFeature.name : navItems.find((item) => item.id === section)?.label ?? "Beranda"}</b></div><div className="topbar-right"><span className="online-dot" /> Ruang belajar pribadi</div></div>
        <div className="content-wrap">
          {section === "beranda" && (
            <section className="home-page">
              <div className="hero">
                <div className="hero-copy">
                  <div className="eyebrow"><span className="eyebrow-dot" /> PANDUAN INTERAKTIF</div>
                  <h1>Lebih paham<br />interaksi di <span>X.</span></h1>
                  <p>Kenali fungsi setiap tombol, coba langsung lewat simulasi, dan temukan cara berinteraksi yang paling pas buatmu.</p>
                  <button className="button button-dark" onClick={() => navigate("panduan")}>Mulai belajar <Icon id="arrow" size={17} /></button>
                  <div className="hero-note"><span className="check-bubble"><Icon id="check" size={13} /></span> Gratis, santai, dan tanpa perlu akun X</div>
                </div>
                <div className="hero-visual" aria-label="Ilustrasi post dan tombol interaksi">
                  <div className="decor decor-one" /><div className="decor decor-two" />
                  <div className="orbit orbit-one" /><div className="orbit orbit-two" />
                  <div className="floating-icon float-heart"><Icon id="like" size={21} /></div>
                  <div className="floating-icon float-bookmark"><Icon id="bookmark" size={20} /></div>
                  <div className="float-spark">✳</div>
                  <div className="sample-post">
                    <div className="post-user"><div className="avatar avatar-sample">N</div><div><strong>Nadia Putri</strong><small>@nadiabelajar · 2j</small></div><span className="post-menu">···</span></div>
                    <p>Hal kecil yang kita pelajari hari ini bisa jadi hal besar esok hari. 🌱</p>
                    <div className="sample-actions"><span><Icon id="reply" size={16} /> 8</span><span><Icon id="retweet" size={16} /> 12</span><span className="sample-liked"><Icon id="like" size={16} /> 24</span><span><Icon id="share" size={16} /></span></div>
                  </div>
                  <div className="hero-caption"><span className="caption-line" /> ruang aman untuk mencoba</div>
                </div>
              </div>
              <div className="section-intro"><div><div className="eyebrow muted-eyebrow">MULAI DARI SINI</div><h2>Belajar sesuai ritmemu</h2></div><p>Singkat, jelas, dan bisa langsung dicoba.</p></div>
              <div className="learning-cards">
                <button className="learning-card" onClick={() => navigate("panduan")}><span className="card-icon card-icon-blue"><Icon id="book" size={22} /></span><span className="card-number">01 — KENALI</span><strong>Panduan fitur</strong><span className="card-desc">Pahami 6 tombol interaksi, satu per satu.</span><span className="card-link">Lihat panduan <Icon id="arrow" size={15} /></span></button>
                <button className="learning-card" onClick={() => navigate("perbandingan")}><span className="card-icon card-icon-green"><Icon id="compare" size={22} /></span><span className="card-number">02 — PAHAMI</span><strong>Bandingkan</strong><span className="card-desc">Lihat perbedaan fitur yang mirip.</span><span className="card-link">Bandingkan fitur <Icon id="arrow" size={15} /></span></button>
                <button className="learning-card" onClick={() => navigate("simulator")}><span className="card-icon card-icon-yellow"><span className="play-symbol">▶</span></span><span className="card-number">03 — COBA</span><strong>Simulator</strong><span className="card-desc">Latihan langsung tanpa risiko.</span><span className="card-link">Coba simulator <Icon id="arrow" size={15} /></span></button>
                <button className="learning-card" onClick={() => navigate("kuis")}><span className="card-icon card-icon-lilac"><Icon id="quiz" size={22} /></span><span className="card-number">04 — CEK PEMAHAMAN</span><strong>Kuis singkat</strong><span className="card-desc">Uji pemahamanmu dengan 6 soal.</span><span className="card-link">Mulai kuis <Icon id="arrow" size={15} /></span></button>
              </div>
              <div className="home-bottom"><div className="bottom-quote"><span className="quote-mark">“</span><p>Setiap tombol punya tujuan berbeda.<br /><b>Yuk, cari tahu kapan harus menggunakannya.</b></p><span className="quote-decoration">✳</span></div><button className="progress-teaser" onClick={() => navigate("progres")}><span className="teaser-icon"><Icon id="progress" size={21} /></span><span><b>Perjalanan belajarmu</b><small>Lihat fitur yang sudah kamu pelajari</small></span><span className="teaser-percent">{completion}% <Icon id="arrow" size={15} /></span></button></div>
            </section>
          )}

          {section === "panduan" && (
            <section>
              <PageHeading eyebrow="KENALI FITURNYA" title="Enam cara untuk berinteraksi." description="Tiap tombol punya fungsi dan hasil yang berbeda. Pilih satu untuk melihat penjelasan dan contoh penggunaannya." />
              <div className="feature-grid">{features.map((feature, index) => <FeatureCard key={feature.id} feature={feature} index={index} viewed={progress.viewed.includes(feature.id)} onClick={() => openFeature(feature.id)} />)}</div>
              <div className="callout-row"><span className="callout-icon"><Icon id="spark" size={20} /></span><p><b>Masih bingung memilih?</b> Coba lihat perbandingan fitur yang mirip supaya makin jelas.</p><button className="text-button" onClick={() => navigate("perbandingan")}>Lihat perbandingan <Icon id="arrow" size={15} /></button></div>
            </section>
          )}

          {section === "detail" && (
            <section className="detail-page">
              <button className="back-link" onClick={() => navigate("panduan")}>← Kembali ke panduan fitur</button>
              <div className={`detail-banner ${activeFeature.color}`}>
                <div className="feature-icon detail-icon"><Icon id={activeFeature.id} size={29} /></div>
                <div><div className="eyebrow">PANDUAN FITUR · {String(features.findIndex((feature) => feature.id === activeFeature.id) + 1).padStart(2, "0")}</div><h1>{activeFeature.name}</h1><p>{activeFeature.short}</p></div>
                <div className="detail-stamp">X</div>
              </div>
              <div className="detail-columns">
                <div className="detail-main">
                  <div className="detail-block"><span className="detail-index">01</span><div><h2>Apa fungsinya?</h2><p>{activeFeature.what}</p></div></div>
                  <div className="detail-block"><span className="detail-index">02</span><div><h2>Apa yang terjadi?</h2><p>{activeFeature.result}</p></div></div>
                  <div className="example-box"><span className="example-label">CONTOH SEHARI-HARI</span><p>{activeFeature.example}</p></div>
                </div>
                <aside className="tip-card"><div className="tip-icon"><Icon id="spark" size={20} /></div><div className="tip-label">INGAT YA</div><p>{activeFeature.tip}</p><div className="detail-pagination"><button onClick={() => openFeature(features[(features.findIndex((item) => item.id === activeFeature.id) + 5) % 6].id)} aria-label="Fitur sebelumnya">←</button><span>{features.findIndex((item) => item.id === activeFeature.id) + 1} / 6</span><button onClick={() => openFeature(features[(features.findIndex((item) => item.id === activeFeature.id) + 1) % 6].id)} aria-label="Fitur selanjutnya">→</button></div></aside>
              </div>
              <div className="detail-bottom"><span>Ingin mencoba langsung?</span><button className="button button-dark" onClick={() => navigate("simulator")}>Ke simulator <Icon id="arrow" size={16} /></button><button className="text-button" onClick={() => navigate("panduan")}>Lihat semua fitur</button></div>
            </section>
          )}

          {section === "perbandingan" && (
            <section>
              <PageHeading eyebrow="BEDAKAN YANG MIRIP" title="Pilih yang paling pas." description="Beberapa fitur sekilas terlihat serupa, tapi tujuan dan hasilnya berbeda. Bandingkan di sini." />
              <div className="comparison-list">
                <Comparison title="Like vs Bookmark" intro="Like menunjukkan apresiasi; Bookmark menyimpan post untuk dirujuk lagi nanti." left="like" right="bookmark" rows={[["Tujuan", "Menunjukkan apresiasi", "Menyimpan untuk referensi nanti"], ["Di History", "Riwayat Like di History bersifat pribadi bagi pemilik akun, jika fitur tersedia.", "Bookmark dapat ditemukan melalui History jika fitur tersedia."], ["Pakai saat…", "Kamu ingin memberi apresiasi", "Kamu ingin membaca atau merujuk post lagi"]]} note="X memperkenalkan bagian History yang dapat menggabungkan Bookmarks, Likes, Videos, dan Articles. Isi dan ketersediaannya bergantung pada versi aplikasi serta rollout fitur. Keterangan privasi riwayat Like di atas berlaku untuk pengalaman History." />
                <Comparison title="Retweet vs Quotes Retweet" intro="Keduanya membagikan post, dengan atau tanpa tambahan darimu." left="retweet" right="quotes" rows={[["Tujuan", "Membagikan post apa adanya", "Membagikan post dengan komentar"], ["Ada tulisan darimu?", "Tidak", "Ya, kamu bisa menambahkan konteks"], ["Pakai saat…", "Pesan aslinya sudah cukup", "Kamu ingin memberi pendapat atau konteks"]]} />
                <Comparison title="Reply vs Retweet" intro="Satu melanjutkan percakapan, satu menyebarkan post." left="reply" right="retweet" rows={[["Tujuan", "Membalas dan berbincang", "Membagikan post ke audiensmu"], ["Hasilnya", "Balasan tampil di percakapan", "Post asli tampil di timeline pengikut"], ["Pakai saat…", "Kamu ingin menjawab atau merespons", "Kamu ingin orang lain melihat post itu"]]} />
              </div>
              <div className="comparison-reminder"><span>✳</span><div><b>Ringkasnya:</b> Reply untuk bicara, Retweet untuk membagikan, Quotes Retweet untuk membagikan sambil berkomentar.</div></div>
            </section>
          )}

          {section === "simulator" && (
            <section>
              <PageHeading eyebrow="RUANG LATIHAN" title="Coba sendiri, aman kok." description="Gunakan tombol di post simulasi ini. Tidak ada tindakan yang dikirim ke X atau akun sungguhan." />
              <div className="simulator-layout">
                <div className="simulator-main">
                  <div className="simulator-label"><span className="simulation-dot" /> SIMULASI POST</div>
                  <article className="sim-post">
                    <div className="sim-user"><div className="avatar avatar-illustration">A</div><div><strong>Andi Pratama <span className="verified">✓</span></strong><small>@andibelajar · 2 jam</small></div><button className="quiet-menu" aria-label="Menu post">···</button></div>
                    <p className="sim-copy">{simulatedPostText}</p>
                    <div className="post-illustration"><div className="sun" /><div className="hill hill-back" /><div className="hill hill-front" /><div className="walkway" /><span className="illustration-caption">LANGKAH KECIL, DAMPAK BESAR</span></div>
                    <div className="post-stats"><span>{8 + activities.filter((activity) => activity.kind === "reply").length} balasan</span><span>{12 + Number(reposted)} Retweet</span><span>{24 + Number(liked)} Like</span></div>
                    <div className="sim-actions">
                      <button className={activeComposer === "reply" ? "active blue-text" : ""} onClick={() => openComposer("reply")} aria-label="Balas post"><Icon id="reply" /><span>Balas</span></button>
                      <button className={reposted ? "active green-text" : ""} onClick={toggleRetweet} aria-label="Retweet"><Icon id="retweet" /><span>Retweet</span></button>
                      <button className={liked ? "active coral-text" : ""} onClick={() => { setLiked(!liked); setSimFeedback(liked ? "Like simulasi dibatalkan." : "Like menunjukkan apresiasi. Jika History tersedia, riwayat Like di sana bersifat pribadi bagi pemilik akun."); }} aria-label="Like"><Icon id="like" /><span>Like</span></button>
                      <button className={bookmarked ? "active amber-text" : ""} onClick={() => { setBookmarked(!bookmarked); setSimFeedback(bookmarked ? "Bookmark simulasi dihapus. Like dan Bookmark tetap merupakan interaksi yang berbeda." : "Post disimpan di Bookmark simulasi untuk referensi nanti. Kamu mungkin menemukannya lewat History jika tersedia."); }} aria-label="Bookmark"><Icon id="bookmark" /><span>Simpan</span></button>
                      <button className={activeComposer === "quotes" ? "active purple-text" : ""} onClick={() => openComposer("quotes")} aria-label="Quotes Retweet"><Icon id="quotes" /><span>Kutip</span></button>
                      <button onClick={() => setSimFeedback("Share menyiapkan tautan post untuk dibagikan ke aplikasi lain. Simulasi ini tidak mengirim tautan sungguhan.")} aria-label="Share"><Icon id="share" /><span>Share</span></button>
                    </div>
                    {activeComposer === "reply" && <div className="composer-card reply-composer"><div className="composer-heading"><span className="composer-kind">REPLY</span><button className="composer-cancel" onClick={cancelComposer}>Batal</button></div><p className="composer-prompt">Membalas post Andi Pratama</p><OriginalPostPreview /><div className="composer-input-row"><div className="avatar avatar-you">K</div><textarea value={replyText} onChange={(event) => setReplyText(event.target.value)} placeholder="Tulis balasanmu…" aria-label="Tulis balasan simulasi" /><button className="small-primary" disabled={!replyText.trim()} onClick={submitReply}>Reply</button></div></div>}
                    {activeComposer === "quotes" && <div className="composer-card quote-compose"><div className="composer-heading"><span className="composer-kind">QUOTES RETWEET</span><button className="composer-cancel" onClick={cancelComposer}>Batal</button></div><label htmlFor="quote-text">Tambahkan komentarmu di atas post asli</label><textarea id="quote-text" value={quoteText} onChange={(event) => setQuoteText(event.target.value)} placeholder="Apa yang ingin kamu tambahkan?" /><OriginalPostPreview /><button className="small-primary" disabled={!quoteText.trim()} onClick={submitQuote}>Post Quote</button></div>}
                  </article>
                  <div className="simulation-feedback" role="status"><span className="feedback-icon"><Icon id="spark" size={17} /></span><span><b>Yang terjadi:</b> {simFeedback}</span></div>
                  <SimulatedActivityList activities={activities} />
                </div>
                <aside className="simulator-side"><span className="side-eyebrow">RUANG AMAN</span><h3>Semua hanya latihan.</h3><p>Tombol-tombol di sini tidak menghubungkanmu ke X. Coba, ubah pilihanmu, dan lihat feedback-nya.</p><div className="safe-list"><span><Icon id="check" size={16} /> Tidak perlu akun</span><span><Icon id="check" size={16} /> Tidak ada post sungguhan</span><span><Icon id="check" size={16} /> Bisa dicoba berkali-kali</span></div><button className="text-button" onClick={() => navigate("kuis")}>Siap tes pemahaman? <Icon id="arrow" size={15} /></button></aside>
              </div>
            </section>
          )}

          {section === "kuis" && (
            <section>
              <PageHeading eyebrow="CEK PEMAHAMAN" title="Sudah makin paham?" description="Jawab 6 pertanyaan singkat. Pilih jawaban yang paling sesuai, lalu lihat hasil dan penjelasannya." />
              {!submitted ? <>
                <div className="quiz-progress"><span>PERTANYAAN</span><strong>{answers.filter((answer) => answer !== null).length} <i>/ 6</i></strong><div className="progress-track"><span style={{ width: `${(answers.filter((answer) => answer !== null).length / questions.length) * 100}%` }} /></div></div>
                <div className="quiz-list">{questions.map((question, index) => <fieldset className="question-card" key={question.prompt}><legend><span className="question-number">0{index + 1}</span><span>{question.prompt}</span></legend><div className="answer-list">{question.options.map((option, optionIndex) => <label key={option} className={`answer-option ${answers[index] === optionIndex ? "selected" : ""}`}><input type="radio" name={`question-${index}`} checked={answers[index] === optionIndex} onChange={() => setAnswers((current) => current.map((value, i) => i === index ? optionIndex : value))} /><span className="radio-custom" /><span>{option}</span></label>)}</div></fieldset>)}</div>
                <div className="quiz-submit"><span>{answeredAll ? "Semua jawaban sudah terisi." : `Pilih jawaban untuk ${questions.length - answers.filter((answer) => answer !== null).length} pertanyaan lagi.`}</span><button className="button button-dark" disabled={!answeredAll} onClick={finishQuiz}>Lihat hasil <Icon id="arrow" size={16} /></button></div>
              </> : <QuizResult score={score} answers={answers} onRetry={retryQuiz} onGuide={() => navigate("panduan")} />}
            </section>
          )}

          {section === "progres" && (
            <section>
              <PageHeading eyebrow="PERJALANANMU" title="Lihat sejauh mana kamu belajar." description="Progres tersimpan di browser ini, jadi kamu bisa kembali kapan saja. Tidak perlu membuat akun." />
              <div className="progress-overview"><div className="progress-ring" style={{ "--progress": `${completion * 3.6}deg` } as React.CSSProperties}><div><strong>{completion}%</strong><span>SELESAI</span></div></div><div className="overview-copy"><span className="side-eyebrow">LANGKAH DEMI LANGKAH</span><h2>{completion === 100 ? "Keren, semua materi selesai!" : completion > 0 ? "Kamu sudah mulai!" : "Perjalananmu dimulai di sini."}</h2><p>{progress.viewed.length} dari 6 fitur sudah kamu buka{progress.quizComplete ? ", dan kuis sudah kamu selesaikan." : ". Lanjutkan belajar untuk melengkapi progresmu."}</p><button className="button button-dark" onClick={() => navigate(progress.viewed.length < 6 ? "panduan" : "kuis")}>{progress.viewed.length < 6 ? "Lanjutkan belajar" : "Coba kuis"} <Icon id="arrow" size={16} /></button></div></div>
              <div className="progress-detail-grid"><div className="progress-panel"><div className="panel-title"><span>Materi fitur</span><small>{progress.viewed.length}/6</small></div>{features.map((feature) => <button className="progress-feature" key={feature.id} onClick={() => openFeature(feature.id)}><span className={`progress-feature-icon ${feature.color}`}><Icon id={feature.id} size={17} /></span><span><b>{feature.name}</b><small>{feature.short}</small></span><span className={`completion-check ${progress.viewed.includes(feature.id) ? "done" : ""}`}>{progress.viewed.includes(feature.id) && <Icon id="check" size={14} />}</span></button>)}</div>
                <div className="progress-panel quiz-progress-panel"><div className="panel-title"><span>Kuis pemahaman</span><span className={`status-pill ${progress.quizComplete ? "complete" : ""}`}>{progress.quizComplete ? "Selesai" : "Belum mulai"}</span></div><div className="quiz-summary-art"><span className="summary-check"><Icon id="quiz" size={28} /></span><span className="summary-spark">✳</span><span className="summary-line" /></div><h3>{progress.quizComplete ? "Kuis sudah dikerjakan" : "Uji pemahamanmu"}</h3><p>{progress.quizComplete ? "Kamu bisa mengulang kuis kapan saja untuk mencoba lagi." : "Jawab 6 pertanyaan untuk melihat seberapa jauh pemahamanmu."}</p>{progress.latestScore !== null && <div className="latest-score"><span>Nilai terakhir</span><b>{progress.latestScore}<small>/100</small></b></div>}<button className="text-button" onClick={() => navigate("kuis")}>{progress.quizComplete ? "Ulangi kuis" : "Mulai kuis"} <Icon id="arrow" size={15} /></button></div></div>
              <div className="privacy-note"><span>🔒</span><span><b>Progresmu bersifat pribadi.</b> Data disimpan hanya di browser perangkat ini dan tidak dikirim ke mana pun.</span></div>
            </section>
          )}
          <footer className="page-footer"><span>Belajar interaksi di X, dengan lebih percaya diri.</span><span>Panduan independen · Tidak berafiliasi dengan X</span></footer>
        </div>
      </main>
      <nav className="mobile-nav" aria-label="Navigasi bawah">{navItems.map((item) => <button key={item.id} className={section === item.id || (section === "detail" && item.id === "panduan") ? "active" : ""} onClick={() => navigate(item.id)}><span>{item.icon}</span><small>{item.id === "perbandingan" ? "Bandingkan" : item.id === "progres" ? "Progres" : item.label}</small></button>)}</nav>
    </div>
  );
}

function PageHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="page-heading"><div className="eyebrow muted-eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>;
}

function FeatureCard({ feature, index, viewed, onClick }: { feature: Feature; index: number; viewed: boolean; onClick: () => void }) {
  return <button className={`feature-card ${feature.color}`} onClick={onClick}><div className="feature-card-top"><span className="feature-icon"><Icon id={feature.id} size={23} /></span><span className="feature-order">0{index + 1}</span></div><h2>{feature.name}</h2><p>{feature.short}</p><div className="feature-card-footer"><span>{viewed ? <><Icon id="check" size={14} /> Sudah dipelajari</> : "Pelajari fitur"}</span><span className="circle-arrow"><Icon id="arrow" size={15} /></span></div></button>;
}

function Comparison({ title, intro, left, right, rows, note }: { title: string; intro: string; left: FeatureId; right: FeatureId; rows: [string, string, string][]; note?: string }) {
  const a = features.find((item) => item.id === left)!;
  const b = features.find((item) => item.id === right)!;
  return <article className="comparison-card"><div className="comparison-heading"><div><h2>{title}</h2><p>{intro}</p></div><div className="vs-badge">VS</div></div><div className="compare-columns"><div className={`compare-feature ${a.color}`}><span className="feature-icon"><Icon id={a.id} size={20} /></span><strong>{a.name}</strong></div><div className={`compare-feature ${b.color}`}><span className="feature-icon"><Icon id={b.id} size={20} /></span><strong>{b.name}</strong></div></div><div className="comparison-rows">{rows.map(([label, leftText, rightText]) => <div className="comparison-row" key={label}><span className="row-label">{label}</span><span>{leftText}</span><span>{rightText}</span></div>)}</div>{note && <p className="comparison-note"><b>Catatan History:</b> {note}</p>}</article>;
}

function OriginalPostPreview() {
  return <div className="original-post-preview"><div className="original-post-author"><div className="avatar avatar-illustration">A</div><div><strong>Andi Pratama <span className="verified">✓</span></strong><small>@andibelajar · 2 jam</small></div></div><p>{simulatedPostText}</p></div>;
}

function SimulatedActivityList({ activities }: { activities: SimulatedActivity[] }) {
  return <section className="activity-section" aria-labelledby="activity-heading"><div className="activity-section-heading"><div><span className="side-eyebrow">HASIL LATIHAN</span><h2 id="activity-heading">Aktivitas simulasi</h2></div><span className="activity-count">{activities.length} aktivitas</span></div>{activities.length === 0 ? <p className="activity-empty">Reply, Retweet, atau Quotes Retweet yang kamu simulasikan akan muncul di sini.</p> : <div className="activity-list">{activities.map((activity) => <article className={`activity-card activity-${activity.kind}`} key={activity.id}><div className="activity-card-heading"><span className={`activity-kind-icon ${activity.kind}`}><Icon id={activity.kind === "reply" ? "reply" : activity.kind === "retweet" ? "retweet" : "quotes"} size={15} /></span><strong>{activity.kind === "reply" ? "Reply · Kamu membalas Andi" : activity.kind === "retweet" ? "Retweet · Dibagikan tanpa komentar" : "Quotes Retweet · Dengan komentarmu"}</strong></div>{activity.kind === "quotes" && <p className="activity-commentary">{activity.text}</p>}<OriginalPostPreview />{activity.kind === "reply" && <div className="reply-result"><div className="avatar avatar-you">K</div><div><span>Balasanmu</span><p>{activity.text}</p></div></div>}</article>)}</div>}</section>;
}

function QuizResult({ score, answers, onRetry, onGuide }: { score: number; answers: (number | null)[]; onRetry: () => void; onGuide: () => void }) {
  const percent = Math.round((score / questions.length) * 100);
  const resultTitle = score === questions.length ? "Sempurna! Kamu menguasainya." : score >= 4 ? "Bagus! Kamu sudah paham." : "Terus belajar, kamu pasti bisa.";
  return <div className="result-wrap"><div className="result-card"><div className={`result-medal ${percent >= 70 ? "good" : ""}`}><span>{percent >= 70 ? "✳" : "↗"}</span><strong>{percent}<small>%</small></strong></div><div className="eyebrow muted-eyebrow">HASIL KUIS</div><h2>{resultTitle}</h2><p>Kamu menjawab {score} dari {questions.length} pertanyaan dengan benar.</p><div className="score-stats"><div><b>{score}</b><span>Benar</span></div><div><b>{questions.length - score}</b><span>Perlu dipelajari</span></div><div><b>{questions.length}</b><span>Total soal</span></div></div><div className="result-actions"><button className="button button-dark" onClick={onRetry}>Coba lagi <span>↻</span></button><button className="button button-light" onClick={onGuide}>Pelajari fitur <Icon id="arrow" size={15} /></button></div></div><div className="answer-review"><div className="review-title"><h3>Yuk, cek jawabanmu</h3><span>PEMBAHASAN</span></div>{questions.map((question, index) => { const correct = answers[index] === question.answer; return <div className="review-item" key={question.prompt}><span className={`review-mark ${correct ? "right" : "wrong"}`}>{correct ? "✓" : "!"}</span><div><b>{question.prompt}</b><p>Jawabanmu: {question.options[answers[index] ?? -1] ?? "Belum dijawab"}. {correct ? "Benar! " : `Belum tepat. Jawaban yang tepat: ${question.options[question.answer]}. `}{question.explain}</p></div></div>; })}</div></div>;
}

export default App;
