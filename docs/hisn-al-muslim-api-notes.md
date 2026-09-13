# Hisn Al-Muslim API Notes

## Source reviewed

The Arabic endpoint `https://www.hisnmuslim.com/api/ar/27.json` was opened and inspected on 2026-08-21. It returns a JSON object whose key is the chapter title, for example `أذكار الصباح والمساء`, and whose value is an array of dhikr records.

Each record observed contains:

- `ID`: numeric record identifier.
- `ARABIC_TEXT`: Arabic dhikr text.
- `LANGUAGE_ARABIC_TRANSLATED_TEXT`: empty string in the reviewed Arabic endpoint.
- `TRANSLATED_TEXT`: empty string in the reviewed Arabic endpoint.
- `REPEAT`: numeric repetition count.
- `AUDIO`: audio URL, observed as `http://www.hisnmuslim.com/audio/ar/{ID}.mp3`.

The endpoint is suitable for chapter-based display and repetition counters. The data source should be treated as external and fallible: the integration needs loading, empty, malformed-response, and network-error states. Audio URLs are HTTP in the reviewed payload, so the UI should not assume browser playback will succeed under HTTPS; audio should be optional and failure-tolerant.

## Related source

The public GitHub repository `https://github.com/rn0x/hisn_almuslim_json` was also reviewed. It is archived/read-only and documents a static Arabic JSON dataset with `text` and `footnote` fields. It is useful as a fallback/reference dataset, but the live hisnmuslim.com endpoint is the preferred runtime source for the requested API integration.

## Implementation implications

Use a server-side proxy or server procedure rather than calling the external host directly from every browser render. Normalize the dynamic chapter-key object into a typed array of chapters and items. Preserve Arabic RTL text, show the repeat count, provide a completion control, and avoid claiming completion until the user explicitly marks the item. Cache the normalized response for the request lifecycle where possible, and keep a graceful fallback if the upstream endpoint is unavailable.
