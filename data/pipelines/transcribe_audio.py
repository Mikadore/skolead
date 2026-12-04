#!/usr/bin/env python3
"""Transcribe an audio file (default: the 20-minute ON.1.059 EN podcast WAV).

faster-whisper crashes when handed the file directly on Python 3.14
(PyAV 19 removed the `metadata_errors` kwarg its decoder uses), so the audio
is first decoded with ffmpeg to 16 kHz mono PCM and fed to the model as a
numpy array.

Usage:
    python3 transcribe_audio.py [--wav FILE] [--out FILE] [--model NAME]
"""
import argparse
import subprocess
import tempfile
import time
import wave
from pathlib import Path


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    base = Path(__file__).resolve().parent.parent
    ap.add_argument("--wav", type=Path, default=base / "raw/32_ON_1_059_en.wav")
    ap.add_argument("--out", type=Path, default=base / "pipelines/work/transcripts/32_ON_1_059_en_transcript.txt")
    ap.add_argument("--model", default="base")
    ap.add_argument("--language", default="en")
    args = ap.parse_args()
    args.out.parent.mkdir(parents=True, exist_ok=True)

    import numpy as np
    from faster_whisper import WhisperModel

    t0 = time.time()
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_path = Path(tmp.name)
    try:
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(args.wav), "-ar", "16000", "-ac", "1",
             "-c:a", "pcm_s16le", str(tmp_path)],
            check=True,
        )
        with wave.open(str(tmp_path), "rb") as w:
            audio = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16)
        audio = audio.astype(np.float32) / 32768.0
    finally:
        tmp_path.unlink(missing_ok=True)

    model = WhisperModel(args.model, device="cpu", compute_type="int8")
    segments, info = model.transcribe(audio, language=args.language, vad_filter=True, beam_size=1)
    lines = [f"[{seg.start:07.2f} --> {seg.end:07.2f}] {seg.text.strip()}" for seg in segments]
    args.out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(
        f"transcribed {info.duration:.1f}s ({len(lines)} segments) with '{args.model}' "
        f"in {time.time() - t0:.0f}s -> {args.out}"
    )


if __name__ == "__main__":
    main()
