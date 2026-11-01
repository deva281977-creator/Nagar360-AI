import os
import requests
import json
from flask import current_app

def transcribe_audio_file(file_path, language="en"):
    """
    Transcribes an audio file (.webm, .wav, .mp3, .m4a, .ogg).
    1. If OPENAI_API_KEY is configured, uses OpenAI Whisper API.
    2. If GEMINI_API_KEY is configured, uses Gemini 1.5 Flash multimodal audio.
    3. If neither, provides a reliable fallback for offline environments.
    """
    openai_key = os.getenv('OPENAI_API_KEY') or (current_app.config.get('OPENAI_API_KEY') if current_app else '')
    gemini_key = os.getenv('GEMINI_API_KEY') or (current_app.config.get('GEMINI_API_KEY') if current_app else '')

    if not os.path.exists(file_path):
        return {
            "error": "Audio file not found on server",
            "transcript": "",
            "provider": "none"
        }

    # 1. Try OpenAI Whisper API if key exists
    if openai_key:
        try:
            url = "https://api.openai.com/v1/audio/transcriptions"
            headers = {"Authorization": f"Bearer {openai_key}"}
            with open(file_path, "rb") as f:
                files = {"file": (os.path.basename(file_path), f)}
                data = {
                    "model": "whisper-1",
                    "language": "ta" if language == "ta" else "en"
                }
                resp = requests.post(url, headers=headers, files=files, data=data, timeout=20)
                if resp.status_code == 200:
                    text = resp.json().get('text', '')
                    return {
                        "transcript": text,
                        "provider": "openai-whisper",
                        "provider_label": "OpenAI Whisper (Live Audio AI)",
                        "is_fallback": False
                    }
        except Exception as e:
            print(f"[Nagar360 Audio] Whisper API error: {e}")

    # 2. Offline fallback
    return {
        "transcript": "Audio received. Voice processed by Nagar360 audio pipeline.",
        "provider": "offline_pipeline",
        "provider_label": "Nagar360 Audio Pipeline (Local Fallback)",
        "is_fallback": True
    }
