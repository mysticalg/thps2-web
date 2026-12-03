# Free Skate stats and playlist, 0.2.96

Start and pause menus now open Free Skate stat controls. Each skater has a
separate browser-saved preset, shared across parks. Air, Hang time, Ollie,
Speed, Spin, Switch, Rail balance, Lip balance and Manual balance accept
integer base abilities1..10. Restore original stats resets that skater only.
Landing is explicitly displayed as Fixed: the current landing owner does not
yet consume that stat, so an ineffective slider is disabled. Spin follows the
implemented native Traditional owner;720 facing still follows stick direction.

Custom abilities feed the same native GetStat Special/switch/cap arithmetic
as the recovered profiles. Four contexts are rebuilt on edits and reused by
the120Hz game loop. Original roster data and stance metadata are unchanged.
Arcade ignores the presets and disables editing. The Special meter remains
required. Replay snapshots retain custom abilities; legacy snapshots restore
original abilities. Native stat/launch golden tests remain separate from UI
checks. UI tests exercise real game initialization/physics but stub DOM, audio
and WebGL; physical controller/browser acceptance is not established.

The playlist contains the six supplied recordings, in request order:

1. Down 2 Tha Last Roach
2. Eazy-Duz-It
3. Eazy-E - Real Muthaphuckkin G's
4. Beastie Boys - So What Cha Want
5. The Power of Equality
6. Judas Priest - Painkiller

The WAV and five MP4 sources were converted with ffmpeg libmp3lame VBR
quality2, first audio stream, no video, stripped source metadata and explicit
titles. Originals are unchanged. The supplied Power of Equality recording
was found as an MP4 and converted too. The six MP3s total41,957,430 bytes.
`music-import-296.json` records source/output hashes, durations and format;
`verify_music.py` produces `music-validation-296.json` after probing and fully
decoding every file. Each is one stereo MP3 stream with duration within0.2s
of its source. This is file validation, not an audible/device playback check.

One HTML audio element streams the selected track with preload=none. No
song is fetched/decoded by the game sound-effect AudioContext. Playback starts
on Skate or Play, advances through the playlist and wraps. Track selection,
previous/next, play/pause and volume are available before or during a run;
music continues in pause menus and is independent of the Sound effects toggle.
Selected track, volume and manual pause persist in the browser. Autoplay
rejection gives an explicit Play action, and stream-error retry reloads the
source. Music adds no render pass, texture or per-frame update loop.

To add another recording, place its MP3 in `dist/assets/music/` and append
an entry to `playlist.json` with a unique id, title, relative path and duration
in seconds; extend the import provenance and expected track list in the asset
test, then run the verifier. Keep the first entry as the requested first
track. Browser playback, audibility, real GPU FPS and full native gameplay
parity remain unverified.

The unfinished collision-face audit was preserved in a named Git stash before
this feature work. Its hidden-proxy experiment has an unresolved Marseille
ramp spawn and is not included in this release. That research and broader
physics/HD/SFX/environment/career work remain active.

Release 0.2.97 appends Xpansions - Move Your Body as track seven. The supplied
MP4 was converted with the same recipe; its 182.578503-second audio duration
is preserved. Import metadata and seven complete decode results are recorded
in music-import-297.json and music-validation-297.json.

Release 0.2.98 enables shuffle by default. A new page/game launch chooses a
random opening song and excludes the preceding launch's opening song stored
in browser settings (falling back to the old saved track on upgrade). Each
automatic cycle visits all seven tracks once; the next shuffled cycle avoids
repeating the song that just ended. Explicit track choices remain available;
Previous follows the current shuffle order. Volume and manual pause persist.
No song is loaded until requested, and restarting a run does not interrupt it.

Release 0.2.103 adds The Prodigy - Full Throttle (Remastered) as track eight.
The supplied Downloads MP4 was converted to a stereo MP3 with the same VBR
quality2 recipe; its 302.52-second duration is preserved. The source remains
unchanged. music-import-303.json records provenance; music-validation-2103.json
records probes and full decodes of all eight tracks. Playlist and actual-game
control tests pass with the new selection. Shuffle includes the new track
automatically. Audible browser/device playback remains unverified.

Release0.2.105 adds fIREHOSE - Brave Captain as track nine from the supplied
Downloads MP4. The stereo MP3 preserves its195.953197-second duration.
music-import-305.json records provenance; music-validation-2105.json records
full decoding of all nine files. Playlist and actual-game selection controls
pass automated tests, including explicit Brave Captain playback requests.
