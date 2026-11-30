# Cinema source expansion — 2026-11-10

The user requested removal of long card descriptions and a lighter source check: prioritize English audio plus bilingual subtitles, prefer 1080p, probe transfers briefly, then delete test fragments. The earlier requirement to download each episode completely was not retained for this expansion.

## Delivered scope

| Series, first season | Episodes | Preferred download |
| --- | ---: | --- |
| Wednesday | 8 | Ghost 1080p NF WEB-DL |
| Stranger Things | 8 | Existing GalaxyTV 720p BluRay |
| Shameless US | 12 | RARBG 1080p BluRay |
| Breaking Bad | 7 | RARBG 1080p BluRay |
| Young Sheldon | 22 | RARBG 1080p BluRay |

All 57 episodes have an exact torrent/video-index subtitle companion and are selectable. Existing downloaded pilots remain untouched. Wednesday's previous 720p hash remains an explicit playback alias when selecting its new 1080p source, so changing the preferred source does not hide the local pilot. No new full video or extra season was downloaded or claimed fully decoded in this round.

Cards now show only poster, title, concise resolution/bilingual/episode metadata, watch/download actions and collapsed provenance. Long descriptions and repetitive instructions were removed.

## Transfer evidence

These are bounded local observations, not sustained throughput guarantees. Mean rates include connection warm-up; verified byte totals are used separately from short-lived reported speed.

| Selected episode | Window | Verified bytes | Peak reported rate |
| --- | ---: | ---: | ---: |
| Wednesday 1080p Ghost E02 | 39.3 s | 33,554,432 | 4,034,503 B/s |
| Stranger Things 720p GalaxyTV E02 | 39.3 s | 29,360,128 | 1,586,037 B/s |
| Shameless 1080p RARBG E02 | 75.6 s | 23,482,867 | 487,415 B/s |
| Breaking Bad 1080p RARBG E02 | 60.5 s | 25,165,824 | 1,142,002 B/s |
| Young Sheldon 1080p RARBG E02 | 51.5 s | 27,357,293 | 2,089,564 B/s |

The Ghost E01 header probe also read HEVC 1920×1032, explicit English E-AC-3, full English SubRip and Simplified Chinese SubRip. Young Sheldon E02 read 1920×1080 HEVC with English AAC. Other preferred sources retain the previous fully checked pilot evidence.

Stranger Things 1080p RARBG and SHORTBREHD candidates failed to receive a complete verified video piece in their bounded windows, including a 142-second RARBG retry. Their text subtitles were found and compared, but they were not promoted over the working 720p source. Modern Family RARBG and Friends TENEIGHTY did not demonstrate useful video transfer in their samples and were not added as usable catalogue entries. Wednesday H264-MIXED also failed its window. No login or challenge gate was bypassed.

All 15 short-probe directories report `cleaned: true`; their temporary download subdirectories were removed after stopping their engines. Source subtitles, metadata, compact result JSON and the user's existing videos/packages are retained. Aggregate local evidence is ignored `output/cinema-native/short-probe-summary.json`.

## Subtitle checks

The 65 bundled subtitle files cover the 57 current preferred episodes plus eight retained Wednesday 720p episodes. Each matches a real video index in its hash-validated metadata, stays within 2 MiB, and passes at least 95% paired spoken-dialogue coverage. Background lyrics enclosed in musical-note marks and standalone SDH descriptions are kept in the cues but excluded from spoken-dialogue coverage; mixed speech remains counted. No threshold was lowered and no song translations were invented.

All 41 episodes from the three existing RARBG packs were compared with the English sidecars from their exact torrents. Eight Stranger Things BluRay episodes were compared with its RARBG English references. All 49 comparisons had at least 40 unique exact phrase matches and median offsets within 0.5 seconds. Wednesday's pilot comparison against its previously accepted native English text had 620 exact phrase matches and a -0.043-second median offset. Netflix English/Chinese files exist separately for all eight Wednesday episodes and were merged by overlap. These structural/timing checks do not constitute complete manual playback or translation review.

Subtitle provenance: [Wednesday Netflix pack](https://2.assrt.net/xml/sub/661/661859.xml), [Stranger Things BluRay](https://2.assrt.net/xml/sub/672/672856.xml), [Shameless RARBG](https://2.assrt.net/xml/sub/693/693419.xml), [Breaking Bad BluRay](https://2.assrt.net/xml/sub/228/228924.xml), [Young Sheldon BluRay](https://2.assrt.net/xml/sub/671/671250.xml). Preferred Ghost listing: https://bt4gprx.com/magnet/1EEjjIeSzeiGD67jEq5IdZz0M30L06ANC .

## Validation

18 native cinema tests, five frontend source/readiness tests, TypeScript checking and the production build passed. An isolated cinema server with a non-networking test engine exercised the normal episode picker for all five series: counts 8/8/12/7/22, every offered episode enabled, and selecting episode 2 passed its actual torrent video index to the backend. The main user download list was not changed by this test. Live UI checks confirmed concise cards, both action buttons and continued playback of the old Wednesday pilot. The pre-existing large training-bundle warning remains.
