# Verified episode subtitle companions

Updated 2026-11-10. `{torrent-infohash}.{video-index}.srt` is a curated, UTF-8 companion for that exact video. It is not a general subtitle match by title. The manager loads at most 2 MiB; preparation keeps complete native bilingual captions in preference to the companion. The current catalogue enables all 57 first-season episodes below. The user requested bounded transfer probes instead of complete video downloads for this expansion; only the previously accepted pilots received full download/decode checks.

| Series | Torrent hash / index | Subtitle provenance |
| --- | --- | --- |
| Wednesday S01E01–08, Ghost 1080p NF WEB-DL | `00fc27846ee9d1e685f7cfadbcb491f1c32a87ec` / 1–8 | https://2.assrt.net/xml/sub/661/661859.xml — Netflix English CC + Simplified Chinese, merged by timing |
| Wednesday S01E01–08, retained GalaxyTV 720p version | `8b7e180839c73fa9e1534cae6cc31079d0a0d059` / 1–8 | Same Netflix text; existing downloaded pilot remains playable |
| Stranger Things S01E01–08, GalaxyTV 720p BluRay | `fc43a8dbe2c723ffd857d13f4cd513a93f251c2e` / 1–8 | https://2.assrt.net/xml/sub/672/672856.xml — YYeTs BluRay bilingual release |
| Shameless US S01E01–12, RARBG 1080p BluRay | `bc0e4f6e3a12d2e1eebc67fed2385b2acf48e95f` / 2–13 | https://2.assrt.net/xml/sub/693/693419.xml — specifically matched to the RARBG release |
| Breaking Bad S01E01–07, RARBG 1080p BluRay | `a43107ec1e5c2f5d6429c68cc030031cddbcb0ad` / 1–7 | https://2.assrt.net/xml/sub/228/228924.xml — YYeTs/ntgeralt BluRay bilingual release |
| Young Sheldon S01E01–22, RARBG 1080p BluRay | `4f3906d4a010b9000f1e719cf1a1d57d913c8180` / 46–67 | https://2.assrt.net/xml/sub/671/671250.xml — SHORTBREHD BluRay bilingual release |

ASS originals were converted to SRT with FFmpeg, keeping text and timing while removing visual styling. All companion files pass the 95% paired spoken-dialogue threshold. Standalone sound descriptions and musical-note-delimited background lyrics remain visible but are not counted as spoken dialogue. English comparisons against torrent sidecars covered all 41 RARBG episodes and the eight-episode Stranger Things BluRay reference; all median offsets were within 0.5 seconds. The Wednesday pilot comparison against its previously accepted native English track produced 620 exact phrase matches, median -0.043 seconds. This is not a line-by-line manual translation review. See `docs/CINEMA_SHORT_PROBES_2026-11-10.md` for current evidence and limits. Rights remain with the original authors.
