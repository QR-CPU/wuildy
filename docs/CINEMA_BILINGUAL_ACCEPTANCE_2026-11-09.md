# Cinema acceptance — 2026-11-09

## Accepted scope

Wednesday S01 **episode 1 only**, torrent index 1, hash `8b7e180839c73fa9e1534cae6cc31079d0a0d059`.

- Selected file: 434,245,843 bytes; 3,568.363 seconds (59:28).
- Native transfer resumed from 84,021,459 bytes and completed in roughly 992 seconds. Speed fluctuated substantially; no speed guarantee is made.
- aria2 integrity recheck reported complete, aggregate verified length 436,207,616 bytes including a boundary piece in the next file.
- Full video/audio decoding with `ffmpeg -v error -xerror … -map 0:v:0 -map 0:a:0 -f null NUL`: exit 0.
- Actual tracks: H.264, English AAC (1), English SubRip (2), Simplified Chinese SubRip (6).
- Production preparation created playback MP4 and paired captions: 703 / 730 dialogue cues paired (96.3%). Some songs, interjections or lines lack translation; not every cue has Chinese.
- Browser playback and rendered bilingual captions inspected at 01:04, 30:04 and 53:23. No full manual listening or line-by-line translation review performed.

Only index 1 is enabled in the catalogue. Existing four series retained. Other episodes remain unapproved. Videos, personal records and partial research files are not committed. Main service restarted on 3456 with the corrected backend.

## Bugs exposed by a complete transfer

aria2 can clear per-file counters after completion while retaining verified aggregate length. The old manager falsely reported zero progress and failed completion. Fallback now requires complete status, explicitly selected file, matching expected length, sufficient aggregate bytes and actual disk size. Regression verifies insufficient aggregate bytes still fail.

Standalone bracketed English SDH sound descriptions no longer count as untranslated dialogue. Mixed speaker labels plus speech still count; original captions remain intact. The 95% threshold is unchanged.

Validation: 13 native tests, 2 catalogue tests, TypeScript checking and production build passed. Existing large training chunk warning remains.

## Rejected or unverified candidates

- Wednesday Ghost + Extras `b6e5c5e3753184926432bc2f0455db7755b608a5`: E01 2,245,726,579 bytes, 93-second probe peak 97,507 B/s, no complete verified piece.
- Stranger Things YYeTs `5c33846493c04bdfe65e77960be47a997cba8613`: E01 475,335,041 bytes, 93 seconds without video transfer. Bilingual title is not acceptance.
- Modern Family iVy: indexed Chinese/English ASS claims, direct access denied; no bypass, file/hash unverified.

Evidence: ignored `output/cinema-native/alternatives-1794128722920/8b7e180839c73fa9e1534cae6cc31079d0a0d059/{complete-status,finish-result,acceptance}.json`; screenshots `D:/cet6-practice/output/playwright/wednesday-bilingual-{first,middle,end}.png`. Probe engines stopped; original research files preserved.

Sources: https://www.torrentfunk.com/torrent/44820612/wednesday-s01-complete-720p-nf-webrip-galaxytvtgx.html ; poster https://www.tvmaze.com/shows/53647/wednesday ; alternate YYeTs listing https://yisouai.com/s/137.html .

Local delivery: ignored `output/cinema-native/Wednesday.S01E01.en-zh.mocifilm`, containing the 459,823,814-byte English playback MP4 and 908 original/merged cues. Round-trip validated with the production `readFilmPackage` reader and imported in an isolated Edge profile using the normal single-file picker. No re-download is needed for this local copy.
