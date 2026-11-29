# Conversation workspace update

- Desktop layout places the microphone and typed composer beside the conversation; case details remain alongside it. Mobile uses stacked panels, compact voice controls and a scrollable conversation.
- Clearer message hierarchy, quick prompts, case metrics, source quote labels, readable input and keyboard navigation for view tabs.
- Native-script labels for the eleven supported voice languages.
- Thinking and researching states come from the active server turn. Transcribing and speaking reflect voice processing and playback.
- Official evidence requires successfully retrieved page text. Search snippets no longer stand in for inaccessible pages.
- Existing hands-free capture, approximately 800 ms silence detection, background-noise gating, interruption, stop controls, typed messages and guest case storage remain in place.
- GitHub handoff instructions, source-only packaging exclusions and automated CI checks.

Validation: syntax checks and 23 automated tests passed. Tests use controlled provider responses. Live provider checks in this execution environment failed DNS resolution (`ENOTFOUND`) for Gemini, Sarvam and Firecrawl, so live account access and end-to-end voice quality remain unverified. Chrome preview automation could not start; visual browser verification remains pending.

Restart the existing server and refresh the browser to load the update. Use the actual URL printed by `npm start`; the launcher can select a different port if one is occupied.
