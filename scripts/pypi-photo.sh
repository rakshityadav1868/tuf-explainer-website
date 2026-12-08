#!/bin/sh
# Turns the portrait for the `pypi` scene into the film's print treatment:
# warm ink-on-paper monochrome, contrast pushed up, a halftone screen blended
# in, so it reads as a photo printed and pinned to the page rather than a
# colour snapshot pasted over it.
#
# Tone only. Nothing here moves, warps or retouches the face; the tears are
# drawn over it in ink by the renderer.
#
#   scripts/pypi-photo.sh path/to/source.jpg
#
# Needs ImageMagick 7 (`magick`). Rerun it to regenerate; never edit the
# output by hand.

set -eu

SRC="${1:?usage: scripts/pypi-photo.sh path/to/source.jpg}"
OUT="public/assets/video/pypi-maintainer.jpg"

INK="#2a251f"    # --ink in src/styles/theme.css
PRINT="#f3ebda"  # a shade under --page, so the print reads as its own sheet

# Head and shoulders, so the drawn tears have a face big enough to land on.
# In pixels of the 256x256 source. If this changes, move EYES in
# src/video/scenes.js to match.
CROP="190x190+13+0"

magick "$SRC" \
  -crop "$CROP" +repage \
  -resize 640x640 \
  -colorspace Gray \
  -sigmoidal-contrast 7,52% \
  \( +clone -ordered-dither h6x6a \) \
  -compose blend -define compose:args=30 -composite \
  -colorspace sRGB -type TrueColor \
  +level-colors "$INK","$PRINT" \
  -strip -quality 88 \
  "$OUT"

echo "wrote $OUT"
