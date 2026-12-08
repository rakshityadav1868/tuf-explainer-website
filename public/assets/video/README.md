Drop the intro film's recorded voiceover here as `vo.mp3`. It is one single
file covering the whole film, not one file per scene. Record it from the script
that `npm run narration` prints, which carries every line's absolute timing.

Nothing else needs changing: the player picks it up automatically and the
animation then follows `audio.currentTime`, so the drawing cannot drift away
from the recording. With no file here the video still plays correctly on its
own internal clock, with the captions carrying the narration.

To use a different filename or format, change `VOICEOVER_SRC` at the top of
src/video/scenes.js.
