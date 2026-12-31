#!/bin/bash
# mux.sh DIR FPS OUT [extra vf]  : original AAC stream is copied bit for bit, never re-encoded
cd "$(dirname "$0")/.."; ffmpeg -v error -y -framerate $2 -pattern_type glob -i "render/$1/*.png" -i audio/src.m4a -map 0:v -map 1:a -c:a copy -c:v libx264 -preset ${P:-medium} -crf ${CRF:-17} -pix_fmt yuv420p -vf "${4:-null},format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart "$3" && ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration,bit_rate -of compact "$3"
