import asyncio
import json
import os
import subprocess
from pathlib import Path
import edge_tts

VOICE = "en-US-AvaMultilingualNeural"
RATE = "+2%"
ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "artifacts" / "audio"
AUDIO_DIR.mkdir(parents=True, exist_ok=True)

# Phonetic, broadcast-quality spoken English script (~182 words at +2% -> ~100-104s total, zero raw code symbols)
SCENES = [
    {
        "id": "01_intro_rotation",
        "text": (
            "Welcome to SolBrief Studio — a real-time analytics and media desk for Solana, "
            "powered by live CoinGecko data and Solana Devnet. "
            "Our Sector Rotation Strip tracks volume share, turnover, and cap-weighted momentum across "
            "DeFi, Infrastructure, D-Pin and A-I, and Consumer and Meme to pinpoint capital rotation."
        ),
    },
    {
        "id": "02_longtail_scanner",
        "text": (
            "On the left, the Long-Tail Anomaly Scanner pulls twenty volatile Solana assets through a "
            "server-side CoinGecko pipeline while excluding stablecoins. "
            "Our cross-sectional Turnover Z-Score compares volume-to-market-cap against the cohort average, "
            "surfacing long-tail breakouts alongside seven-day range position and a Conviction Score."
        ),
    },
    {
        "id": "03_canvas_studio",
        "text": (
            "Click any token, and Research Card Studio draws a twelve-hundred by six-seventy-five "
            "poster live on HTML5 canvas with a seven-day gradient sparkline, high-low markers, and three gauges. "
            "Toggle your thesis stance, edit the desk note, export the PNG card, or copy the Markdown brief."
        ),
    },
    {
        "id": "04_embed_wire",
        "text": (
            "Open the inline inspector below the header to check canonical thesis JSON, "
            "then inspect live Solana Devnet wire bytes — confirming a compact packet under twelve hundred thirty-two bytes "
            "with compute budget instructions and an S-P-L Memo."
        ),
    },
    {
        "id": "05_proof_of_call",
        "text": (
            "Finally, SolBrief ends post-hoc call deletion. Every brief computes a live Web Crypto SHA-two-fifty-six hash. "
            "One click on Instant Judge Burner signs a live Devnet blockhash Proof-of-Call stamp, "
            "verifies the Ed-two-five-five-one-nine signature, and links straight to Solscan. "
            "Original alpha, shareable media, and cryptographic proof — in SolBrief Studio."
        ),
    },
]


def probe_duration(filepath: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(filepath),
        ],
        text=True,
    ).strip()
    return float(out)


async def generate_all():
    manifest = []
    for scene in SCENES:
        raw_mp3 = AUDIO_DIR / f"{scene['id']}_raw.mp3"
        norm_mp3 = AUDIO_DIR / f"{scene['id']}.mp3"

        comm = edge_tts.Communicate(scene["text"], voice=VOICE, rate=RATE)
        await comm.save(str(raw_mp3))

        # Normalize to -16 LUFS broadcast loudness (zero tempo warping!)
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i",
                str(raw_mp3),
                "-af",
                "loudnorm=I=-16:TP=-1.5:LRA=11",
                "-c:a",
                "libmp3lame",
                "-b:a",
                "192k",
                str(norm_mp3),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        os.remove(raw_mp3)

        dur = probe_duration(norm_mp3)
        manifest.append(
            {
                "id": scene["id"],
                "file": str(norm_mp3),
                "durationSec": round(dur, 3),
            }
        )
        print(f"Generated {scene['id']}: {dur:.2f}s")

    # Concatenate with 0.45s natural broadcast pauses between scenes
    silence_mp3 = AUDIO_DIR / "pause_450ms.mp3"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-f",
            "lavfi",
            "-i",
            "anullsrc=r=24000:cl=mono",
            "-t",
            "0.45",
            "-c:a",
            "libmp3lame",
            "-b:a",
            "192k",
            str(silence_mp3),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    concat_list = AUDIO_DIR / "concat.txt"
    lines = []
    for idx, item in enumerate(manifest):
        safe_path = item["file"].replace("\\", "/")
        lines.append(f"file '{safe_path}'")
        if idx < len(manifest) - 1:
            safe_pause = str(silence_mp3).replace("\\", "/")
            lines.append(f"file '{safe_pause}'")
    concat_list.write_text("\n".join(lines), encoding="utf-8")

    master_audio = AUDIO_DIR / "voiceover_master.mp3"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(concat_list),
            "-c:a",
            "libmp3lame",
            "-b:a",
            "192k",
            str(master_audio),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    total_dur = probe_duration(master_audio)
    result = {
        "voice": VOICE,
        "pauseSec": 0.45,
        "totalDurationSec": round(total_dur, 3),
        "masterAudio": str(master_audio),
        "scenes": manifest,
    }
    manifest_path = AUDIO_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(f"Master voiceover ready: {total_dur:.2f}s -> {master_audio}")


if __name__ == "__main__":
    asyncio.run(generate_all())
