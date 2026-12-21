
const API_BASE_URL = "http://localhost:4000";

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

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Audio upload failed");
    }

    return data;
  } catch (error) {
    console.error("Audio Upload Error:", error);
    throw error;
  }
}
