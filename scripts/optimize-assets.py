"""Create WebP/WOFF2 replacements from verified source assets."""
import argparse
import subprocess
from pathlib import Path

from fontTools.ttLib import TTFont

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("sources", nargs="+", type=Path)
args = parser.parse_args()
for source in args.sources:
    if source.suffix == ".png":
        target = source.with_suffix(".webp")
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin",
                        "-n", "-i", str(source), "-c:v", "libwebp", "-lossless", "1",
                        "-compression_level", "6", str(target)], check=True)
    elif source.suffix == ".ttf":
        target = source.with_suffix(".woff2")
        if target.exists():
            raise FileExistsError(target)
        with TTFont(source) as font:
            font.flavor = "woff2"
            font.save(target)
        with TTFont(source) as original, TTFont(target) as compressed:
            if original.getBestCmap() != compressed.getBestCmap():
                raise ValueError(f"Character mapping changed: {source}")
    else:
        raise ValueError(f"Unsupported asset: {source}")
    if target.stat().st_size >= source.stat().st_size:
        target.unlink()
        raise ValueError(f"Output was not smaller: {source}")
    print(f"{source}: {source.stat().st_size} → {target.stat().st_size} bytes")
