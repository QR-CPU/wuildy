# Verified episode subtitle companions

Added 2026-11-10. `{torrent-infohash}.{video-index}.srt` is a curated, UTF-8 companion for that exact video. It is not a general subtitle match by title. The manager loads at most 2 MiB; preparation keeps complete native bilingual captions in preference to the companion. Only episode 1 is enabled for each series below.

| Series | Torrent hash / index | Subtitle provenance |
| --- | --- | --- |
| Stranger Things S01E01, GalaxyTV 720p BluRay | `fc43a8dbe2c723ffd857d13f4cd513a93f251c2e` / 1 | https://2.assrt.net/xml/sub/672/672856.xml — YYeTs BluRay bilingual release |
| Shameless US S01E01, RARBG 1080p BluRay | `bc0e4f6e3a12d2e1eebc67fed2385b2acf48e95f` / 2 | https://2.assrt.net/xml/sub/693/693419.xml — specifically matched to the RARBG release |
| Breaking Bad S01E01, RARBG 1080p BluRay | `a43107ec1e5c2f5d6429c68cc030031cddbcb0ad` / 1 | https://2.assrt.net/xml/sub/228/228924.xml — YYeTs/ntgeralt BluRay bilingual release |
| Young Sheldon S01E01, RARBG 1080p BluRay | `4f3906d4a010b9000f1e719cf1a1d57d913c8180` / 46 | https://2.assrt.net/xml/sub/671/671250.xml — SHORTBREHD BluRay bilingual release |

ASS originals were converted to SRT with FFmpeg, keeping text and timing while removing visual styling. Originals, downloaded archives, videos and research records remain local ignored outputs. Full episode download, decode and browser spot checks are recorded in `docs/CINEMA_SOURCE_REPLENISHMENT_2026-11-10.md`. Timing was cross-checked against English text from each video release; translations were not manually reviewed line by line. Rights remain with the original authors.
