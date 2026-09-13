# Quran API findings

The official Al Quran Cloud API documentation was reviewed at https://alquran.cloud/api and its canonical OpenAPI URL at https://api.alquran.cloud/v1/documentation/openapi/yaml on 2026-08-23.

The documentation identifies REST API coverage for Quran reading, all surahs, all juz, ayahs, audio/image CDN, and a live API reference. The API is suitable as the public Quran-content source for the reading experience. The implementation will keep provider calls behind the existing server tRPC layer, with explicit loading, error, and empty states. A separate local preference layer will store the user's selected wird mode and reciter so the UI remains usable if an external request is unavailable.

The official pages also expose a Quran reading experience and an audio player, but the browser-rendered documentation did not expose the complete operation schema in its static text. Endpoint details will therefore be verified with direct API responses during implementation rather than inferred from page snippets.
