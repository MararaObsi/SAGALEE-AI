"""Temporary Colab inference service for SAGALE AI.

Run this file in a Colab GPU runtime. It loads the pre-trained SeamlessM4T v2
model once and serves the same endpoints used by SAGALE's Node backend.
"""

import os
import tempfile
from pathlib import Path

import epitran
import librosa
import numpy as np
import torch
from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from pydantic import BaseModel
from transformers import AutoProcessor, SeamlessM4Tv2Model


MODEL_ID = "facebook/seamless-m4t-v2-large"
LANGUAGE_CODES = {"am": "amh", "om": "gaz", "en": "eng"}
TOKEN = os.environ.get("SAGALE_SERVICE_TOKEN", "")
if not TOKEN:
    raise RuntimeError("Set SAGALE_SERVICE_TOKEN before starting the Colab service.")

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
DTYPE = torch.float16 if DEVICE == "cuda" else torch.float32
processor = AutoProcessor.from_pretrained(MODEL_ID)
model = SeamlessM4Tv2Model.from_pretrained(MODEL_ID, torch_dtype=DTYPE).to(DEVICE).eval()
amharic_transliterator = epitran.Epitran("amh-Ethi")
app = FastAPI(title="SAGALE local ML service")


def authorize(authorization: str | None) -> None:
    if authorization != f"Bearer {TOKEN}":
        raise HTTPException(status_code=401, detail="Invalid SAGALE service token.")


def decode_output(output) -> str:
    token_ids = output[0]
    if isinstance(token_ids, torch.Tensor):
        token_ids = token_ids.detach().cpu().tolist()
    if token_ids and isinstance(token_ids[0], list):
        token_ids = token_ids[0]
    return processor.decode(token_ids, skip_special_tokens=True).strip()


def transcribe_path(audio_path: str, source_language: str) -> str:
    source_code = LANGUAGE_CODES.get(source_language)
    if not source_code:
        raise ValueError("Choose Amharic, Afaan Oromoo, or English. Auto-detect is unavailable in this local model mode.")
    audio, _ = librosa.load(audio_path, sr=16_000, mono=True)
    if not len(audio):
        raise ValueError("The audio file contains no readable audio.")
    # Short chunks keep memory bounded and give the speech model manageable segments.
    chunk_samples = 24 * 16_000
    parts = []
    for offset in range(0, len(audio), chunk_samples):
        chunk = audio[offset:offset + chunk_samples]
        inputs = processor(audios=chunk, sampling_rate=16_000, return_tensors="pt")
        inputs = {key: value.to(DEVICE) if hasattr(value, "to") else value for key, value in inputs.items()}
        with torch.inference_mode():
            output = model.generate(**inputs, tgt_lang=source_code, generate_speech=False)
        text_part = decode_output(output)
        if text_part:
            parts.append(text_part)
    text = "\n".join(parts)
    if not text:
        raise ValueError("The model did not recognize lyrics in this audio.")
    return text


def translate_text(text: str, source_language: str, target_language: str) -> str:
    source_code = LANGUAGE_CODES.get(source_language)
    target_code = LANGUAGE_CODES.get(target_language)
    if not source_code or not target_code:
        raise ValueError("Choose supported source and target languages.")
    if source_code == target_code:
        return text
    translated_lines = []
    for line in text.splitlines():
        if not line.strip():
            translated_lines.append("")
            continue
        inputs = processor(text=line, src_lang=source_code, return_tensors="pt")
        inputs = {key: value.to(DEVICE) if hasattr(value, "to") else value for key, value in inputs.items()}
        with torch.inference_mode():
            output = model.generate(**inputs, tgt_lang=target_code, generate_speech=False)
        translated_lines.append(decode_output(output))
    return "\n".join(translated_lines)


@app.get("/health")
def health(authorization: str | None = Header(default=None)):
    authorize(authorization)
    return {"success": True, "status": "ready", "device": DEVICE, "model": MODEL_ID}


@app.post("/api/audio/transcribe")
async def transcribe(
    audio: UploadFile = File(...),
    sourceLanguage: str = Form("auto"),
    authorization: str | None = Header(default=None),
):
    authorize(authorization)
    suffix = Path(audio.filename or "audio.mp3").suffix or ".mp3"
    temp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as temp_file:
            temp_path = temp_file.name
            while chunk := await audio.read(1024 * 1024):
                temp_file.write(chunk)
        transcription = transcribe_path(temp_path, sourceLanguage)
        return {
            "success": True,
            "originalName": audio.filename or "audio",
            "transcription": transcription,
            "detectedLanguages": [{"code": sourceLanguage}] if sourceLanguage != "auto" else [],
        }
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    except Exception as error:
        print(f"SAGALE transcription model error: {type(error).__name__}")
        raise HTTPException(status_code=502, detail="The Colab model could not transcribe this file.") from error
    finally:
        if temp_path:
            Path(temp_path).unlink(missing_ok=True)


class TransformRequest(BaseModel):
    lyrics: str
    sourceLanguage: str
    targetLanguages: list[str]


@app.post("/api/audio/transform")
def transform(request: TransformRequest, authorization: str | None = Header(default=None)):
    authorize(authorization)
    if not request.lyrics.strip() or len(request.lyrics) > 60_000:
        raise HTTPException(status_code=400, detail="Lyrics must contain 1 to 60,000 characters.")
    if request.sourceLanguage not in LANGUAGE_CODES:
        raise HTTPException(status_code=400, detail="Choose a supported source language.")
    if any(code not in LANGUAGE_CODES for code in request.targetLanguages):
        raise HTTPException(status_code=400, detail="A selected target language is unsupported.")
    try:
        transliteration = ""
        if request.sourceLanguage == "am":
            transliteration = "\n".join(
                amharic_transliterator.transliterate(line) if line.strip() else ""
                for line in request.lyrics.splitlines()
            )
        translations = {
            code: translate_text(request.lyrics, request.sourceLanguage, code)
            for code in request.targetLanguages
            if code != request.sourceLanguage
        }
        return {"success": True, "transliteration": transliteration, "translations": translations}
    except Exception as error:
        print(f"SAGALE transformation model error: {type(error).__name__}")
        raise HTTPException(status_code=502, detail="The Colab model could not transform these lyrics.") from error
