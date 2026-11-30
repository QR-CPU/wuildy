# Source replenishment — 2026-11-10

## Result

The original four series are retained and their **first episodes** are now downloadable with automatic bilingual companions. No other episode is marked accepted. Existing Wednesday acceptance is unchanged.

| Series / source | Selected index | Full source bytes | Duration | Paired dialogue |
| --- | --- | --- | --- | --- |
| Stranger Things / GalaxyTV 720p BluRay | 1 | 312,217,042 | 2,852.907 s | 682 / 682 |
| Shameless US / RARBG 1080p BluRay | 2 | 961,735,430 | 3,449.450 s | 913 / 913 |
| Breaking Bad / RARBG 1080p BluRay | 1 | 972,053,603 | 3,486.527 s | 680 / 680 |
| Young Sheldon / RARBG 1080p BluRay | 46 | 357,237,079 | 1,281.770 s | 439 / 440 |

Each episode completed native BT download and integrity checking. Whole video/audio FFmpeg decoding passed with `-v error -xerror`, exit 0. Production `prepareMedia` with its subtitle companion returned bilingual readiness. English audio is selected from its explicit English tag. Each generated `.mocifilm` was imported with the normal single-file picker in an isolated Edge profile, then video and bilingual captions were visually inspected at beginning/middle/end. This does not constitute full manual audition or line-by-line translation review.

## Timing evidence

Exact English phrase comparisons across the episodes, against source-native subtitles or the same torrent's English sidecar, found 391 matches for Stranger Things (median offset -0.038 s), 137 for Shameless (-0.039 s; no differences over 0.5 s), 167 for Breaking Bad (-0.049 s), and 237 for Young Sheldon (-0.043 s). Repeated phrases and different subtitle segmentation produce local outliers; these were not used as a global offset. Browser spot checks were also made. Threshold remains 95% paired dialogue; standalone SDH brackets are not counted as speech.

## Implementation and validation

- Companion lookup uses exact infohash + selected video index; never a title match or arbitrary remote URL. Payload is bounded to 2 MiB and parsed by the existing subtitle parser.
- Complete native bilingual captions take precedence. Incomplete companions fail rather than marking a source ready.
- 16 native tests, 2 catalogue tests, TypeScript checking and production build passed. The existing large training chunk warning remains.
- Production library now enables one verified episode per original series. No learner data or real download jobs were inserted or removed.
- Original/processed videos, archives and local packages are ignored output files, not committed release assets. Research engines were stopped after bounded work. The slow Silence version of Stranger Things was stopped with its partial file preserved.

## Local evidence

- Stranger Things: `output/cinema-native/full-1794284102421/fc43a8dbe2c723ffd857d13f4cd513a93f251c2e/`
- Shameless: `output/cinema-native/verified-1794052941838/shameless-us-s01/`
- Breaking Bad: `output/cinema-native/alternatives-1794282749720/a43107ec1e5c2f5d6429c68cc030031cddbcb0ad/`
- Young Sheldon: `output/cinema-native/alternatives-1794055654056/4f3906d4a010b9000f1e719cf1a1d57d913c8180/`

Each directory has `companion-acceptance.json` and `full-decode.json`. Browser screenshots are in `D:/cet6-practice/output/playwright/{stranger,shameless,breaking,young}-companion-{first,middle,end}.png`. The four single-file bilingual packages are `output/cinema-native/{Stranger.Things,Shameless.US,Breaking.Bad,Young.Sheldon}.S01E01.en-zh.mocifilm`.

## Other probes

The original ITA-ENG Stranger Things source still had no transfer in a 93-second recheck. YYeTs Young Sheldon and 52movieba Shameless alternatives also had no transfer in that window. Breaking Bad CRFW 2160p transferred a bounded 16 MiB but its 6.27 GB first episode was not chosen or accepted. One ION265 metadata response was truncated and rejected. Gated/login-only sites were not bypassed. Short probe failure is not a claim that a source is globally dead. See companion provenance in `app/cinema-sources/COMPANIONS.md`.

## Subsequent local library restore

The completed pilots initially remained isolated QA downloads and were not visible in the user's cinema library. At the user's request, all five actual prepared pilots (including Wednesday) were copied into owned `data/cinema-bt` storage, with original research files and packages preserved. Existing user tasks were retained and the previous index was backed up. No network re-download or learner-record mutation was used.

`scripts/import-cinema-downloads.js` is an offline administrative tool: stop the desktop service before running it. It checks exact torrent identity, selected raw size, prepared video/audio metadata and bilingual captions before registering a ready episode. It copies into separate owned storage; deleting the imported library entry cannot delete the original source. No HTTP route exposes arbitrary filesystem import paths. Repeat import is idempotent.

Library cards match the exact torrent hash and approved episode, then display a direct watch button for a ready local copy. Non-ready, different-source and unapproved-episode tasks do not qualify. All five play endpoints, byte ranges and captions passed checks. A normal card click for Breaking Bad played the local file and displayed English and Chinese dialogue. Validation: 14 native cinema tests, 3 frontend source/readiness tests, TypeScript check and production build passed.
