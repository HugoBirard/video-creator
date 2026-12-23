"""
Prépare la piste audio + timestamps mot à mot pour Remotion 60 fps :
- Voix IA française expressive locale (Chatterbox Multilingual sur RTX 5060) + clonage auto si assets/voice_ref.wav existe
- Synchro exacte mot par mot via Faster-Whisper
- Habillage sonore minimaliste & soyeux (accords lo-fi Rhodes chauds + pops & whooshes UI doux, 100 % libres de droits)
- Génère public/audio/episode_master.wav + src/data/current_episode.json prêts pour `npx remotion render`
"""

from __future__ import annotations

import json
import math
import re
import subprocess
import sys
import wave
from pathlib import Path
from typing import Any

import imageio_ffmpeg
import librosa
import numpy as np
import soundfile as sf


REMOTION_DIR = Path(__file__).resolve().parent
_LOCAL_REF = REMOTION_DIR / "assets" / "voice_ref.wav"
_SIBLING_REF = REMOTION_DIR.parent / "studio-video-ia" / "assets" / "voice_ref.wav"
VOICE_REF = _LOCAL_REF if _LOCAL_REF.exists() else _SIBLING_REF
BEAT_PAUSE = 0.16
END_PAD = 0.70


def run_ffmpeg(args: list[str]) -> None:
    cmd = [imageio_ffmpeg.get_ffmpeg_exe(), "-y", *args]
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="replace")
    if res.returncode != 0:
        raise RuntimeError(f"FFmpeg failed:\n{res.stderr[-1500:]}")


def get_dur(p: Path) -> float:
    cmd = [imageio_ffmpeg.get_ffmpeg_exe(), "-i", str(p), "-f", "null", "-"]
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="replace")
    m = re.findall(r"time=(\d+):(\d+):(\d+\.\d+)", res.stderr)
    if m:
        h, mi, s = m[-1]
        return int(h) * 3600 + int(mi) * 60 + float(s)
    m2 = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", res.stderr)
    if m2:
        h, mi, s = m2.groups()
        return int(h) * 3600 + int(mi) * 60 + float(s)
    return 1.0


def tts_fix(text: str) -> str:
    out = text.replace("American Airlines", "Américanne Airlaïnze")
    out = out.replace("Steven Rothstein", "Stivène Rotchtaïne")
    out = out.replace("Steven", "Stivène")
    out = out.replace("Chicago", "Chikago")
    out = out.replace("miles", "maïlze")
    return out


def split_phrases(text: str) -> list[str]:
    parts = [p.strip() for p in re.split(r"(?<=[.!?])\s+", text.strip()) if p.strip()]
    merged: list[str] = []
    for p in parts:
        if merged and (len(p.split()) < 7 or len(merged[-1].split()) < 7) and (len(merged[-1].split()) + len(p.split()) <= 20):
            merged[-1] = merged[-1] + " " + p
        else:
            merged.append(p)
    return merged or [text.strip()]


def phrase_params(phrase: str) -> tuple[float, float, float]:
    p = phrase.strip()
    if p.endswith("!"):
        return 0.64, 0.50, 1.08
    if p.endswith("?"):
        return 0.60, 0.50, 1.07
    return 0.52, 0.54, 1.06


def generate_minimal_ui_bed(out_wav: Path, total_duration: float, scene_starts: list[float], sr: int = 44100) -> None:
    """
    Generate a clean, warm lo-fi electric piano (Rhodes-like) ambient progression
    + silky Apple/Motion-Design UI pop & soft whoosh transitions. 100% royalty-free.
    """
    n = int(math.ceil(total_duration * sr))
    audio = np.zeros(n, dtype=np.float64)
    rng = np.random.default_rng(2026)

    # Warm major-7th lo-fi chord progression (Fmaj7 -> Em7 -> Dm7 -> Cmaj7), 2.5s per chord
    chords = [
        [174.61, 220.00, 261.63, 329.63],  # Fmaj7
        [164.81, 196.00, 246.94, 293.66],  # Em7
        [146.83, 174.61, 220.00, 261.63],  # Dm7
        [130.81, 164.81, 196.00, 246.94],  # Cmaj7
    ]
    chord_dur = 2.6
    n_chords = int(total_duration / chord_dur) + 1
    for ci in range(n_chords):
        st = int(ci * chord_dur * sr)
        L = min(int((chord_dur + 0.35) * sr), n - st)
        if L <= 0:
            break
        u = np.linspace(0.0, L / sr, L, endpoint=False)
        env = np.minimum(u / 0.04, 1.0) * np.exp(-u * 1.15)
        sig = np.zeros(L, dtype=np.float64)
        for f0 in chords[ci % len(chords)]:
            # Warm Rhodes bell + fundamental
            sig += 0.11 * np.sin(2 * np.pi * f0 * u) + 0.03 * np.sin(2 * np.pi * 2 * f0 * u) * np.exp(-u * 3.0)
        audio[st : st + L] += sig * env * 0.55

    # Add silky UI "pop" + gentle air whoosh at every scene switch
    for sc_t in scene_starts:
        if sc_t <= 0.05:
            continue
        # Soft tactile UI pop (220Hz -> 540Hz quick sine chirp, 65ms)
        pos = max(0, int((sc_t - 0.02) * sr))
        L = min(int(0.075 * sr), n - pos)
        if L > 10:
            u = np.linspace(0.0, 1.0, L)
            freq = 240.0 + 380.0 * (u ** 0.7)
            ph = 2 * np.pi * np.cumsum(freq) / sr
            pop = 0.24 * np.sin(ph) * (np.sin(np.pi * u) ** 1.4)
            audio[pos : pos + L] += pop

        # Silky filtered air whoosh (180ms)
        wpos = max(0, int((sc_t - 0.11) * sr))
        wL = min(int(0.22 * sr), n - wpos)
        if wL > 40:
            u = np.linspace(0.0, 1.0, wL)
            noise = rng.normal(0.0, 1.0, wL)
            smooth = np.convolve(noise, np.ones(35) / 35.0, mode="same")
            audio[wpos : wpos + wL] += 0.13 * smooth * (np.sin(np.pi * u) ** 2)

    # Fade in & out
    fi = min(int(0.6 * sr), n)
    fo = min(int(1.4 * sr), n)
    audio[:fi] *= np.linspace(0.0, 1.0, fi)
    audio[-fo:] *= np.linspace(1.0, 0.0, fo)

    audio = np.tanh(audio * 0.85) * 0.65
    pcm = (audio * 32767.0).astype(np.int16)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def main(ep_json_path: Path) -> None:
    import torch
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    from faster_whisper import WhisperModel

    ep = json.loads(ep_json_path.read_text(encoding="utf-8"))
    work = REMOTION_DIR / "_audio_build"
    work.mkdir(parents=True, exist_ok=True)
    pub_audio = REMOTION_DIR / "public" / "audio"
    pub_audio.mkdir(parents=True, exist_ok=True)
    data_dir = REMOTION_DIR / "src" / "data"
    data_dir.mkdir(parents=True, exist_ok=True)

    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"[1/4] Chargement Chatterbox Multilingual ({device.upper()}) + Faster-Whisper...")
    tts = ChatterboxMultilingualTTS.from_pretrained(device=device)
    whisper = WhisperModel("small", device="cpu", compute_type="int8")

    ref_wav_str = str(VOICE_REF) if VOICE_REF.exists() else None
    banned = ("amara.org", "sous-titr", "soustitr", "merci d'avoir regardé")

    scene_wavs: list[Path] = []
    out_scenes: list[dict[str, Any]] = []
    all_words: list[dict[str, Any]] = []
    scene_starts: list[float] = []
    cursor = 0.0

    print(f"[2/4] Synthese vocale pour {len(ep['scenes'])} scenes...")
    for i, sc in enumerate(ep["scenes"]):
        sid = sc["id"]
        phrases = split_phrases(sc["text"])
        p_wavs: list[Path] = []
        sc_words: list[dict[str, Any]] = []
        local_c = 0.0

        for pi, ph in enumerate(phrases):
            raw_w = work / f"{sid}_p{pi}_raw.wav"
            pre_w = work / f"{sid}_p{pi}_pre.wav"
            seg_w = work / f"{sid}_p{pi}.wav"

            exp_n = max(2, len(ph.split()))
            spoken = tts_fix(ph)
            exag, cfg, tempo = phrase_params(ph)
            pw: list[dict[str, Any]] = []

            for attempt in range(3):
                kwargs: dict[str, Any] = {"language_id": "fr", "exaggeration": exag, "cfg_weight": cfg}
                if ref_wav_str:
                    kwargs["audio_prompt_path"] = ref_wav_str
                wav_t = tts.generate(spoken, **kwargs)
                sf.write(str(raw_w), wav_t.squeeze().cpu().numpy(), tts.sr)
                if i == 0 and pi == 0 and ref_wav_str is None:
                    ref_wav_str = str(raw_w)

                run_ffmpeg(
                    [
                        "-i",
                        str(raw_w),
                        "-af",
                        (
                            "silenceremove=start_periods=1:start_duration=0.04:start_threshold=-38dB,"
                            "areverse,"
                            "silenceremove=start_periods=1:start_duration=0.04:start_threshold=-38dB,"
                            "areverse,"
                            f"atempo={tempo:.2f}"
                        ),
                        "-ar",
                        "44100",
                        "-ac",
                        "1",
                        str(pre_w),
                    ]
                )
                w16, _ = librosa.load(str(pre_w), sr=16000, mono=True)
                segs, _ = whisper.transcribe(
                    w16.astype(np.float32),
                    language="fr",
                    word_timestamps=True,
                    initial_prompt=ph,
                    beam_size=3,
                    vad_filter=(len(w16) > 16000 * 4.5),
                    condition_on_previous_text=False,
                )
                pw = []
                for s in segs:
                    if any(b in (s.text or "").lower() for b in banned):
                        continue
                    if s.words:
                        for w in s.words:
                            wt = w.word.strip()
                            if not wt or any(b in wt.lower() for b in banned):
                                continue
                            if pw and (float(w.start) - pw[-1]["end"] > 1.3):
                                break
                            pw.append({"text": wt, "start": float(w.start), "end": max(float(w.end), float(w.start) + 0.06)})

                if max(1, int(exp_n * 0.65)) <= len(pw) <= int(exp_n * 1.40) + 4:
                    break
                print(f"      (retry {sid}_p{pi} #{attempt + 2}: {len(pw)}/{exp_n} mots)")

            is_last = pi == len(phrases) - 1
            pad_s = (END_PAD if i == len(ep["scenes"]) - 1 else BEAT_PAUSE) if is_last else 0.06
            if pw:
                cut_e = pw[-1]["end"] + 0.10
                run_ffmpeg(
                    [
                        "-i",
                        str(pre_w),
                        "-t",
                        f"{cut_e:.3f}",
                        "-af",
                        f"afade=t=out:st={max(0.0, cut_e - 0.03):.3f}:d=0.03,apad=pad_dur={pad_s}",
                        "-ar",
                        "44100",
                        "-ac",
                        "1",
                        str(seg_w),
                    ]
                )
            else:
                run_ffmpeg(["-i", str(pre_w), "-af", f"apad=pad_dur={pad_s}", "-ar", "44100", "-ac", "1", str(seg_w)])

            sdur = get_dur(seg_w)
            if not pw:
                toks = ph.split()
                step = max(0.10, (sdur - pad_s) / max(1, len(toks)))
                pw = [{"text": tok, "start": j * step, "end": (j + 1) * step} for j, tok in enumerate(toks)]

            for w in pw:
                sc_words.append({"text": w["text"], "start": local_c + w["start"], "end": local_c + w["end"]})
            p_wavs.append(seg_w)
            local_c += sdur

        sc_wav = work / f"{sid}.wav"
        if len(p_wavs) == 1:
            sc_wav.write_bytes(p_wavs[0].read_bytes())
        else:
            pl = work / f"{sid}_list.txt"
            pl.write_text("\n".join(f"file '{p.as_posix()}'" for p in p_wavs), encoding="utf-8")
            run_ffmpeg(["-f", "concat", "-safe", "0", "-i", str(pl), "-c:a", "pcm_s16le", str(sc_wav)])

        sc_dur = get_dur(sc_wav)
        t0, t1 = cursor, cursor + sc_dur
        scene_starts.append(t0)
        for w in sc_words:
            all_words.append({"text": w["text"], "start": round(t0 + w["start"], 3), "end": round(t0 + w["end"], 3)})

        out_scenes.append(
            {
                "id": sid,
                "start": round(t0, 3),
                "end": round(t1, 3),
                "mood": sc.get("mood", "neutral"),
                "headline": sc.get("headline", ""),
                "visual": sc["visual"],
            }
        )
        scene_wavs.append(sc_wav)
        cursor = t1
        print(f"    - {sid}: {sc_dur:.2f}s ({len(sc_words)} mots)")

    print(f"[3/4] Mixage voix propre + bande-son lo-fi minimaliste + UI SFX ({cursor:.2f}s)...")
    v_list = work / "all_voice.txt"
    v_list.write_text("\n".join(f"file '{w.as_posix()}'" for w in scene_wavs), encoding="utf-8")
    voice_raw = work / "voice_raw.wav"
    run_ffmpeg(["-f", "concat", "-safe", "0", "-i", str(v_list), "-c:a", "pcm_s16le", str(voice_raw)])

    bed_wav = work / "ui_bed.wav"
    generate_minimal_ui_bed(bed_wav, cursor, scene_starts)

    master_wav = pub_audio / "episode_master.wav"
    run_ffmpeg(
        [
            "-i",
            str(voice_raw),
            "-i",
            str(bed_wav),
            "-filter_complex",
            (
                "[0:a]highpass=f=85,equalizer=f=3000:t=q:w=1.4:g=2.2,"
                "acompressor=threshold=-18dB:ratio=3:attack=4:release=50:makeup=2.2,volume=1.35[v];"
                "[1:a]volume=0.32[b];"
                "[v][b]amix=inputs=2:duration=first:dropout_transition=1,alimiter=limit=0.95[aout]"
            ),
            "-map",
            "[aout]",
            "-ar",
            "44100",
            "-ac",
            "2",
            str(master_wav),
        ]
    )

    out_json = {
        "episodeId": ep["episodeId"],
        "brand": ep.get("brand", "HISTOIRES VRAIES"),
        "themeId": ep.get("themeId", "claudeCream"),
        "audioFile": "audio/episode_master.wav",
        "durationSec": round(cursor, 3),
        "captionPosition": ep.get("captionPosition", "top"),
        "showMascot": ep.get("showMascot", True),
        "scenes": out_scenes,
        "words": all_words,
    }
    json_out_path = data_dir / "current_episode.json"
    json_out_path.write_text(json.dumps(out_json, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[4/4] PRET POUR REMOTION ! -> {json_out_path} ({cursor:.2f}s, {len(all_words)} mots)")


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve())
