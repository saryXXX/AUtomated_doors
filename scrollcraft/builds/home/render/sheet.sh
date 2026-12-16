# sheet.sh <out.png> <cols> files... : contact sheet
o=$1; c=$2; shift 2; n=$#; d=$(mktemp -d); i=0; for f in "$@"; do ffmpeg -v error -y -i "$f" -vf "scale=800:600:force_original_aspect_ratio=decrease,pad=800:600:-1:-1" "$d/$(printf %02d $i).png"; i=$((i+1)); done
ffmpeg -v error -y -i "$(cygpath -m $d)/%02d.png" -vf "tile=${c}x$(( (n+c-1)/c ))" -frames:v 1 "$o"
