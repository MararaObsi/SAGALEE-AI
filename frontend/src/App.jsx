
import { useRef, useState } from "react";

const languages = [
  { code: "auto", name: "Auto detect" },
  { code: "am", name: "Amharic" },
  { code: "om", name: "Afaan Oromoo" },
  { code: "en", name: "English" },
];

function Icon({ name, size = 22 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  const paths = {
    music: (
      <>
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </>
    ),
    upload: (
      <>
        <path d="M12 16V4" />
        <path d="m7 9 5-5 5 5" />
        <path d="M20 16.5v3A1.5 1.5 0 0 1 18.5 21h-13A1.5 1.5 0 0 1 4 19.5v-3" />
      </>
    ),
    globe: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18" />
        <path d="M12 3a14 14 0 0 1 0 18" />
        <path d="M12 3a14 14 0 0 0 0 18" />
      </>
    ),
    headphones: (
      <>
        <path d="M3 14v-3a9 9 0 0 1 18 0v3" />
        <rect x="3" y="13" width="4" height="7" rx="2" />
        <rect x="17" y="13" width="4" height="7" rx="2" />
      </>
    ),
    arrow: <path d="M5 12h14m-7-7 7 7-7 7" />,
    check: <path d="m5 12 4 4L19 6" />,
    sparkles: (
      <>
        <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
        <path d="m19 14 1 2.5 2.5 1-2.5 1L19 21l-1-2.5-2.5-1 2.5-1 1-2.5Z" />
      </>
    ),
  };

  return <svg {...common}>{paths[name]}</svg>;
}

function App() {
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [sourceLanguage, setSourceLanguage] = useState("auto");
  const [translations, setTranslations] = useState(["om", "en"]);
  const [message, setMessage] = useState("");

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    const allowedTypes = [
      "audio/mpeg",
      "audio/wav",
      "audio/mp3",
      "audio/x-wav",
      "audio/mp4",
      "audio/aac",
      "audio/ogg",
      "audio/flac",
    ];

    const validExtension = /\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(
      selectedFile.name
    );

    if (!allowedTypes.includes(selectedFile.type) && !validExtension) {
      setMessage("Please select a supported audio file.");
      return;
    }

    if (selectedFile.size > 25 * 1024 * 1024) {
      setMessage("Your audio file must be smaller than 25 MB.");
      return;
    }

    setFile(selectedFile);
    setMessage("");
  };

  const toggleTranslation = (language) => {
    setTranslations((previous) =>
      previous.includes(language)
        ? previous.filter((item) => item !== language)
        : [...previous, language]
    );
  };

  const handleStart = () => {
    if (!file) {
      setMessage("Please upload a song first.");
      return;
    }

    setMessage(
      "Your song is ready! AI processing will be connected when we build the backend."
    );
  };

  return (
    <div className="min-h-screen bg-[#080d19] text-white">
      {/* Navigation */}
      <nav className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <a href="#home" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600">
              <Icon name="music" size={23} />
            </div>
            <span className="text-xl font-bold tracking-tight">
              SAGALE<span className="text-violet-400"> AI</span>
            </span>
          </a>

          <div className="hidden items-center gap-9 text-sm text-slate-300 md:flex">
            <a href="#home" className="transition hover:text-white">Home</a>
            <a href="#features" className="transition hover:text-white">Features</a>
            <a href="#how-it-works" className="transition hover:text-white">How it works</a>
          </div>

          <a
            href="#upload"
            className="rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold transition hover:bg-violet-500"
          >
            Get started
          </a>
        </div>
      </nav>

      {/* Hero */}
      <main id="home">
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute left-1/2 top-10 h-96 w-96 -translate-x-1/2 rounded-full bg-violet-700/20 blur-[120px]" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-6 py-24 lg:grid-cols-2 lg:py-32">
            <div>
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/10 px-4 py-2 text-sm text-violet-300">
                <Icon name="sparkles" size={16} />
                Music meets language technology
              </div>

              <h1 className="max-w-2xl text-5xl font-extrabold leading-tight tracking-tight sm:text-6xl lg:text-7xl">
                Every song has a story.
                <span className="block text-violet-400">
                  Understand every word.
                </span>
              </h1>

              <p className="mt-7 max-w-xl text-lg leading-8 text-slate-400">
                Turn songs into written lyrics, explore transliteration,
                and translate music into the languages you understand.
                Experience music without language barriers.
              </p>

              <div className="mt-9 flex flex-wrap gap-4">
                <a
                  href="#upload"
                  className="inline-flex items-center gap-3 rounded-xl bg-violet-600 px-6 py-4 font-semibold transition hover:-translate-y-1 hover:bg-violet-500"
                >
                  Try SAGALE AI
                  <Icon name="arrow" size={19} />
                </a>

                <a
                  href="#how-it-works"
                  className="rounded-xl border border-white/15 px-6 py-4 font-semibold text-slate-300 transition hover:border-violet-400 hover:text-white"
                >
                  How it works
                </a>
              </div>

              <div className="mt-10 flex flex-wrap gap-6 text-sm text-slate-400">
                <span className="flex items-center gap-2">
                  <Icon name="check" size={17} />
                  Multiple languages
                </span>
                <span className="flex items-center gap-2">
                  <Icon name="check" size={17} />
                  Easy to use
                </span>
              </div>
            </div>

            {/* Decorative music card */}
            <div className="relative">
              <div className="rounded-3xl border border-white/10 bg-[#111a2c] p-7 shadow-2xl shadow-violet-950/30 sm:p-9">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-400">Your music, your language</p>
                    <h2 className="mt-2 text-xl font-bold">Music transformation</h2>
                  </div>
                  <div className="rounded-xl bg-violet-500/15 p-3 text-violet-300">
                    <Icon name="headphones" size={25} />
                  </div>
                </div>

                <div className="my-9 flex h-24 items-center justify-center gap-1.5">
                  {Array.from({ length: 34 }, (_, index) => (
                    <div
                      key={index}
                      className="w-1.5 rounded-full bg-violet-400/80"
                      style={{
                        height: `${18 + Math.abs(Math.sin(index * 0.65)) * 65}%`,
                      }}
                    />
                  ))}
                </div>

                <div className="space-y-4">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="mb-2 flex items-center gap-2 text-sm text-slate-400">
                      <Icon name="music" size={16} />
                      Original song
                    </div>
                    <p className="font-medium">Your audio becomes written lyrics.</p>
                  </div>

                  <div className="rounded-xl border border-violet-400/20 bg-violet-500/10 p-4">
                    <div className="mb-2 flex items-center gap-2 text-sm text-violet-300">
                      <Icon name="globe" size={16} />
                      Language transformation
                    </div>
                    <p className="font-medium">Amharic · Afaan Oromoo · English</p>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-2 text-xs text-slate-500">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  An example of the SAGALE AI experience
                </div>
              </div>

              <div className="absolute -bottom-5 -right-4 -z-10 h-32 w-32 rounded-full bg-violet-600/20 blur-3xl" />
            </div>
          </div>
        </section>

        {/* Upload section */}
        <section id="upload" className="scroll-mt-10 bg-[#0d1424] px-6 py-24">
          <div className="mx-auto max-w-4xl">
            <div className="mb-12 text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet-400">
                Start here
              </p>
              <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
                Transform your song
              </h2>
              <p className="mx-auto mt-4 max-w-xl leading-7 text-slate-400">
                Upload your audio, select its language, and choose the
                languages you want your lyrics translated into.
              </p>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#111a2c] p-6 shadow-xl sm:p-9">
              <h3 className="mb-5 text-lg font-semibold">1. Upload your song</h3>

              <input
                ref={fileInputRef}
                type="file"
                accept=".mp3,.wav,.m4a,.aac,.ogg,.flac,audio/*"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-600 bg-white/[0.02] px-5 py-12 text-center transition hover:border-violet-400 hover:bg-violet-500/5"
              >
                <div className="mb-5 rounded-2xl bg-violet-500/15 p-4 text-violet-300">
                  <Icon name="upload" size={30} />
                </div>

                <span className="font-semibold">
                  Click to upload your audio
                </span>
                <span className="mt-2 text-sm text-slate-400">
                  MP3, WAV, M4A, AAC, OGG or FLAC · Maximum 25 MB
                </span>
              </button>

              {file && (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-emerald-300">
                      {file.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFile(null);
                      setMessage("");
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="shrink-0 rounded-lg px-3 py-2 text-sm text-red-300 hover:bg-red-400/10"
                  >
                    Remove
                  </button>
                </div>
              )}

              <div className="mt-9">
                <h3 className="mb-4 text-lg font-semibold">
                  2. Select the original language
                </h3>

                <select
                  value={sourceLanguage}
                  onChange={(event) => setSourceLanguage(event.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-4 text-white outline-none transition focus:border-violet-400"
                >
                  {languages.map((language) => (
                    <option key={language.code} value={language.code}>
                      {language.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-9">
                <h3 className="mb-2 text-lg font-semibold">
                  3. Choose translation languages
                </h3>
                <p className="mb-5 text-sm text-slate-400">
                  Select one or more languages. You can also leave them
                  unselected if you only need the original lyrics.
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  {languages
                    .filter((language) => language.code !== "auto")
                    .map((language) => (
                      <label
                        key={language.code}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                          translations.includes(language.code)
                            ? "border-violet-400 bg-violet-500/10"
                            : "border-white/10 bg-white/[0.02] hover:border-slate-500"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={translations.includes(language.code)}
                          onChange={() => toggleTranslation(language.code)}
                          className="h-4 w-4 accent-violet-500"
                        />
                        <span className="font-medium">{language.name}</span>
                        {translations.includes(language.code) && (
                          <span className="ml-auto text-violet-300">
                            <Icon name="check" size={18} />
                          </span>
                        )}
                      </label>
                    ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleStart}
                className="mt-9 flex w-full items-center justify-center gap-3 rounded-xl bg-violet-600 px-6 py-4 font-bold transition hover:bg-violet-500"
              >
                Prepare my song
                <Icon name="arrow" size={19} />
              </button>

              {message && (
                <p
                  role="status"
                  className="mt-4 rounded-xl border border-violet-400/20 bg-violet-400/10 p-4 text-sm leading-6 text-violet-200"
                >
                  {message}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="px-6 py-24">
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto mb-14 max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet-400">
                What we offer
              </p>
              <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
                More than just lyrics
              </h2>
              <p className="mt-4 leading-7 text-slate-400">
                Understand the words, preserve the original language,
                and explore music across language barriers.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              <Feature
                icon="music"
                title="Song transcription"
                description="Convert the words in your audio into written lyrics in the original language."
              />
              <Feature
                icon="globe"
                title="Transliteration"
                description="Represent lyrics using another writing system, such as Amharic written in Latin letters."
              />
              <Feature
                icon="sparkles"
                title="Translation"
                description="Understand songs in other languages by translating their lyrics into your chosen language."
              />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="bg-[#0d1424] px-6 py-24">
          <div className="mx-auto max-w-6xl">
            <div className="mb-14 text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet-400">
                Simple process
              </p>
              <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
                How SAGALE AI works
              </h2>
            </div>

            <div className="grid gap-8 md:grid-cols-4">
              {[
                {
                  number: "01",
                  title: "Upload",
                  description: "Choose a song from your device.",
                },
                {
                  number: "02",
                  title: "Select",
                  description: "Choose the original and translation languages.",
                },
                {
                  number: "03",
                  title: "Process",
                  description: "AI analyzes the audio and generates lyrics.",
                },
                {
                  number: "04",
                  title: "Explore",
                  description: "Read, copy, and download your lyrics.",
                },
              ].map((step) => (
                <div key={step.number} className="relative rounded-2xl border border-white/10 bg-[#111a2c] p-6">
                  <span className="text-3xl font-extrabold text-violet-400">
                    {step.number}
                  </span>
                  <h3 className="mt-5 text-xl font-bold">{step.title}</h3>
                  <p className="mt-3 leading-7 text-slate-400">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 px-6 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 sm:flex-row">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-violet-600 p-2">
              <Icon name="music" size={19} />
            </div>
            <span className="font-bold">
              SAGALE<span className="text-violet-400"> AI</span>
            </span>
          </div>

          <p className="text-center text-sm text-slate-500">
            Breaking language barriers through music.
          </p>

          <p className="text-sm text-slate-500">
            © {new Date().getFullYear()} SAGALE AI
          </p>
        </div>
      </footer>
    </div>
  );
}

function Feature({ icon, title, description }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111a2c] p-7 transition hover:-translate-y-1 hover:border-violet-400/40">
      <div className="mb-6 inline-flex rounded-xl bg-violet-500/15 p-4 text-violet-300">
        <Icon name={icon} size={26} />
      </div>
      <h3 className="text-xl font-bold">{title}</h3>
      <p className="mt-3 leading-7 text-slate-400">{description}</p>
    </div>
  );
}

export default App;
