# HaqVoice

Your voice. Your rights. Local voice and document assistance for Indian public services and schemes.

## Open the application

Double-click **Start-HaqVoice.cmd** in this folder. It loads the saved server settings, starts HaqVoice and opens the browser. Keep the terminal open while using the app.

The launcher starts at port 4317 and chooses another local port if it is occupied. Use the exact URL printed in the terminal. Do not assume a fixed port from an earlier session.

Alternatively:

```powershell
Set-Location C:\Users\samsung\Downloads\HAQ
npm start
```

Requires Node.js 24+. The running application uses built-in Node APIs and does not require npm package downloads. The optional Sarvam SDK test is separate from the runtime.

## What the application does

- Guest onboarding: state and language required, name optional; no registration.
- Voice or text conversation with an audio-reactive orb, stop/cancel controls and editable transcription.
- Sarvam speech-to-text, Gemini dialogue, Firecrawl official-source research, and Sarvam native-language playback.
- Gemini decides whether official-source research is needed. Greetings and clarifications skip search; scheme rules and procedures use state-specific, sanitized service queries. Search snippets are never used as retrieved page evidence.
- Saved conversations with separate Conversation, Summary, Sources and Documents tabs.
- A compact conversation workspace with voice controls alongside the chat on desktop, case details, evidence labels and next steps. AI-proposed details remain unconfirmed until reviewed.
- Private document upload and consented Gemini extraction, with visible page text and uncertainty.
- Original government page/PDF links, downloadable summary text, and browser Print / Save as PDF.
- Reviewed grievance text preparation through the case-details flow; export never submits a grievance.

## Use it

1. Choose the state and speaking language in the opening dialog.
2. Start a conversation and consent to local case storage.
3. Choose AI processing consent, then type or record a short message. Recording needs separate microphone and Sarvam processing permission.
4. Review the reply, the next question and its source links. Native-language playback can be switched off.
5. Open Documents to upload a notice; choose Analyze and consent to sending that file to Gemini.
6. Confirm proposed facts in the canvas or review the case fields before preparing a letter.
7. Return through My cases. Use the in-app delete action to remove a conversation and its uploaded files.

## Provider configuration

Saved credentials are read only by the server from the ignored local `.env` file. They are never delivered to the browser. Set `GEMINI_MODEL` to an identifier supported by your account; a blank value uses the application default.

```dotenv
APP_MODE=local
PORT=4317
SARVAM_API_KEY=
SARVAM_STT_MODEL=saaras:v4
SARVAM_TTS_MODEL=bulbul:v3
SARVAM_TTS_SPEAKER=shubh
GEMINI_API_KEY=
GEMINI_MODEL=
FIRECRAWL_API_KEY=
```

The website is hosted on localhost. Cloud AI requests still require the computer's internet connection, valid credentials, provider access and available credits. No custom domain or public deployment is needed for local use. The app reports actual provider errors and never replaces failed calls with synthetic answers.

## Verification

```powershell
npm test
npm run build
npm run check:providers
```

The automated suite covers voice activity detection, pause-to-send, cancellation, actual research progress and rejection of snippet-only evidence, alongside the application workflow. They cover the HTTP workflow against temporary SQLite databases, provider request/response handling with controlled fixtures, consent, ownership isolation, exact-version approval, source restrictions, quote validation, extraction and retry without duplicate messages. Build checks syntax and required assets.

Live provider responses and browser/device behavior have not been successfully verified from this execution session. Browser automation was unavailable during the final visual check. Passing mocked provider tests is not evidence that a credential has been accepted by a live provider.

## Architecture

```mermaid
flowchart TD
  A["Guest browser"] --> B["Local Node API"]
  B --> C["SQLite cases and sessions"]
  B --> D["Sarvam transcription and speech"]
  B --> E["Gemini dialogue and document extraction"]
  E --> F["Validated research topic"]
  F --> G["Firecrawl official-source retrieval"]
  G --> E
```

Main files: `lib/providers.mjs` contains live adapters; `lib/live-routes.mjs` handles saved conversations, speech and document analysis; `public/live-app.js` contains the conversation views; `scripts/start-local.mjs` starts the local server and handles occupied ports.

## Privacy and limits

This is a local application, not a publicly deployed production service. Sessions expire after seven days; expiry does not delete stored records. Local case data and private uploads are unencrypted. Raw microphone audio is not stored by HaqVoice. Providers have their own processing and retention policies.

Original uploads remain private and are not served as active browser content. Malware scanning is not configured. AI extraction is not an authenticity check. Official-page ownership does not establish that a rule applies to the citizen's scheme. The app cannot inspect private pension records or submit complaints.

Some navigation labels remain English. Native-speaker, real-device and screen-reader review are pending. PDF output currently uses the browser print dialog; embedded-font and multilingual PDF validation remains pending.

`npm run demo:reset` archives local data rather than deleting it; stop the server before running it. Archives retain data and need separate removal. The application rejects production mode and non-loopback hosting until the original production requirements are implemented.

The requested GSAP, React Bits and Toolcraft examples remain in `examples/`; they are not installed runtime dependencies. The current animations use native CSS and the audio amplitude.

## GitHub handoff

See [GITHUB-HANDOFF.md](GITHUB-HANDOFF.md) for upload instructions and recipient setup. `.env`, case data, uploads, logs and release bundles are ignored by Git. The `.github/workflows/checks.yml` workflow verifies the application on Node.js 24 without live credentials. A source repository shares the code; it does not create a publicly hosted app.

## Workspace refresh

After updating an already running instance, stop its terminal with Ctrl+C, run `npm start`, and open the exact URL it prints. Refresh the browser to load the new workspace assets.
