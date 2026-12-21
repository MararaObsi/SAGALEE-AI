import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  AudioWaveform,
  Bell,
  Check,
  ChevronDown,
  Clock3,
  Download,
  FileAudio,
  FolderOpen,
  Globe2,
  Headphones,
  HelpCircle,
  Home,
  Languages,
  Menu,
  Music2,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  WandSparkles,
  X,
} from "lucide-react";

import { checkBackendConnection, transformLyrics, transcribeAudio, uploadAudio } from "./services/api";

const languages = [
  { code: "am", name: "Amharic", native: "\u12A0\u121B\u122D\u129B" },
  { code: "om", name: "Afaan Oromoo", native: "Afaan Oromoo" },
  { code: "en", name: "English", native: "English" },
];

const emptyLyrics = { original: "", transliteration: "", translation: "" };
const HISTORY_KEY = "sagale-ai-projects-v1";

function readHistory() {
  try {
    const value = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function formatTranslations(translations) {
  return Object.entries(translations || {})
    .filter(([, text]) => Boolean(text?.trim()))
    .map(([code, text]) => `${languages.find((language) => language.code === code)?.name || code}\n${text}`)
    .join("\n\n────────────────────────\n\n");
}

function App() {
  const fileInput = useRef(null);
  const audioRef = useRef(null);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [activePage, setActivePage] = useState("Studio");
  const [file, setFile] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [sourceLanguage, setSourceLanguage] = useState("auto");
  const [targets, setTargets] = useState(["om", "en"]);
  const [activeTab, setActiveTab] = useState("original");
  const [lyrics, setLyrics] = useState(emptyLyrics);
  const [notice, setNotice] = useState("");
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [history, setHistory] = useState(readHistory);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentProjectId, setCurrentProjectId] = useState(null);
  const [currentSongName, setCurrentSongName] = useState("");
  const [modal, setModal] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [backendStatus, setBackendStatus] = useState("checking");
  const [backendProvider, setBackendProvider] = useState("openai");
  const [profileName, setProfileName] = useState(() => localStorage.getItem("sagale-profile-name") || "Studio user");
  const [nameDraft, setNameDraft] = useState(profileName);
  const [motionEnabled, setMotionEnabled] = useState(() => localStorage.getItem("sagale-motion") !== "off");

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 50)));
    } catch {
      console.warn("Unable to save project history to browser storage.");
    }
  }, [history]);

  // Attach the selected file to the native audio player.
  useEffect(() => {
    const audio = audioRef.current;
    if (!file || !audio) return;
    const url = URL.createObjectURL(file);
    audio.src = url;

    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Check backend connection
  useEffect(() => {
    checkBackendConnection()
      .then((data) => {
        setBackendStatus("online");
        setBackendProvider(data.aiProvider || "openai");
      })
      .catch(() => setBackendStatus("offline"));
  }, []);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setModal("");
        setNotificationsOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, []);

  // Automatically clear notifications
  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(() => setNotice(""), 4000);

    return () => clearTimeout(timer);
  }, [notice]);

  const formatTime = (time) => {
    if (!Number.isFinite(time)) return "00:00";

    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);

    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  // Handle audio file selection
  const handleFile = (selectedFile) => {
    if (!selectedFile) return;

    const valid = /\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(
      selectedFile.name
    );

    if (!valid) {
      setNotice("Please select a supported audio file.");
      return;
    }

    if (selectedFile.size > 25 * 1024 * 1024) {
      setNotice("Your audio file must be smaller than 25 MB.");
      return;
    }

    setFile(selectedFile);
    setCurrentSongName(selectedFile.name);
    setUploadedFile(null);
    setCurrentTime(0);
    setDuration(0);
    setPlaying(false);
    setMuted(false);
    setLyrics(emptyLyrics);
    setCurrentProjectId(null);

    setNotice("Your song has been added to the studio.");
  };

  // Upload selected audio to the backend
  const handleUpload = async () => {
    if (!file) {
      setNotice("Please select a song before uploading.");
      return;
    }

    if (uploadedFile) {
      setNotice("This song has already been uploaded.");
      return;
    }

    setUploading(true);
    setNotice("Uploading your song to SAGALE AI...");

    try {
      const result = await uploadAudio(file);
      setUploadedFile(result.file);
      setNotice("Your song was uploaded successfully!");
    } catch (error) {
      setNotice(error.message || "Unable to upload your song.");
    } finally {
      setUploading(false);
    }
  };

  // Play and pause audio
  const togglePlay = async () => {
    if (!audioRef.current) {
      setNotice("Upload a song before playing audio.");
      return;
    }

    if (audioRef.current.paused) {
      try {
        await audioRef.current.play();
        setPlaying(true);
      } catch {
        setNotice("Unable to play this audio file.");
      }
    } else {
      audioRef.current.pause();
      setPlaying(false);
    }
  };

  // Select translation languages
  const toggleTarget = (code) => {
    setTargets((current) =>
      current.includes(code)
        ? current.filter((item) => item !== code)
        : [...current, code]
    );
  };

  // Prepare song
  const handlePrepare = async () => {
    if (!file) {
      setNotice("Select a song first to prepare your project.");
      return;
    }
    if (processing) return;
    if (!targets.length) {
      setNotice("Choose at least one translation language.");
      return;
    }
    setProcessing(true);
    setNotice("Transcribing your song...");
    try {
      const result = await transcribeAudio(file, sourceLanguage);
      const detectedCode = result.detectedLanguages?.[0]?.code;
      const effectiveSourceLanguage = sourceLanguage !== "auto"
        ? sourceLanguage
        : languages.some((language) => language.code === detectedCode)
          ? detectedCode
          : /[\u1200-\u137f]/u.test(result.transcription) ? "am" : "auto";
      const completedLyrics = { original: result.transcription, transliteration: "", translation: "" };
      setSourceLanguage(effectiveSourceLanguage);
      setLyrics(completedLyrics);
      setActiveTab("original");
      setNotice("Transcription complete. Preparing selected language versions...");
      try {
        const transformed = await transformLyrics(result.transcription, effectiveSourceLanguage, targets);
        completedLyrics.transliteration = transformed.transliteration || "";
        completedLyrics.translation = formatTranslations(transformed.translations);
        setLyrics({ ...completedLyrics });
        setNotice(completedLyrics.transliteration || completedLyrics.translation
          ? "Your song is ready. You can edit, copy, and export each result."
          : "Your transcription is ready. No additional language versions were needed.");
      } catch (error) {
        setNotice(`Lyrics were transcribed, but language processing failed: ${error.message}`);
      }
      const project = {
        id: crypto.randomUUID(),
        name: file.name,
        createdAt: new Date().toISOString(),
        sourceLanguage: effectiveSourceLanguage,
        targetLanguages: [...targets],
        lyrics: { ...completedLyrics },
      };
      setHistory((current) => [project, ...current].slice(0, 50));
      setCurrentProjectId(project.id);
    } catch (error) {
      setNotice(error.message || "Unable to process this song.");
    } finally {
      setProcessing(false);
    }
  };

  const openProject = (project) => {
    setCurrentProjectId(project.id);
    setLyrics(project.lyrics);
    setSourceLanguage(project.sourceLanguage || "auto");
    setTargets(project.targetLanguages || []);
    setCurrentSongName(project.name);
    setActivePage("Studio");
    setActiveTab("original");
    setNotice(`Opened ${project.name}.`);
  };

  const deleteProject = (id) => {
    setHistory((current) => current.filter((project) => project.id !== id));
    if (currentProjectId === id) {
      setCurrentProjectId(null);
      setLyrics(emptyLyrics);
    }
    setNotice("Project removed from history.");
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(lyrics[activeTab] || "");
      setNotice("Lyrics copied to clipboard.");
    } catch {
      setNotice("Clipboard access was blocked by your browser.");
    }
  };

  // Export lyrics
  const handleExport = () => {
    if (!Object.values(lyrics).some((value) => value.trim())) {
      setNotice("There are no lyrics to export yet.");
      return;
    }
    const content = [
      "SAGALE AI - SONG LYRICS",
      `Song: ${currentSongName || file?.name || "Untitled song"}`,
      "",
      "ORIGINAL LYRICS",
      lyrics.original,
      "",
      "TRANSLITERATION",
      lyrics.transliteration,
      "",
      "TRANSLATION",
      lyrics.translation,
    ].join("\n");

    const blob = new Blob([content], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${(currentSongName || file?.name || "sagale-lyrics").replace(/\.[^.]+$/, "")}-lyrics.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    setNotice("Your lyrics have been exported.");
  };

  // Decorative waveform
  const waveform = Array.from({ length: 90 }, (_, i) =>
    12 + Math.abs(Math.sin(i * 0.37) * Math.cos(i * 0.13)) * 78
  );

  const navItems = [
    { name: "Studio", icon: Home },
    { name: "My Projects", icon: FolderOpen },
    { name: "History", icon: Clock3 },
  ];

  const closeMobile = () => setMobileOpen(false);
  const pageMotion = motionEnabled ? "sagale-enter" : "";
  const saveProfileName = () => {
    const nextName = nameDraft.trim().slice(0, 32) || "Studio user";
    setProfileName(nextName);
    localStorage.setItem("sagale-profile-name", nextName);
    setModal("");
    setNotice("Your profile name was saved.");
  };

  return (
    <div className={`min-h-screen overflow-x-hidden bg-[#080d19] text-white ${motionEnabled ? "" : "motion-off"}`}>
      {/* Background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className={`absolute -left-40 top-0 h-[450px] w-[450px] rounded-full bg-violet-700/10 blur-[130px] ${motionEnabled ? "sagale-orb" : ""}`} />
        <div className={`absolute -right-40 top-[35%] h-[450px] w-[450px] rounded-full bg-indigo-600/10 blur-[140px] ${motionEnabled ? "sagale-orb sagale-orb-delay" : ""}`} />
      </div>

      <div className="relative flex min-h-screen">
        {/* Mobile backdrop */}
        {mobileOpen && (
          <button
            aria-label="Close menu"
            onClick={closeMobile}
            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col border-r border-white/10 bg-[#0c1221] transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-[82px] items-center justify-between border-b border-white/[0.07] px-6">
            <button onClick={() => { setActivePage("Studio"); closeMobile(); }} className="flex items-center gap-3 text-left">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-900/40">
                <AudioWaveform size={24} />
              </div>

              <div>
                <p className="text-lg font-extrabold tracking-tight">
                  SAGALE<span className="text-violet-400"> AI</span>
                </p>

                <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-slate-500">
                  Music language studio
                </p>
              </div>
            </button>

            <button
              onClick={closeMobile}
              className="rounded-lg p-2 text-slate-400 hover:bg-white/5 lg:hidden"
              aria-label="Close sidebar"
            >
              <X size={20} />
            </button>
          </div>

          <div className="px-5 pt-8">
            <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">
              Workspace
            </p>

            {navItems.map(({ name, icon: Icon }) => (
              <button
                key={name}
                onClick={() => {
                  setActivePage(name);
                  closeMobile();
                }}
                className={`mb-2 flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold transition ${
                  activePage === name
                    ? "border border-violet-400/20 bg-gradient-to-r from-violet-500/20 to-indigo-500/10 text-violet-200 shadow-lg shadow-violet-950/10"
                    : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                <Icon size={19} />
                {name}

                {activePage === name && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-violet-400" />
                )}
              </button>
            ))}
          </div>

          <div className="px-5 pt-8">
            <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">
              Preferences
            </p>

            <button
              onClick={() => { setModal("settings"); closeMobile(); }}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-white/[0.05] hover:text-white"
            >
              <Settings size={19} />
              Settings
            </button>

            <button
              onClick={() => { setModal("help"); closeMobile(); }}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-white/[0.05] hover:text-white"
            >
              <HelpCircle size={19} />
              Help center
            </button>
          </div>

          <div className="mt-auto p-5">
            <div className="relative overflow-hidden rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-600/25 via-indigo-600/10 to-[#111827] p-5">
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-violet-400/20 blur-2xl" />

              <div className="relative">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-violet-400/15 text-violet-300">
                  <Sparkles size={19} />
                </div>

                <p className="text-sm font-bold">
                  Music without barriers.
                </p>

                <p className="mt-2 text-xs leading-5 text-slate-400">
                  Discover the meaning behind every song.
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-3 border-t border-white/[0.07] pt-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-violet-400/30 bg-violet-500/15 font-bold text-violet-200">
                S
              </div>

              <div>
                <p className="max-w-28 truncate text-sm font-semibold">{profileName}</p>
                <p className="text-xs text-slate-500">
                  Personal workspace
                </p>
              </div>

              <button
                onClick={() => { setNameDraft(profileName); setModal("profile"); }}
                className="ml-auto text-slate-500 hover:text-white"
                aria-label="Profile options"
              >
                <ChevronDown size={18} />
              </button>
            </div>
          </div>
        </aside>

        {/* Main area */}
        <main className="min-w-0 flex-1">
          {/* Top navigation */}
          <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#080d19]/85 backdrop-blur-2xl">
            <div className="flex h-[76px] items-center justify-between gap-4 px-4 sm:px-7 lg:px-10">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setMobileOpen(true)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-violet-400/40 hover:text-white lg:hidden"
                  aria-label="Open navigation menu"
                >
                  <Menu size={21} />
                </button>

                <div>
                  <p className="text-sm font-bold">{activePage}</p>

                  <p className="hidden text-xs text-slate-500 sm:block">
                    Your personal music workspace
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-4">
                <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 md:flex">
                  <Search size={16} className="text-slate-500" />

                    <input
                      value={searchTerm}
                      onChange={(event) => {
                        setSearchTerm(event.target.value);
                        if (event.target.value) setActivePage("My Projects");
                      }}
                      placeholder="Search projects..."
                      className="w-32 bg-transparent text-xs outline-none placeholder:text-slate-500"
                    />
                </div>

                <button
                  onClick={() => setNotificationsOpen((open) => !open)}
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-400 transition hover:text-white"
                  aria-label="Notifications"
                >
                  <Bell size={18} />

                  {history.length > 0 && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-violet-400" />}
                </button>

                <button onClick={() => { setNameDraft(profileName); setModal("profile"); }} aria-label="Open profile settings" className="flex h-10 w-10 items-center justify-center rounded-full border border-violet-400/30 bg-gradient-to-br from-violet-500/30 to-indigo-500/20 text-sm font-bold text-violet-200 transition hover:scale-105">
                  {profileName.charAt(0).toUpperCase()}
                </button>
              </div>
            </div>
            {notificationsOpen && (
              <div className="absolute right-4 top-[68px] z-50 w-[min(340px,calc(100vw-2rem))] rounded-2xl border border-white/10 bg-[#111827] p-4 shadow-2xl sm:right-8">
                <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-bold">Recent activity</h3><button onClick={() => setNotificationsOpen(false)} aria-label="Close notifications" className="rounded-lg p-1 text-slate-400 hover:bg-white/5"><X size={16} /></button></div>
                {history.length ? <button onClick={() => { openProject(history[0]); setNotificationsOpen(false); }} className="w-full rounded-xl border border-white/[0.07] bg-white/[0.03] p-3 text-left"><p className="text-xs font-semibold text-violet-200">Latest song processed</p><p className="mt-1 truncate text-sm">{history[0].name}</p><p className="mt-1 text-[11px] text-slate-500">{new Date(history[0].createdAt).toLocaleString()}</p></button> : <p className="rounded-xl bg-white/[0.03] p-3 text-xs text-slate-400">No processed songs yet. Your completed work will show here.</p>}
                <p className="mt-3 text-[11px] text-slate-500">Backend: <span className={backendStatus === "online" ? "text-emerald-300" : backendStatus === "offline" ? "text-rose-300" : "text-amber-300"}>{backendStatus === "online" ? "Connected" : backendStatus === "offline" ? "Unavailable" : "Checking…"}</span></p>
              </div>
            )}
          </header>

          <div className="mx-auto max-w-[1500px] px-4 py-7 sm:px-7 sm:py-9 lg:px-10">
            {/* Premium hero section */}
            <section className={`relative mb-8 overflow-hidden rounded-[28px] border border-violet-400/15 bg-gradient-to-br from-[#21194a] via-[#171c3b] to-[#101a2b] p-6 shadow-2xl shadow-violet-950/20 sm:p-9 lg:p-11 ${pageMotion}`}>
              <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-violet-500/20 blur-[90px]" />

              <div className="pointer-events-none absolute bottom-[-120px] right-[25%] h-64 w-64 rounded-full bg-indigo-500/15 blur-[80px]" />

              <div className="relative grid items-center gap-8 lg:grid-cols-[1.4fr_0.6fr]">
                <div>
                  <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/10 px-4 py-2 text-xs font-semibold text-violet-200">
                    <Sparkles size={15} />
                    YOUR AI MUSIC WORKSPACE
                  </div>

                  <h1 className="max-w-2xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-[58px]">
                    Every song has a story.

                    <span className="mt-1 block bg-gradient-to-r from-violet-300 via-purple-300 to-indigo-300 bg-clip-text text-transparent">
                      Understand every word.
                    </span>
                  </h1>

                  <p className="mt-5 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
                    Transform music into written lyrics, explore transliteration,
                    and understand songs in the languages you love.
                  </p>

                  <div className="mt-8 flex flex-wrap gap-3">
                    <button
                      onClick={() => fileInput.current?.click()}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3.5 text-sm font-bold shadow-lg shadow-violet-950/40 transition hover:-translate-y-0.5 hover:from-violet-500 hover:to-indigo-500"
                    >
                      <Plus size={18} />
                      New song project
                    </button>

                    <button
                      onClick={() => setActivePage("My Projects")}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/[0.05] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
                    >
                      <FolderOpen size={17} />
                      My projects
                    </button>
                  </div>
                </div>

                <div className="hidden justify-center lg:flex">
                  <div className="relative flex h-56 w-56 items-center justify-center rounded-full border border-violet-300/20 bg-violet-400/[0.05] shadow-[0_0_80px_rgba(139,92,246,0.12)]">
                    <div className="absolute inset-5 rounded-full border border-violet-300/20" />

                    <div className="absolute inset-10 rounded-full border border-violet-300/20" />

                      <div className={`flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-2xl shadow-violet-950/60 ${motionEnabled ? "sagale-float" : ""}`}>
                      <AudioLines size={43} />
                    </div>

                    <div className="absolute -right-3 top-10 rounded-xl border border-white/10 bg-[#171a39] p-3 text-violet-300 shadow-xl">
                      <Languages size={22} />
                    </div>

                    <div className="absolute -bottom-1 left-1 rounded-xl border border-white/10 bg-[#171a39] p-3 text-indigo-300 shadow-xl">
                      <Headphones size={22} />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Overview cards */}
            <div className={`mb-8 grid gap-4 sm:grid-cols-3 ${motionEnabled ? "sagale-stagger" : ""}`}>
              <OverviewCard
                icon={Music2}
                label="Current project"
                value={file ? "1 song loaded" : "No song loaded"}
                color="violet"
              />

              <OverviewCard
                icon={Globe2}
                label="Available languages"
                value="3 languages"
                color="indigo"
              />

              <OverviewCard
                icon={AudioLines}
                label="Studio status"
                value="Ready to create"
                color="emerald"
              />
            </div>

            {activePage !== "Studio" ? (
              <section className="rounded-2xl border border-white/10 bg-[#101827]/90 p-5 shadow-xl sm:p-7">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold">{activePage}</h2>
                    <p className="mt-1 text-sm text-slate-500">Your processed songs are saved in this browser.</p>
                  </div>
                  <div className="flex gap-2">
                    {history.length > 0 && <button onClick={() => { if (window.confirm("Clear all saved project history from this browser?")) { setHistory([]); setCurrentProjectId(null); setNotice("All saved project history was cleared."); } }} className="rounded-xl border border-rose-400/20 px-4 py-2.5 text-sm font-semibold text-rose-200">Clear history</button>}
                    <button onClick={() => setActivePage("Studio")} className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold">Back to studio</button>
                  </div>
                </div>
                {history.filter((project) => project.name.toLowerCase().includes(searchTerm.toLowerCase())).length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/10 px-5 py-12 text-center text-sm text-slate-500">
                    {searchTerm ? "No saved songs match your search." : "No processed songs yet. Prepare a song to add it here."}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {history.filter((project) => project.name.toLowerCase().includes(searchTerm.toLowerCase())).map((project) => (
                      <article key={project.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-white/[0.07] bg-[#0b1220] p-4">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300"><FileAudio size={20} /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm font-semibold">{project.name}</h3>
                          <p className="mt-1 text-xs text-slate-500">{new Date(project.createdAt).toLocaleString()} · {project.lyrics.original.length.toLocaleString()} characters transcribed</p>
                        </div>
                        <button onClick={() => openProject(project)} className="rounded-lg border border-violet-400/20 px-3 py-2 text-xs font-semibold text-violet-200">Open lyrics</button>
                        <button onClick={() => deleteProject(project.id)} aria-label={`Delete ${project.name} from history`} className="rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-300"><X size={17} /></button>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            ) : (
            /* Main workspace */
            <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.75fr)]">
              <div className="min-w-0 space-y-6">
                {/* Audio card */}
                <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101827]/90 shadow-xl shadow-black/10">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-5 sm:px-7">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/25 to-indigo-500/10 text-violet-300">
                        <AudioWaveform size={22} />
                      </div>

                      <div>
                        <h2 className="font-bold">Audio workspace</h2>

                        <p className="mt-1 text-xs text-slate-500">
                          Upload and preview your song
                        </p>
                      </div>
                    </div>

                    <span className="rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-1.5 text-[11px] font-semibold text-emerald-300">
                      {file ? "Audio loaded" : "Waiting for audio"}
                    </span>
                  </div>

                  <div className="p-5 sm:p-7">
                    {!file ? (
                      <button
                        onClick={() => fileInput.current?.click()}
                        onDragOver={(event) => {
                          event.preventDefault();
                          setDragging(true);
                        }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={(event) => {
                          event.preventDefault();
                          setDragging(false);
                          handleFile(event.dataTransfer.files?.[0]);
                        }}
                        className={`group flex min-h-[260px] w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 text-center transition ${
                          dragging
                            ? "border-violet-400 bg-violet-500/10"
                            : "border-slate-600/70 bg-[#0b1220]/70 hover:border-violet-400/70 hover:bg-violet-500/[0.04]"
                        }`}
                      >
                        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-500/20 to-indigo-500/10 text-violet-300 shadow-lg shadow-violet-950/20 transition group-hover:scale-105">
                          <Upload size={29} />
                        </div>

                        <h3 className="text-base font-bold">
                          Drop your song here
                        </h3>

                        <p className="mt-2 text-sm text-slate-400">
                          Or click to browse your computer
                        </p>

                        <span className="mt-5 rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2 text-xs text-slate-400">
                          MP3 · WAV · M4A · AAC · OGG · FLAC
                        </span>

                        <span className="mt-3 text-[11px] text-slate-600">
                          Maximum file size: 25 MB
                        </span>
                      </button>
                    ) : (
                      <>
                    <div className="flex items-center gap-4">
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/25 to-indigo-500/10 text-violet-300">
                            <FileAudio size={27} />
                          </div>

                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-sm font-bold">
                              {file.name}
                            </h3>

                            <p className="mt-1 text-xs text-slate-500">
                              {(file.size / (1024 * 1024)).toFixed(2)} MB · Audio file
                            </p>
                          </div>

                          <button
                            onClick={() => {
                              setFile(null);
                              setPlaying(false);
                              setCurrentTime(0);
                              setDuration(0);
                            }}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-red-500/10 hover:text-red-300"
                            aria-label="Remove audio"
                          >
                            <X size={18} />
                          </button>
                        </div>

                        <div className="my-7 flex h-28 items-center justify-center gap-[3px] overflow-hidden rounded-xl border border-white/[0.05] bg-[#0b1220] px-3">
                          {waveform.map((height, index) => {
                            const progress =
                              duration > 0 ? currentTime / duration : 0;

                            const isPlayed =
                              index / waveform.length <= progress;

                            return (
                              <div
                                key={index}
                                className={`w-full max-w-[6px] rounded-full transition-colors ${playing && motionEnabled ? "sagale-wave" : ""} ${
                                  isPlayed
                                    ? "bg-violet-400"
                                    : "bg-violet-400/35"
                                }`}
                                style={{ height: `${height}%`, animationDelay: `${index * 18}ms` }}
                              />
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-4">
                          <button
                            onClick={togglePlay}
                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-950/40 transition hover:scale-105"
                            aria-label={playing ? "Pause audio" : "Play audio"}
                          >
                            {playing ? (
                              <Pause size={19} />
                            ) : (
                              <Play size={19} fill="currentColor" />
                            )}
                          </button>

                          <div className="min-w-0 flex-1">
                            <input
                              type="range"
                              min="0"
                              max={duration || 100}
                              value={Math.min(currentTime, duration || 100)}
                              onChange={(event) => {
                                const value = Number(event.target.value);

                                if (audioRef.current) {
                                  audioRef.current.currentTime = value;
                                }

                                setCurrentTime(value);
                              }}
                              className="w-full accent-violet-500"
                            />

                            <div className="mt-1 flex justify-between text-[11px] tabular-nums text-slate-500">
                              <span>{formatTime(currentTime)}</span>
                              <span>{formatTime(duration)}</span>
                            </div>
                          </div>

                          <div className="hidden items-center gap-2 sm:flex">
                            <button onClick={() => { const nextMuted = !muted; setMuted(nextMuted); if (audioRef.current) audioRef.current.muted = nextMuted; }} aria-label={muted ? "Unmute audio" : "Mute audio"} className="text-slate-400 hover:text-white">{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
                            <input aria-label="Audio volume" type="range" min="0" max="1" step="0.05" defaultValue="1" onChange={(event) => { if (audioRef.current) { audioRef.current.volume = Number(event.target.value); audioRef.current.muted = false; } setMuted(false); }} className="w-16 accent-violet-500" />
                          </div>
                        </div>

                        <audio
                          ref={audioRef}
                          onLoadedMetadata={(event) =>
                            setDuration(event.currentTarget.duration || 0)
                          }
                          onTimeUpdate={(event) =>
                            setCurrentTime(event.currentTarget.currentTime)
                          }
                          onEnded={() => setPlaying(false)}
                        />

                        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="text-xs text-slate-500">
                            {uploadedFile ? (
                              <span className="flex items-center gap-2 text-emerald-300">
                                <Check size={15} /> Uploaded successfully to the backend
                              </span>
                            ) : (
                              "Your song is selected. Upload it to the SAGALE AI server."
                            )}
                          </div>

                          <button
                            onClick={handleUpload}
                            disabled={uploading || Boolean(uploadedFile)}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-bold shadow-lg shadow-violet-950/30 transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {uploading ? (
                              <>
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                Uploading...
                              </>
                            ) : uploadedFile ? (
                              <>
                                <Check size={17} /> Uploaded
                              </>
                            ) : (
                              <>
                                <Upload size={17} /> Upload song to server
                              </>
                            )}
                          </button>
                        </div>
                      </>
                    )}

                    <input
                      ref={fileInput}
                      type="file"
                      accept=".mp3,.wav,.m4a,.aac,.ogg,.flac,audio/*"
                      className="hidden"
                      onChange={(event) => {
                        handleFile(event.target.files?.[0]);
                        event.currentTarget.value = "";
                      }}
                    />
                  </div>
                </section>

                {/* Lyrics editor */}
                <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101827]/90 shadow-xl shadow-black/10">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-5 sm:px-7">
                    <div>
                      <h2 className="font-bold">Lyrics workspace</h2>

                      <p className="mt-1 text-xs text-slate-500">
                        Edit and organize your song lyrics
                      </p>
                    </div>

                    <div className="flex gap-2">
                    <button
                      onClick={handleCopy}
                      disabled={!lyrics[activeTab]}
                      className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-xs font-bold text-slate-300 transition hover:bg-white/5 disabled:opacity-40"
                    >Copy</button>
                    <button
                      onClick={handleExport}
                      className="flex items-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-2.5 text-xs font-bold text-violet-200 transition hover:bg-violet-500/20"
                    >
                      <Download size={15} />
                      Export TXT
                    </button>
                    </div>
                  </div>

                  <div className="flex gap-1 overflow-x-auto border-b border-white/[0.07] px-4 pt-3">
                    {[
                      { id: "original", label: "Original lyrics" },
                      { id: "transliteration", label: "Transliteration" },
                      { id: "translation", label: "Translation" },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`shrink-0 rounded-t-xl px-4 py-3 text-xs font-bold transition ${
                          activeTab === tab.id
                            ? "border-b-2 border-violet-400 bg-violet-500/10 text-violet-300"
                            : "text-slate-500 hover:bg-white/[0.03] hover:text-white"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="p-5 sm:p-7">
                    <div className="mb-4 flex items-center justify-between">
                      <span className="text-xs text-slate-400">
                        {activeTab === "original"
                            ? `Original lyrics · ${languages.find((language) => language.code === sourceLanguage)?.name || "Detected language"}`
                          : activeTab === "transliteration"
                            ? "Same language · Different writing system"
                            : "Translated lyrics"}
                      </span>

                      <span className="rounded-md bg-white/[0.04] px-2 py-1 text-[10px] text-slate-500">
                        Editable
                      </span>
                    </div>

                    <textarea
                      value={lyrics[activeTab]}
                      onChange={(event) => {
                        const updatedLyrics = { ...lyrics, [activeTab]: event.target.value };
                        setLyrics(updatedLyrics);
                        if (currentProjectId) {
                          setHistory((current) => current.map((project) => project.id === currentProjectId
                            ? { ...project, lyrics: updatedLyrics }
                            : project));
                        }
                      }}
                      placeholder={activeTab === "original" ? "Your transcribed lyrics will appear here after processing." : activeTab === "transliteration" ? "Amharic transliteration will appear here when available." : "Selected translations will appear here after processing."}
                      className="min-h-[230px] w-full resize-y rounded-2xl border border-white/[0.07] bg-[#0b1220] p-5 text-sm leading-8 text-slate-300 outline-none transition placeholder:text-slate-600 focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/10"
                    />

                    <div className="mt-3 flex justify-between text-[11px] text-slate-500">
                      <span>Correct words directly in the editor.</span>
                      <span>{lyrics[activeTab].length} characters</span>
                    </div>
                  </div>
                </section>
              </div>

              {/* Right side controls */}
              <div className="space-y-6">
                {/* Language card */}
                <section className="rounded-2xl border border-white/10 bg-[#101827]/90 p-5 shadow-xl shadow-black/10 sm:p-6">
                  <div className="mb-6 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/25 to-indigo-500/10 text-violet-300">
                      <Languages size={21} />
                    </div>

                    <div>
                      <h2 className="font-bold">Language settings</h2>

                      <p className="mt-1 text-xs text-slate-500">
                        Choose your language preferences
                      </p>
                    </div>
                  </div>

                  <label className="mb-2 block text-xs font-bold text-slate-400">
                    Original song language
                  </label>

                  <div className="relative mb-7">
                    <select
                      value={sourceLanguage}
                      onChange={(event) =>
                        setSourceLanguage(event.target.value)
                      }
                      className="w-full appearance-none rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3.5 pr-10 text-sm outline-none transition focus:border-violet-400/50"
                    >
                      <option value="auto" disabled={backendProvider === "colab"}>Auto detect language{backendProvider === "colab" ? " (choose a language for Colab)" : ""}</option>

                      {languages.map((language) => (
                        <option key={language.code} value={language.code}>
                          {language.name} · {language.native}
                        </option>
                      ))}
                    </select>

                    <ChevronDown
                      size={16}
                      className="pointer-events-none absolute right-4 top-4 text-slate-500"
                    />
                  </div>

                  <div className="mb-3 flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-400">
                      Translation languages
                    </label>

                    <span className="text-[10px] font-semibold text-violet-300">
                      {targets.length} selected
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {languages.map((language) => {
                      const selected = targets.includes(language.code);

                      return (
                        <button
                          key={language.code}
                          onClick={() => toggleTarget(language.code)}
                          className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${
                            selected
                              ? "border-violet-400/40 bg-gradient-to-r from-violet-500/15 to-indigo-500/5"
                              : "border-white/[0.07] bg-[#0b1220] hover:border-violet-400/30"
                          }`}
                        >
                          <div>
                            <p className="text-sm font-semibold">
                              {language.name}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {language.native}
                            </p>
                          </div>

                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                              selected
                                ? "border-violet-400 bg-violet-500 text-white"
                                : "border-slate-600 text-transparent"
                            }`}
                          >
                            <Check size={13} />
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-5 rounded-xl border border-white/[0.06] bg-[#0b1220] p-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                      <Globe2 size={15} className="text-violet-300" />
                      Language workflow
                    </div>

                    <p className="mt-2 text-xs leading-6 text-slate-500">
                      Transcription creates the original lyrics. Transliteration
                      changes the writing system. Translation changes the language.
                    </p>
                  </div>
                </section>

                {/* AI processing card */}
                <section className="relative overflow-hidden rounded-2xl border border-violet-400/20 bg-gradient-to-br from-[#261b52] via-[#1a1b3b] to-[#101827] p-6 shadow-xl shadow-violet-950/20">
                  <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-violet-500/20 blur-[70px]" />

                  <div className="relative">
                    <div className="mb-5 flex items-center justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-300/20 bg-violet-400/10 text-violet-200">
                        <WandSparkles size={23} />
                      </div>

                      <span className="rounded-full border border-violet-300/20 bg-violet-300/10 px-3 py-1.5 text-[10px] font-bold tracking-wider text-violet-200">
                        AI WORKFLOW
                      </span>
                    </div>

                    <h2 className="text-xl font-extrabold">
                      Ready to understand your song?
                    </h2>

                    <p className="mt-3 text-sm leading-6 text-slate-300/80">
                      Prepare your audio for transcription and language transformation.
                    </p>

                    <div className="my-6 space-y-4">
                      {[
                        "Audio analysis",
                        "Lyric transcription",
                        "Transliteration",
                        "Language translation",
                      ].map((step, index) => (
                        <div
                          key={step}
                          className="flex items-center gap-3 text-xs text-slate-300"
                        >
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-violet-300/20 bg-violet-400/10 text-[10px] font-bold text-violet-200">
                            0{index + 1}
                          </span>

                          {step}
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={handlePrepare}
                      disabled={processing || !file}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-4 text-sm font-bold shadow-lg shadow-violet-950/40 transition hover:-translate-y-0.5 hover:from-violet-500 hover:to-indigo-500"
                    >
                      {processing ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <Sparkles size={17} />}
                      {processing ? "Preparing your song..." : "Prepare my song"}
                    </button>

                    <p className="mt-3 text-center text-[10px] leading-5 text-slate-400">
                      Your selected audio is processed securely by the SAGALE AI backend.
                    </p>
                  </div>
                </section>

                {/* Feature card */}
                <section className="rounded-2xl border border-white/10 bg-[#101827]/90 p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
                      <Headphones size={20} />
                    </div>

                    <div>
                      <h3 className="text-sm font-bold">
                        Made for music lovers
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        A new way to understand songs.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {["Transcription", "Transliteration", "Translation"].map(
                      (item) => (
                        <span
                          key={item}
                          className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[10px] text-slate-400"
                        >
                          {item}
                        </span>
                      )
                    )}
                  </div>
                </section>
              </div>
            </div>
            )}

            {/* Footer */}
            <footer className="mt-10 flex flex-col justify-between gap-3 border-t border-white/[0.07] py-7 text-xs text-slate-500 sm:flex-row">
              <p>
                © {new Date().getFullYear()} SAGALE AI. All rights reserved.
              </p>

              <p className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Your music. Your language. Your story.
              </p>
            </footer>
          </div>
        </main>
      </div>

      {modal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(""); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="modal-title" className={`${motionEnabled ? "sagale-modal" : ""} w-full max-w-lg rounded-3xl border border-white/10 bg-[#111827] p-6 shadow-2xl shadow-violet-950/30 sm:p-8`}>
            <div className="mb-6 flex items-start justify-between gap-4">
              <div><p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-violet-300">SAGALE AI</p><h2 id="modal-title" className="text-xl font-bold">{modal === "settings" ? "Studio settings" : modal === "help" ? "Help center" : "Your profile"}</h2></div>
              <button onClick={() => setModal("")} aria-label="Close dialog" className="rounded-xl p-2 text-slate-400 hover:bg-white/5 hover:text-white"><X size={19} /></button>
            </div>
            {modal === "settings" && (
              <div className="space-y-3">
                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-white/[0.07] bg-[#0b1220] p-4">
                  <span><span className="block text-sm font-semibold">Interface animations</span><span className="mt-1 block text-xs leading-5 text-slate-500">Use subtle motion and hover effects throughout the studio.</span></span>
                  <input type="checkbox" checked={motionEnabled} onChange={(event) => { setMotionEnabled(event.target.checked); localStorage.setItem("sagale-motion", event.target.checked ? "on" : "off"); }} className="h-5 w-5 accent-violet-500" />
                </label>
                <div className="rounded-2xl border border-white/[0.07] bg-[#0b1220] p-4"><p className="text-sm font-semibold">Backend connection</p><p className="mt-1 text-xs text-slate-500">{backendStatus === "online" ? `Connected · ${backendProvider === "colab" ? "Colab model" : "OpenAI API"}` : backendStatus === "offline" ? "Not connected. Start the backend server and check again." : "Checking the backend…"}</p><button onClick={async () => { setBackendStatus("checking"); try { const data = await checkBackendConnection(); setBackendProvider(data.aiProvider || "openai"); setBackendStatus("online"); setNotice("Backend connection is working."); } catch { setBackendStatus("offline"); setNotice("Could not reach the backend at the configured API address."); } }} className="mt-3 rounded-lg border border-violet-400/20 px-3 py-2 text-xs font-semibold text-violet-200">Check connection</button></div>
                <p className="px-1 text-[11px] leading-5 text-slate-500">Your browser’s reduced-motion preference is respected automatically.</p>
              </div>
            )}
            {modal === "help" && (
              <div className="space-y-3">
                {[{ title: "1. Add a song", text: "Choose or drop an MP3, WAV, M4A, AAC, OGG, or FLAC file up to 25 MB." }, { title: "2. Choose languages", text: "Select the source language or automatic detection, then choose translation languages." }, { title: "3. Prepare and edit", text: "Run transcription, review the results in each tab, edit the text, then copy or export it." }, { title: "Where are my projects saved?", text: "Your processed lyrics are saved in this browser under My Projects and History." }].map((item) => <div key={item.title} className="rounded-2xl border border-white/[0.07] bg-[#0b1220] p-4"><h3 className="text-sm font-semibold">{item.title}</h3><p className="mt-1 text-xs leading-5 text-slate-400">{item.text}</p></div>)}
                <p className="px-1 text-xs text-slate-500">Audio preparation requires the SAGALE backend and a configured OpenAI API key.</p>
              </div>
            )}
            {modal === "profile" && (
              <form onSubmit={(event) => { event.preventDefault(); saveProfileName(); }}>
                <label htmlFor="profile-name" className="mb-2 block text-xs font-bold text-slate-400">Display name</label>
                <input id="profile-name" autoFocus maxLength={32} value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm outline-none focus:border-violet-400/50" />
                <p className="mt-2 text-xs text-slate-500">This name is stored in this browser only.</p>
                <div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setModal("")} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300">Cancel</button><button type="submit" className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold">Save profile</button></div>
              </form>
            )}
          </section>
        </div>
      )}

      {/* Notification */}
      {notice && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-start gap-3 rounded-2xl border border-violet-400/20 bg-[#17152a] p-4 text-sm text-violet-100 shadow-2xl shadow-black/40"
        >
          <Sparkles size={18} className="mt-0.5 shrink-0 text-violet-300" />

          <p className="flex-1 leading-6">{notice}</p>

          <button
            onClick={() => setNotice("")}
            aria-label="Dismiss notification"
          >
            <X size={16} className="text-slate-400" />
          </button>
        </div>
      )}
    </div>
  );
}

function OverviewCard({ icon: Icon, label, value, color }) {
  const colors = {
    violet: "from-violet-500/20 to-violet-500/5 text-violet-300",
    indigo: "from-indigo-500/20 to-indigo-500/5 text-indigo-300",
    emerald: "from-emerald-500/20 to-emerald-500/5 text-emerald-300",
  };

  return (
    <div className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-[#101827]/90 p-4 transition hover:-translate-y-1 hover:border-violet-400/30 sm:p-5">
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${colors[color]}`}
      >
        <Icon size={22} />
      </div>

      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>

        <p className="mt-1 truncate text-sm font-bold text-slate-100">
          {value}
        </p>
      </div>
    </div>
  );
}

export default App;
