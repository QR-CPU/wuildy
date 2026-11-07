# Cinema bilingual acceptance correction

The user requires English audio and synchronized Chinese/English sentence subtitles, ready after download. Speed alone is not acceptance. Existing series and user downloads must remain.

## Implementation

- Keep all four series. Catalogue marks known subtitle omissions as `missing`, unchecked content as `unverified`.
- Only an explicit per-torrent `verifiedVideoIndexes` list, with `bilingualCheck: verified` and a successful transfer check, opens new library downloads. A checked first episode cannot approve the rest of the season. Existing jobs and local imports remain usable.
- Preparation and manual subtitle import require at least 95% of English dialogue cues to contain Chinese text in the same cue. Chinese-only signs/credits do not count as translated English dialogue. This is a structural screen, not proof of semantic accuracy or video synchronization; those still need playback checks before catalogue acceptance.
- Reject forced-only subtitle streams and English commentary audio as primary dialogue tracks.

## Current evidence and outstanding work

No new source has passed all acceptance requirements in this run. No new source is claimed bilingual-ready.

- Current Stranger Things Silence source: prior header inspection found English PGS only, no Chinese text. Young Sheldon RARBG: English sidecars only, no confirmed Chinese. Both remain listed but new library downloads are unavailable.
- Shameless and Breaking Bad current files have not received bilingual playback acceptance. Both remain listed as pending.
- User-provided local Stranger Things S01E01 MULTI file rechecked using ffprobe: English AAC index 2; English SubRip index 8; Simplified Chinese SubRip index 38. Existing extracted subtitles produce 651 paired cues / 656 English cues (99.24%). This local check is not public-download acceptance.
- Retest of original `fb875cba4374f235a2d28ecbe00e4070f66d4b32`: 93 seconds, zero connections/bytes, isolated directory `output/cinema-native/alternatives-1794059016600`.
- Candidate `519e48267ee06c6f6ff0023ea1edacd2ea664484`, publicly described as English with Simplified/Traditional/English subtitles, failed its first-episode transfer probe: 92 seconds, peak 7 connections, zero data. Selected S01E01 is 6,994,828,492 bytes. Report: `output/cinema-native/alternatives-1794059312447`. Not installed in catalogue. An earlier probe incorrectly selected a tiny promotional MKV; it is invalid evidence and was superseded by the episode-specific probe.
- Source page: https://www.torlock.com/torrent/64889515/ (BlackTV 2160p HDR10 candidate). Other Chinese-labelled listings were inaccessible or required access gates; none were accepted solely on listing titles. No gates were bypassed.

## Acceptance for each future index

1. Verify torrent info hash and exact episode/file index (exclude promotional files).
2. Complete the episode transfer and media integrity check.
3. Verify English main audio, machine-readable English and Simplified Chinese dialogue, paired coverage, and absence of forced-only subtitles.
4. Play opening, middle, and ending samples to check matching dialogue/timing; verify real player sentence lookup and bilingual display.
5. Record evidence against this hash and index before adding that index to the catalogue approval list. Do not copy subtitles across WEB/BluRay versions based on title alone.

## Validation

Native suite: 11 passed. Catalogue suite: 2 passed. TypeScript and production build passed. Regression tests were observed failing before the fixes. Original media, study database, and existing download records were not modified by the probes.
