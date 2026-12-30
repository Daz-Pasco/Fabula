import io
import logging
import wave
from pathlib import Path

import numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro
from kokoro_onnx.config import SAMPLE_RATE
from phonemizer import phonemize
from phonemizer.logger import get_logger

from voices import LANGUAGES

logging.getLogger("kokoro_onnx").setLevel(logging.CRITICAL)
SILENT = get_logger("quiet")


class Unspeakable(ValueError):
    pass


class Speaker:
    def __init__(self, models: Path):
        options = ort.SessionOptions()
        options.intra_op_num_threads = 2
        options.inter_op_num_threads = 1
        options.add_session_config_entry("session.intra_op.allow_spinning", "0")
        session = ort.InferenceSession(
            models / "kokoro-v1.0.onnx", options, providers=["CPUExecutionProvider"]
        )
        self.kokoro = Kokoro.from_session(session, str(models / "voices.npz"))
        for voice in LANGUAGES:
            self.speak(voice, "1")

    def speak(self, voice: str, text: str) -> bytes:
        phonemes = self.phonemes(voice, text)
        if not any(map(str.isalpha, phonemes)):
            raise Unspeakable
        audio, _ = self.kokoro.create(phonemes, voice, is_phonemes=True)
        return to_wav(audio)

    def phonemes(self, voice: str, text: str) -> str:
        return phonemize(
            text.replace("\0", " "),
            LANGUAGES[voice],
            strip=True,
            preserve_punctuation=True,
            with_stress=True,
            language_switch="remove-flags",
            logger=SILENT,
        )


def to_wav(audio: np.ndarray) -> bytes:
    peak = max(1.0, float(np.abs(audio).max()))
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(SAMPLE_RATE)
        wav.writeframes((audio / peak * 32767).astype("<i2").tobytes())
    return buffer.getvalue()
