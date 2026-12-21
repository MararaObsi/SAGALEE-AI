# Run SAGALE AI with the free Colab model

This path avoids OpenAI API credits, but the Colab session must stay running while SAGALE is processing audio.

1. Open `SAGALE_ML_Colab.ipynb` in Google Colab.
2. In Colab, choose **Runtime → Change runtime type → GPU**.
3. Run the cells in order. When asked to upload a file, select `backend/colab_service.py` from this project.
   The install cell pins Transformers 4 and Hugging Face Hub below 1.0 so it stays compatible with Colab's preinstalled `datasets` package.
4. Wait for the last cell to print `COLAB_ML_URL` and `COLAB_ML_TOKEN`.
5. Add both values to `backend/.env` using the names shown in `backend/colab/backend.env.example`. Keep any existing variables; do not share the token.
6. Restart the backend. In Studio, choose Amharic, Afaan Oromoo, or English as the source language; Auto Detect is unavailable in this model path.

The public tunnel URL and token change when Colab restarts. Repeat steps 3–6 after reconnecting. The app routes audio through your backend, which forwards it to the token-protected Colab runtime. The model is `facebook/seamless-m4t-v2-large`, licensed CC-BY-NC-4.0. It is for non-commercial use. Its large size means Colab may fail to load it if a suitable GPU is unavailable. Transcription and translation quality for singing still needs evaluation on your songs.

This notebook runs a pre-trained model; it does not train on a dataset. Fine-tuning requires prepared audio/transcript pairs and a separate training workflow.
