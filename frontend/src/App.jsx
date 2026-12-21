
import { useRef, useState, useEffect } from "react";
import {
  AudioLines,
  AudioWaveform,
  Bell,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Download,
  FileAudio,
  FileText,
  FolderOpen,
  Globe2,
  Headphones,
  Home,
  Languages,
  LayoutDashboard,
  Menu,
  Mic2,
  MoreHorizontal,
  Music2,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  Sparkles,
  Upload,
  Volume2,
  WandSparkles,
  X,
} from "lucide-react";

const languageOptions = [
  { code: "am", name: "Amharic", native: "አማርኛ" },
  { code: "om", name: "Afaan Oromoo", native: "Afaan Oromoo" },
  { code: "en", name: "English", native: "English" },
];

const initialLyrics = {
  original: "Your original song lyrics will appear here after transcription.\n\nEvery word of your music deserves to be understood.",
  transliteration: "Transliteration will appear here when supported by the original language.",
  translation: "Your selected language translations will appear here.",
};

function App() {
  const inputRef = useRef(null);
  const audioRef = useRef(null);

  const [activePage, setActivePage] = useState("Studio");
  const [file, setFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [sourceLanguage, setSourceLanguage] = useState("auto");
  const [targets, setTargets] = useState(["om", "en"]);
  const [activeTab, setActiveTab] = useState("original");
  const [lyrics, setLyrics] = useState(initialLyrics);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!file) {
      setAudioUrl("");
      return;
    }

    const url = URL.createObjectURL(file);
    setAudioUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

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

  const handleFile = (selectedFile) => {
    if (!selectedFile) return;

    const valid = /\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(selectedFile.name);

    if (!valid) {
      setNotice("Please choose an MP3, WAV, M4A, AAC, OGG, or FLAC audio file.");
      return;
    }

    if (selectedFile.size > 25 * 1024 * 1024) {
      setNotice("The maximum file size is 25 MB.");
      return;
    }

    setFile(selectedFile);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    setLyrics(initialLyrics);
    setNotice("Audio added to your workspace.");
  };

  const togglePlay = async () => {
    if (!audioRef.current) {
      setNotice("Upload a song before playing audio.");
      return;
    }

    if (audioRef.current.paused) {
      try {
        await audioRef.current.play();
        setIsPlaying(true);
      } catch {
        setNotice("Unable to play this audio file.");
      }
    } else {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const toggleTarget = (code) => {
    setTargets((current) =>
      current.includes(code)
        ? current.filter((item) => item !== code)
        : [...current, code]
    );
  };

  const handlePrepare = () => {
    if (!file) {
      setNotice("Upload an audio file first.");
      return;
    }

    setNotice("Your audio is ready. AI transcription will be connected through the backend.");
  };

  const handleExport = () => {
    const content = [
      "SAGALE AI - Lyrics",
      `Song: ${file?.name || "Untitled song"}`,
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

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sagale-lyrics.txt";
    link.click();
    URL.revokeObjectURL(url);
    setNotice("Lyrics text file exported.");
  };

  const sidebarItems = [
    { name: "Studio", icon: LayoutDashboard },
    { name: "My Projects", icon: FolderOpen },
    { name: "History", icon: Clock3 },
  ];

  const waveform = Array.from({ length: 76 }, (_, i) =>
    12 + Math.abs(Math.sin(i * 0.37) * Math.cos(i * 0.13)) * 76
  );

  return (
    <div className="min-h-screen bg-[#090d17] text-slate-100">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/[0.07] bg-[#0d1321] transition-transform lg:static lg:translate-x-0 ${
            mobileMenu ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-[76px] items-center justify-between border-b border-white/[0.07] px-6">
            <a href="#" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 shadow-lg shadow-violet-900/30">
                <AudioWaveform size={23} />
              </div>
              <div>
                <p className="text-lg font-extrabold tracking-tight">
                  SAGALE<span className="text-violet-400"> AI</span>
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Music language studio
                </p>
              </div>
            </a>
            <button onClick={() => setMobileMenu(false)} className="lg:hidden">
              <X size={20} />
            </button>
          </div>

          <div className="px-4 pt-7">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
              Workspace
            </p>

            {sidebarItems.map(({ name, icon: Icon }) => (
              <button
                key={name}
                onClick={() => {
                  setActivePage(name);
                  setMobileMenu(false);
                }}
                className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                  activePage === name
                    ? "bg-violet-500/15 text-violet-300"
                    : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <Icon size={19} />
                {name}
                {name === "Studio" && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-violet-400" />
                )}
              </button>
            ))}
          </div>

          <div className="mt-8 px-4">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
              Preferences
            </p>
            <button
              onClick={() => setNotice("Settings will be available in a future version.")}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 transition hover:bg-white/[0.04] hover:text-white"
            >
              <Settings size={19} />
              Settings
            </button>
            <button
              onClick={() => setNotice("Help center will be available soon.")}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 transition hover:bg-white/[0.04] hover:text-white"
            >
              <CircleHelp size={19} />
              Help center
            </button>
          </div>

          <div className="mt-auto p-4">
            <div className="rounded-2xl border border-violet-400/15 bg-gradient-to-br from-violet-500/15 to-indigo-500/5 p-4">
              <div className="mb-3 flex items-center gap-2 text-violet-300">
                <Sparkles size={17} />
                <span className="text-xs font-bold">SAGALE AI Studio</span>
              </div>
              <p className="text-sm font-semibold">Music without language barriers.</p>
              <p className="mt-2 text-xs leading-5 text-slate-400">
                Turn your favorite songs into words you understand.
              </p>
            </div>

            <div className="mt-5 flex items-center gap-3 border-t border-white/[0.07] pt-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-700 text-sm font-bold">
                S
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold">Studio user</p>
                <p className="text-xs text-slate-500">Personal workspace</p>
              </div>
              <MoreHorizontal size={19} className="ml-auto text-slate-500" />
            </div>
          </div>
        </aside>

        {mobileMenu && (
          <button
            aria-label="Close navigation"
            onClick={() => setMobileMenu(false)}
            className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          />
        )}

        {/* Main application */}
        <main className="min-w-0 flex-1">
          {/* Top bar */}
          <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-white/[0.07] bg-[#090d17]/90 px-5 backdrop-blur-xl sm:px-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenu(true)}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/5 lg:hidden"
              >
                <Menu size={21} />
              </button>
              <div>
                <p className="text-sm font-semibold">{activePage}</p>
                <p className="hidden text-xs text-slate-500 sm:block">
                  Your music workspace
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:gap-5">
              <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 md:flex">
                <Search size={16} className="text-slate-500" />
                <input
                  placeholder="Search projects..."
                  className="w-36 bg-transparent text-xs outline-none placeholder:text-slate-500"
                />
                <span className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-slate-500">
                  /
                </span>
              </div>
              <button
                onClick={() => setNotice("You're all caught up.")}
                className="relative rounded-xl p-2 text-slate-400 hover:bg-white/5 hover:text-white"
                aria-label="Notifications"
              >
                <Bell size={19} />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-violet-400" />
              </button>
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-violet-400/30 bg-violet-500/15 text-sm font-bold text-violet-200">
                S
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8 lg:px-10">
            {/* Page introduction */}
            <div className="mb-8 flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
              <div>
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-violet-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  YOUR CREATIVE WORKSPACE
                </div>
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  Music, understood.
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400 sm:text-base">
                  Transform songs into lyrics, transliterations, and translations
                  with your own language studio.
                </p>
              </div>

              <button
                onClick={() => inputRef.current?.click()}
                className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold shadow-lg shadow-violet-950/30 transition hover:bg-violet-500"
              >
                <Plus size={18} />
                New song project
              </button>
            </div>

            {/* Quick status cards */}
            <div className="mb-8 grid gap-4 sm:grid-cols-3">
              <StatCard icon={Music2} label="Current project" value={file ? "1 song loaded" : "No song loaded"} />
              <StatCard icon={Languages} label="Languages available" value="3 languages" />
              <StatCard icon={AudioLines} label="Workspace status" value="Ready to create" />
            </div>

            {/* Workspace grid */}
            <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.8fr)]">
              <div className="min-w-0 space-y-6">
                {/* Audio panel */}
                <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101827]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4 sm:px-6">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-violet-500/15 p-2.5 text-violet-300">
                        <AudioWaveform size={20} />
                      </div>
                      <div>
                        <h2 className="text-sm font-bold">Audio workspace</h2>
                        <p className="text-xs text-slate-500">Import and preview your song</p>
                      </div>
                    </div>
                    <span className="rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-1.5 text-[11px] font-semibold text-emerald-300">
                      {file ? "Audio loaded" : "Waiting for audio"}
                    </span>
                  </div>

                  <div className="p-5 sm:p-6">
                    {!file ? (
                      <button
                        onClick={() => inputRef.current?.click()}
                        className="group flex min-h-[260px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-600 bg-[#0b1220] px-5 text-center transition hover:border-violet-400 hover:bg-violet-500/[0.04]"
                      >
                        <div className="mb-5 rounded-2xl border border-violet-400/20 bg-violet-500/10 p-5 text-violet-300 transition group-hover:scale-105">
                          <Upload size={30} />
                        </div>
                        <h3 className="text-base font-semibold">Drop your song here</h3>
                        <p className="mt-2 text-sm text-slate-500">
                          Or click to browse your computer
                        </p>
                        <span className="mt-5 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-400">
                          MP3 · WAV · M4A · FLAC · Max 25 MB
                        </span>
                      </button>
                    ) : (
                      <>
                        <div className="flex items-center gap-4">
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                            <FileAudio size={27} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-sm font-semibold">{file.name}</h3>
                            <p className="mt-1 text-xs text-slate-500">
                              {(file.size / (1024 * 1024)).toFixed(2)} MB · Audio file
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              setFile(null);
                              setIsPlaying(false);
                              setCurrentTime(0);
                            }}
                            className="rounded-lg p-2 text-slate-500 hover:bg-white/5 hover:text-red-300"
                            aria-label="Remove audio"
                          >
                            <X size={18} />
                          </button>
                        </div>

                        <div className="my-7 flex h-28 items-center justify-center gap-[3px] overflow-hidden rounded-xl bg-[#0b1220] px-3">
                          {waveform.map((height, index) => (
                            <div
                              key={index}
                              className={`w-full max-w-[6px] rounded-full transition-colors ${
                                duration && index / waveform.length <= currentTime / duration
                                  ? "bg-violet-400"
                                  : "bg-violet-400/35"
                              }`}
                              style={{ height: `${height}%` }}
                            />
                          ))}
                        </div>

                        <div className="flex items-center gap-4">
                          <button
                            onClick={togglePlay}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white transition hover:bg-violet-500"
                            aria-label={isPlaying ? "Pause audio" : "Play audio"}
                          >
                            {isPlaying ? <Pause size={19} /> : <Play size={19} fill="currentColor" />}
                          </button>

                          <div className="min-w-0 flex-1">
                            <input
                              type="range"
                              min="0"
                              max={duration || 100}
                              value={Math.min(currentTime, duration || 100)}
                              onChange={(event) => {
                                const value = Number(event.target.value);
                                if (audioRef.current) audioRef.current.currentTime = value;
                                setCurrentTime(value);
                              }}
                              className="w-full accent-violet-500"
                            />
                            <div className="mt-1 flex justify-between text-[11px] tabular-nums text-slate-500">
                              <span>{formatTime(currentTime)}</span>
                              <span>{formatTime(duration)}</span>
                            </div>
                          </div>
                          <Volume2 size={18} className="hidden text-slate-400 sm:block" />
                        </div>

                        <audio
                          ref={audioRef}
                          src={audioUrl}
                          onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)}
                          onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
                          onEnded={() => setIsPlaying(false)}
                        />
                      </>
                    )}
                    <input
                      ref={inputRef}
                      type="file"
                      accept=".mp3,.wav,.m4a,.aac,.ogg,.flac,audio/*"
                      className="hidden"
                      onChange={(event) => handleFile(event.target.files?.[0])}
                    />
                  </div>
                </section>

                {/* Lyrics editor */}
                <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101827]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4 sm:px-6">
                    <div>
                      <h2 className="text-sm font-bold">Lyrics editor</h2>
                      <p className="mt-1 text-xs text-slate-500">Your lyrics and language versions</p>
                    </div>
                    <button
                      onClick={handleExport}
                      className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-violet-400/40 hover:text-white"
                    >
                      <Download size={15} />
                      Export TXT
                    </button>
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
                        className={`shrink-0 rounded-t-lg px-4 py-3 text-xs font-semibold transition ${
                          activeTab === tab.id
                            ? "border-b-2 border-violet-400 bg-violet-500/10 text-violet-300"
                            : "text-slate-500 hover:text-white"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="p-5 sm:p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <span className="text-xs text-slate-500">
                        {activeTab === "original"
                          ? "Original language"
                          : activeTab === "transliteration"
                            ? "Same language · Different script"
                            : "Translated version"}
                      </span>
                      <span className="text-[10px] text-slate-600">Editable text</span>
                    </div>
                    <textarea
                      value={lyrics[activeTab]}
                      onChange={(event) =>
                        setLyrics((current) => ({
                          ...current,
                          [activeTab]: event.target.value,
                        }))
                      }
                      className="min-h-[230px] w-full resize-y rounded-xl border border-white/[0.07] bg-[#0b1220] p-5 text-sm leading-8 text-slate-300 outline-none transition placeholder:text-slate-600 focus:border-violet-400/50"
                    />
                    <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Make corrections directly in this editor.</span>
                      <span>{lyrics[activeTab].length} characters</span>
                    </div>
                  </div>
                </section>
              </div>

              {/* Right settings panel */}
              <div className="space-y-6">
                <section className="rounded-2xl border border-white/[0.08] bg-[#101827] p-5 sm:p-6">
                  <div className="mb-6 flex items-center gap-3">
                    <div className="rounded-lg bg-indigo-500/15 p-2.5 text-indigo-300">
                      <Languages size={20} />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold">Language settings</h2>
                      <p className="text-xs text-slate-500">Customize your output</p>
                    </div>
                  </div>

                  <label className="mb-2 block text-xs font-semibold text-slate-400">
                    Original song language
                  </label>
                  <div className="relative mb-6">
                    <select
                      value={sourceLanguage}
                      onChange={(event) => setSourceLanguage(event.target.value)}
                      className="w-full appearance-none rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3.5 pr-10 text-sm outline-none focus:border-violet-400/50"
                    >
                      <option value="auto">Auto detect language</option>
                      {languageOptions.map((language) => (
                        <option key={language.code} value={language.code}>
                          {language.name} · {language.native}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={16} className="pointer-events-none absolute right-4 top-4 text-slate-500" />
                  </div>

                  <div className="mb-3 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-400">
                      Translation languages
                    </label>
                    <span className="text-[10px] text-violet-300">
                      {targets.length} selected
                    </span>
                  </div>

                  <div className="space-y-2">
                    {languageOptions.map((language) => {
                      const selected = targets.includes(language.code);
                      return (
                        <button
                          key={language.code}
                          onClick={() => toggleTarget(language.code)}
                          className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${
                            selected
                              ? "border-violet-400/40 bg-violet-500/10"
                              : "border-white/[0.07] bg-[#0b1220] hover:border-white/20"
                          }`}
                        >
                          <div>
                            <p className="text-sm font-medium">{language.name}</p>
                            <p className="mt-0.5 text-xs text-slate-500">{language.native}</p>
                          </div>
                          <div className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                            selected
                              ? "border-violet-400 bg-violet-500 text-white"
                              : "border-slate-600"
                          }`}>
                            {selected && <Check size={13} />}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-5 rounded-xl bg-[#0b1220] p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                      <Globe2 size={15} className="text-violet-300" />
                      Language workflow
                    </div>
                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      Transcription creates original lyrics. Transliteration
                      changes the writing system. Translation changes the language.
                    </p>
                  </div>
                </section>

                <section className="overflow-hidden rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-600/20 via-[#17162e] to-[#101827] p-5 sm:p-6">
                  <div className="mb-5 flex items-center justify-between">
                    <div className="rounded-xl bg-violet-400/15 p-3 text-violet-200">
                      <WandSparkles size={23} />
                    </div>
                    <span className="rounded-full border border-violet-300/20 px-3 py-1 text-[10px] font-semibold text-violet-200">
                      AI WORKFLOW
                    </span>
                  </div>
                  <h2 className="text-lg font-bold">Ready to understand your song?</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    Your selected audio and languages will be used to prepare
                    your lyric transformation.
                  </p>
                  <div className="my-5 space-y-3">
                    {[
                      "Audio analysis",
                      "Lyric transcription",
                      "Language transformation",
                    ].map((step, index) => (
                      <div key={step} className="flex items-center gap-3 text-xs text-slate-400">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-violet-300/20 bg-violet-400/10 text-[10px] text-violet-200">
                          {index + 1}
                        </span>
                        {step}
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={handlePrepare}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-950/30 transition hover:bg-violet-400"
                  >
                    <Sparkles size={17} />
                    Prepare song
                  </button>
                  <p className="mt-3 text-center text-[10px] leading-5 text-slate-500">
                    AI processing will be activated after backend integration.
                  </p>
                </section>

                <section className="rounded-2xl border border-white/[0.08] bg-[#101827] p-5">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-emerald-400/10 p-2.5 text-emerald-300">
                      <Headphones size={19} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold">Designed for music</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Built around the song, not just the text.
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {["Lyrics", "Languages", "Audio", "Export"].map((item) => (
                      <span key={item} className="rounded-lg border border-white/[0.07] px-3 py-1.5 text-[10px] text-slate-400">
                        {item}
                      </span>
                    ))}
                  </div>
                </section>
              </div>
            </div>

            <footer className="mt-10 flex flex-col justify-between gap-3 border-t border-white/[0.07] py-6 text-xs text-slate-500 sm:flex-row">
              <p>© {new Date().getFullYear()} SAGALE AI. Music without barriers.</p>
              <p className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Frontend preview
              </p>
            </footer>
          </div>
        </main>
      </div>

      {notice && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-3 rounded-xl border border-violet-400/20 bg-[#17152a] p-4 text-sm text-violet-100 shadow-2xl"
        >
          <Sparkles size={18} className="mt-0.5 shrink-0 text-violet-300" />
          <p className="flex-1 leading-6">{notice}</p>
          <button onClick={() => setNotice("")} aria-label="Dismiss">
            <X size={16} className="text-slate-400" />
          </button>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-[#101827] p-4 sm:p-5">
      <div className="rounded-xl bg-violet-500/10 p-3 text-violet-300">
        <Icon size={21} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="mt-1 truncate text-sm font-bold">{value}</p>
      </div>
    </div>
  );
}

export default App;
