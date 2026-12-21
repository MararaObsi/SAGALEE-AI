import express from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import OpenAI from "openai";

const router = express.Router();
const uploadDirectory = path.join(process.cwd(), "uploads");
fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedExtensions = new Set([".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac"]);
const languageNames = { am: "Amharic", om: "Afaan Oromoo", en: "English" };

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDirectory),
    filename: (_req, file, callback) => callback(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  fileFilter: (_req, file, callback) => {
    if (!allowedExtensions.has(path.extname(file.originalname).toLowerCase())) {
      callback(new Error("Unsupported audio format. Upload MP3, WAV, M4A, AAC, OGG, or FLAC."));
      return;
    }
    callback(null, true);
  },
  limits: { fileSize: 25 * 1024 * 1024, files: 1 },
});

function handleUpload(req, res, next) {
  upload.single("audio")(req, res, (error) => {
    if (error) {
      const tooLarge = error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE";
      return res.status(400).json({ success: false, message: tooLarge ? "Audio files must be 25 MB or smaller." : error.message });
    }
    next();
  });
}

function getOpenAI() {
  if (!process.env.OPENAI_API_KEY) {
    const error = new Error("The server is missing its OpenAI API key.");
    error.status = 503;
    throw error;
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

async function callColab(pathname, init) {
  const baseUrl = process.env.COLAB_ML_URL?.replace(/\/+$/, "");
  const token = process.env.COLAB_ML_TOKEN;
  if (!baseUrl || !token) {
    const error = new Error("Start the SAGALE Colab notebook and set COLAB_ML_URL and COLAB_ML_TOKEN in backend/.env.");
    error.status = 503;
    throw error;
  }
  try {
    return await fetch(`${baseUrl}${pathname}`, {
      ...init,
      headers: { ...(init.headers || {}), Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(300_000),
    });
  } catch {
    const error = new Error("Could not reach the Colab model. Confirm its runtime is still connected and the tunnel URL is current.");
    error.status = 503;
    throw error;
  }
}

async function colabErrorMessage(response) {
  const data = await response.json().catch(() => ({}));
  return data.detail || data.message || `Colab model request failed (HTTP ${response.status}).`;
}

function apiError(error) {
  const status = Number(error?.status);
  if (status === 401 || status === 403) return { status: 502, message: "The AI service rejected the server credentials. Check the backend API key." };
  if (status === 404) return { status: 502, message: "The configured transcription model is unavailable to this API account. Check OPENAI_TRANSCRIPTION_MODEL and model access." };
  if (status === 429) {
    const code = String(error?.code || error?.error?.code || "");
    if (/quota|billing|usage_limit/i.test(code)) return { status: 429, message: "The OpenAI API account has reached its usage or billing limit. Check API billing and usage limits." };
    return { status: 429, message: "The AI service is rate limited. Wait a moment and try again." };
  }
  if (status === 400) return { status: 400, message: "OpenAI rejected this audio request. Confirm the file is a valid MP3, WAV, M4A, AAC, OGG, or FLAC under 25 MB, then try again." };
  if (!status || error?.name === "APIConnectionError") return { status: 503, message: "The backend could not connect to OpenAI. Check the backend machine's internet connection, then try again." };
  return { status: 502, message: `The AI service returned an error (HTTP ${status}). Please try again later.` };
}

function logAiFailure(label, error) {
  const apiKey = process.env.OPENAI_API_KEY;
  const safeMessage = String(error?.message || "No error message provided")
    .replace(apiKey || "\u0000", "[redacted]")
    .slice(0, 300);
  console.error(label, {
    name: error?.name || "Error",
    status: error?.status || null,
    code: error?.code || error?.cause?.code || null,
    type: error?.type || null,
    message: safeMessage,
  });
}

router.post("/upload", handleUpload, (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: "Please select an audio file." });
  return res.status(201).json({
    success: true,
    message: "Audio uploaded successfully.",
    file: { originalName: req.file.originalname, filename: req.file.filename, size: req.file.size },
  });
});

router.post("/transcribe", handleUpload, async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: "Please select an audio file." });

  try {
    const sourceLanguage = String(req.body.sourceLanguage || "auto");
    if (sourceLanguage !== "auto" && !languageNames[sourceLanguage]) {
      return res.status(400).json({ success: false, message: "Choose a supported source language." });
    }
    if (process.env.COLAB_ML_URL) {
      const formData = new FormData();
      const audioBytes = await fs.promises.readFile(req.file.path);
      formData.append("audio", new Blob([audioBytes], { type: req.file.mimetype || "application/octet-stream" }), req.file.originalname);
      formData.append("sourceLanguage", sourceLanguage);
      const response = await callColab("/api/audio/transcribe", { method: "POST", body: formData });
      if (!response.ok) return res.status(response.status).json({ success: false, message: await colabErrorMessage(response) });
      return res.json(await response.json());
    }
    const openai = getOpenAI();
    const options = {
      file: fs.createReadStream(req.file.path),
      model: process.env.OPENAI_TRANSCRIPTION_MODEL || "gpt-transcribe",
    };
    if (sourceLanguage !== "auto") options.languages = [sourceLanguage];
    const transcription = await openai.audio.transcriptions.create(options);
    const text = transcription.text?.trim();
    if (!text) return res.status(422).json({ success: false, message: "No lyrics could be recognized in this audio." });
    return res.json({ success: true, originalName: req.file.originalname, transcription: text, detectedLanguages: transcription.languages || [] });
  } catch (error) {
    if (error.status === 503) return res.status(503).json({ success: false, message: error.message });
    logAiFailure("Audio transcription failed:", error);
    const safeError = apiError(error);
    return res.status(safeError.status).json({ success: false, message: safeError.message });
  } finally {
    if (req.file?.path) await fs.promises.unlink(req.file.path).catch(() => {});
  }
});

router.post("/transform", express.json({ limit: "128kb" }), async (req, res) => {
  const { lyrics, sourceLanguage, targetLanguages } = req.body || {};
  if (typeof lyrics !== "string" || !lyrics.trim() || lyrics.length > 60000) {
    return res.status(400).json({ success: false, message: "Lyrics must contain 1 to 60,000 characters." });
  }
  if (sourceLanguage !== "auto" && !languageNames[sourceLanguage]) return res.status(400).json({ success: false, message: "Choose a supported source language." });
  if (!Array.isArray(targetLanguages) || targetLanguages.length > 3 || targetLanguages.some((code) => !languageNames[code]) || new Set(targetLanguages).size !== targetLanguages.length) {
    return res.status(400).json({ success: false, message: "Select up to three supported translation languages." });
  }

  const tasks = {};
  if (sourceLanguage === "am") tasks.transliteration = "Transliterate the Amharic-script lyrics into readable Latin script. Preserve line breaks, repetitions, punctuation, and verse structure. Do not translate or summarize. Return only the transliteration.";
  const translations = targetLanguages.filter((code) => code !== sourceLanguage);
  if (translations.length) {
    tasks.translations = `Translate the lyrics into each requested language: ${translations.map((code) => `${languageNames[code]} (${code})`).join(", ")}. Keep each translation faithful to the meaning and emotion, including poetic, metaphorical, repeated, or religious expressions. Preserve line breaks and verse structure. Return an object whose keys are the requested language codes and whose values are translated lyrics. Do not alter the source lyrics.`;
  }
  if (!Object.keys(tasks).length) return res.json({ success: true, transliteration: "", translations: {} });

  try {
    if (process.env.COLAB_ML_URL) {
      const response = await callColab("/api/audio/transform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lyrics, sourceLanguage, targetLanguages }),
      });
      if (!response.ok) return res.status(response.status).json({ success: false, message: await colabErrorMessage(response) });
      return res.json(await response.json());
    }
    const openai = getOpenAI();
    const response = await openai.responses.create({
      model: process.env.OPENAI_TEXT_MODEL || "gpt-6-luna",
      reasoning: { effort: "low" },
      instructions: "You process song lyrics. Follow the requested transformations carefully. Preserve all line breaks. Never add lyrics that were not supplied. If a phrase is unclear, preserve its uncertainty rather than inventing meaning. When the source language is Automatic detection, identify it from the supplied lyrics before transforming them.",
      input: JSON.stringify({ sourceLanguage: languageNames[sourceLanguage] || "Automatic detection", lyrics, tasks }),
      text: {
        format: {
          type: "json_schema",
          name: "lyric_transformations",
          strict: true,
          schema: {
            type: "object",
            properties: {
              transliteration: { type: "string" },
              translations: {
                type: "object",
                properties: { am: { type: "string" }, om: { type: "string" }, en: { type: "string" } },
                required: ["am", "om", "en"],
                additionalProperties: false,
              },
            },
            required: ["transliteration", "translations"],
            additionalProperties: false,
          },
        },
      },
    });
    const result = JSON.parse(response.output_text || "{}");
    return res.json({ success: true, transliteration: result.transliteration || "", translations: result.translations || {} });
  } catch (error) {
    if (error.status === 503) return res.status(503).json({ success: false, message: error.message });
    logAiFailure("Lyrics transformation failed:", error);
    const safeError = apiError(error);
    return res.status(safeError.status).json({ success: false, message: safeError.message });
  }
});

export default router;
