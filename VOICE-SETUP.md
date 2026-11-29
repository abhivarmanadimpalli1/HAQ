# HaqVoice — Local live-provider application

Start the app by double-clicking `Start-HaqVoice.cmd`, or run `npm start` from the HAQ folder. The launcher opens the chosen localhost address and automatically avoids occupied ports. It reads the saved `.env` settings; keep the terminal open.

## Implemented pipeline

Sarvam speech-to-text → editable transcript → Gemini topic planning → Firecrawl search and full official-page retrieval → Gemini answer and summary → Sarvam speech in the chosen language.

Typed input skips transcription. Every submitted message triggers official-source research. Search queries are assembled by the backend from a fixed topic list, excluding guest names and identifiers. Source links and retrieved dates are saved separately from generated answers. Unsupported source quotes are rejected.

Documents are privately uploaded, then sent to Gemini only after explicit analysis consent. Extracted text includes page numbers and uncertainty. Original government PDFs, if retrieved, are linked separately from HaqVoice-generated summaries. Summary PDF uses browser Print / Save as PDF.

## Guest experience

State and language are required; name is optional. The first service is Andhra Pradesh pension assistance. The browser controls a real microphone lifecycle and amplitude-driven orb. Recordings are limited to 25 seconds per turn. Voice input and automatic sending can be used together; typed input remains available. Stop controls cancel recording, pending generation and audio playback.

## Configuration

Credentials are saved in the ignored local `.env` file. Do not put them in frontend code. The current server uses `APP_MODE=local` and reads the actual APIs with Node's built-in fetch; npm package installation is not required to run it.

Optional settings: `GEMINI_MODEL`, `SARVAM_TTS_MODEL` and `SARVAM_TTS_SPEAKER`. With no Gemini model setting, the server discovers a compatible text-generation model from the account.

## Checks

- `npm test`: eleven passing automated tests with temporary SQLite and controlled provider responses.
- `npm run build`: syntax and asset validation.
- `npm run check:providers`: live synthetic Sarvam transcription, Gemini model-list access and Firecrawl account access, without printing keys.

The optional `npm run test:stt` uses the official Sarvam SDK and requires `npm install sarvamai`. It is not used by the application runtime.

Actual live-provider acceptance and browser/mobile recording are not verified in this session. Network access and provider account availability remain prerequisites for cloud responses even though the website itself runs on localhost. No custom domain or manual DNS setup is required.

## Remaining release work

Native-language and accessible-device validation; malware scanning; embedded-font multilingual PDF; verified cross-device accounts and worker grants; production database/object-store migration; retention and backup deletion controls; installation and validation of the requested animation-library integrations. No public production readiness is claimed.
