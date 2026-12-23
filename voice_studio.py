r"""
Viral Studio Hub — Studio de Clonage Vocal Chatterbox (100 % gratuit, local sur GPU NVIDIA / CPU).

Permet de donner une vraie voix humaine ultra-naturelle et expressive à tes vidéos :
1. Enregistrer 10 secondes de ta propre voix au micro :
       python voice_studio.py --record
2. Importer un extrait audio/vidéo propre (.wav, .mp3, .m4a, .mp4) :
       python voice_studio.py --import-file "C:\chemin\vers\voix.mp3" --start 5 --duration 10
3. Tester immédiatement le rendu Chatterbox avec la voix actuelle (assets/voice_ref.wav) :
       python voice_studio.py --test
"""

from __future__ import annotations

import argparse
import subprocess
import wave
from pathlib import Path

import imageio_ffmpeg


PROJ_DIR = Path(__file__).resolve().parent
_SIBLING_ASSETS = PROJ_DIR.parent / "studio-video-ia" / "assets"
ASSETS_DIR = _SIBLING_ASSETS if _SIBLING_ASSETS.exists() else (PROJ_DIR / "assets")
VOICE_REF = ASSETS_DIR / "voice_ref.wav"
TEST_OUT = ASSETS_DIR / "voice_test_chatterbox.wav"


def run_ffmpeg(args: list[str]) -> None:
    cmd = [imageio_ffmpeg.get_ffmpeg_exe(), "-y", *args]
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="replace")
    if res.returncode != 0:
        raise RuntimeError(f"FFmpeg error:\n{res.stderr[-1500:]}")


def clean_reference_audio(src: Path, dst: Path, start_s: float = 0.0, duration_s: float = 11.0) -> None:
    """Extract a clean, denoised, mono 24kHz voice prompt ideal for Chatterbox zero-shot cloning."""
    dst.parent.mkdir(parents=True, exist_ok=True)
    args = []
    if start_s > 0:
        args.extend(["-ss", f"{start_s:.2f}"])
    args.extend(["-i", str(src)])
    if duration_s > 0:
        args.extend(["-t", f"{duration_s:.2f}"])
    args.extend(
        [
            "-af",
            (
                "highpass=f=85,lowpass=f=11000,"
                "silenceremove=start_periods=1:start_duration=0.05:start_threshold=-40dB,"
                "loudnorm=I=-16:TP=-1.5:LRA=11"
            ),
            "-ar",
            "24000",
            "-ac",
            "1",
            "-c:a",
            "pcm_s16le",
            str(dst),
        ]
    )
    run_ffmpeg(args)
    print(f"OK Voix de reference enregistree et nettoyee : {dst}")


def record_from_mic(seconds: int = 10, sr: int = 24000) -> None:
    import sounddevice as sd

    print("\n=== ENREGISTREMENT VOIX DE REFERENCE (CHATTERBOX) ===")
    print("Conseil : parle naturellement avec de l'energie (comme pour un TikTok),")
    print("sans musique de fond, pendant 10 secondes.")
    print("Exemple a lire : 'Aujourd'hui je te raconte une histoire completement folle")
    print("que presque personne ne connait vraiment, reste bien jusqu'a la fin !'\n")
    input("Appuie sur ENTREE pour demarrer l'enregistrement de 10 secondes... ")
    print("ENREGISTREMENT EN COURS... PARLE !")
    rec = sd.rec(int(seconds * sr), samplerate=sr, channels=1, dtype="int16")
    sd.wait()
    print("Enregistrement termine ! Nettoyage audio...")

    tmp = ASSETS_DIR / "_raw_mic.wav"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(tmp), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(rec.tobytes())

    clean_reference_audio(tmp, VOICE_REF, start_s=0.0, duration_s=float(seconds))
    tmp.unlink(missing_ok=True)


def test_chatterbox_clone(sample_text: str) -> None:
    import soundfile as sf
    import torch
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS

    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Chargement Chatterbox Multilingual sur {device.upper()}...")
    tts = ChatterboxMultilingualTTS.from_pretrained(device=device)

    kwargs = {"language_id": "fr", "exaggeration": 0.52, "cfg_weight": 0.50}
    if VOICE_REF.exists():
        print(f"Clonage actif avec : {VOICE_REF}")
        kwargs["audio_prompt_path"] = str(VOICE_REF)
    else:
        print("Aucune assets/voice_ref.wav trouvee -> test avec la voix par defaut.")

    wav = tts.generate(sample_text, **kwargs)
    TEST_OUT.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(TEST_OUT), wav.squeeze().cpu().numpy(), tts.sr)
    print(f"OK Extrait test genere : {TEST_OUT}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Studio de clonage vocal Chatterbox (Viral Studio Hub)")
    parser.add_argument("--record", action="store_true", help="Enregistrer 10s au micro comme voix de reference")
    parser.add_argument("--import-file", type=str, help="Importer un fichier audio/video comme voix de reference")
    parser.add_argument("--start", type=float, default=0.0, help="Seconde de debut pour --import-file")
    parser.add_argument("--duration", type=float, default=11.0, help="Duree en secondes pour --import-file")
    parser.add_argument("--test", action="store_true", help="Generer un extrait test Chatterbox")
    parser.add_argument(
        "--text",
        type=str,
        default="En mille neuf cent quatre-vingt-sept, American Airlines a commis l'erreur la plus chère de l'histoire de l'aviation !",
        help="Texte de test en français",
    )
    args = parser.parse_args()

    if args.record:
        record_from_mic(seconds=10)
        test_chatterbox_clone(args.text)
    elif args.import_file:
        clean_reference_audio(Path(args.import_file), VOICE_REF, start_s=args.start, duration_s=args.duration)
        test_chatterbox_clone(args.text)
    elif args.test:
        test_chatterbox_clone(args.text)
    else:
        parser.print_help()


if __name__ == "__main__":
    main()
