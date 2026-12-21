
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

async function readResponse(response, fallback) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || fallback);
  return data;
}

// Check backend connection
export async function checkBackendConnection() {
  try {
    const response = await fetch(`${API_BASE_URL}/`);

    if (!response.ok) {
      throw new Error("Backend connection failed");
    }

    return await response.json();
  } catch (error) {
    console.error("API Error:", error);
    throw error;
  }
}

// Upload audio file
export async function uploadAudio(audioFile) {
  const formData = new FormData();
  formData.append("audio", audioFile);

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/audio/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    return await readResponse(response, "Audio upload failed");
  } catch (error) {
    console.error("Audio Upload Error:", error);
    throw error;
  }
}

// NEW: Transcribe audio using AI
export async function transcribeAudio(audioFile, sourceLanguage = "auto") {
  const formData = new FormData();
  formData.append("audio", audioFile);
  formData.append("sourceLanguage", sourceLanguage);

  try {
    const response = await fetch(`${API_BASE_URL}/api/audio/transcribe`, {
      method: "POST",
      body: formData,
    });
    return await readResponse(response, "Song transcription failed");
  } catch (error) {
    console.error("Transcription Error:", error);
    throw error;
  }
}

export async function transformLyrics(lyrics, sourceLanguage, targetLanguages) {
  const response = await fetch(`${API_BASE_URL}/api/audio/transform`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lyrics, sourceLanguage, targetLanguages }),
  });
  return await readResponse(response, "Lyrics transformation failed");
}
