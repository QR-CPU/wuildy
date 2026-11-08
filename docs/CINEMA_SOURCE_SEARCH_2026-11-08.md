# Bilingual source search — 2026-11-08

## Result

Found two Wednesday season-one candidates whose actual first-episode headers contain English main audio, English SubRip, and Simplified Chinese SubRip. Neither completed a sustained download, so neither was added to the consumer catalogue. No new index is approved for bilingual playback. Existing library entries and user download records were left unchanged.

## Tested candidates

| Version / info hash | Actual first-episode track check | Transfer evidence | Decision |
| --- | --- | --- | --- |
| Wednesday 720p GalaxyTV / `8b7e180839c73fa9e1534cae6cc31079d0a0d059` | H.264, English AAC index 1, English SubRip index 2, Chinese Simplified SubRip index 6 | 93-second initial probe verified 2 MiB. Header and 300-second extended probes brought verified bytes to 19,009,747 of 434,245,843 (4.38%); extended sample peaked at 687,773 B/s then stalled at zero connections. | Keep as research candidate; incomplete file, no whole-episode sync or cue coverage acceptance. |
| Wednesday 1080p NF WEB-DL Ghost / `00fc27846ee9d1e685f7cfadbcb491f1c32a87ec` | HEVC, English E-AC-3 index 1, English SubRip index 2, Chinese Simplified SubRip index 52 | Initial sample peak 1,314,900 B/s, 44 connections, zero verified bytes. Header retrieved. Further 300-second probe stalled; no complete verified piece. Episode size 2,133,700,056 bytes. | Keep as research candidate; language tracks are confirmed, full content and download availability are not. |
| Wednesday 1080p H264 MIXED / `5d71dfddee3b9fcc8a023c9918ef159b610d6e36` | Public description lists English and Chinese, not independently checked in actual video | 93 seconds, peak 301,976 B/s, 25 connections, zero verified bytes; episode size 2,794,579,388 bytes. | Not accepted. |

English audio and subtitle presence in a sparse header is not proof of complete usable subtitles or synchronization. Short speed peaks are not sustained throughput. No estimate of completion time or promise of speed is made.

## Provenance

- https://www.torrentfunk.com/torrent/44820612/wednesday-s01-complete-720p-nf-webrip-galaxytvtgx.html
- https://www.torrentfunk.com/torrent/44857134/wednesday-2022-season-1-s01-1080p-nf-web-dl-x265-hevc-10bit-e-atmos-5-1-ghost.html
- https://www.torrentfunk.com/torrent/44820394/wednesday-s01-complete-1080p-nf-web-h264-mixedtgx.html

Metadata from published info-hash cache endpoints was validated with the application parser. The initial cached 720p metadata was truncated and rejected; the file was replaced with metadata from the page-linked `https://ft.t0r.store/tor/44820612.torrent` and validated before use. No access gates were bypassed.

Other research: Young Sheldon Vyndros page's detailed track listing showed English PGS only, so it was excluded without downloading video. Breaking Bad bilingual entries found on https://www.meijumi.net/4555.html were ED2K links, unsupported by the native BT route; their file contents were not validated. Other Chinese-labelled source pages required access gates or were inaccessible. No inference of readiness was drawn from their titles.

## Local evidence

Ignored research directories under `output/cinema-native/`:

- `alternatives-1794128674976/00fc27846ee9d1e685f7cfadbcb491f1c32a87ec/`: `result.json`, `tracks.json`, `extended-result.json`.
- `alternatives-1794128722920/8b7e180839c73fa9e1534cae6cc31079d0a0d059/`: same evidence files.
- `alternatives-1794135057217/5d71dfddee3b9fcc8a023c9918ef159b610d6e36/result.json`.

All probe engines stopped after bounded tests. The real cinema download list remained empty. Research partial files are preserved for later resumption; originals and study data were not changed. No product code or catalogue changes were needed in this search run.
