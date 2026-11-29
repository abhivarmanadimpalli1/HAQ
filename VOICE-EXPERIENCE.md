# HaqVoice — Guest voice experience

## Requested experience

Visitors start without registration. A short onboarding dialog collects preferred language and state, with name optional and city requested only when needed. City options follow the selected state. Do not infer a pension scheme from location alone.

The primary screen presents a microphone, a text-entry alternative and a voice orb reflecting actual recording or playback. The side panel progressively builds the Voice-to-Action Canvas from confirmed details. The mobile layout stacks these panels and keeps voice controls reachable.

## Processing flow

```mermaid
flowchart TD
  A["Guest onboarding and consent"] --> B["Microphone or typed message"]
  B --> C["Sarvam transcription"]
  C --> D["Auto-send after a pause"]
  D --> E["Gemini clarifies or proposes a search"]
  E -->|Research needed| F["Server validates official-source search"]
  E -->|Direct answer| I["Sarvam spoken response"]
  F --> G["Firecrawl retrieves pages"]
  G --> H["Gemini produces a cited native-language answer"]
  H --> I["Sarvam spoken response"]
  H --> J["Canvas, summary and source tabs"]
```

Typed messages skip transcription. Gemini decides whether new official research is needed. Greetings, clarifications and conversation summaries use a direct answer from the same Gemini call. Rules, eligibility, document requirements, procedures and explicit search requests use Firecrawl. Use a generic service/location query when facts are incomplete, and still ask the next useful clarification. Exclude names and identifiers from research queries. Preserve the chosen language across the conversation, canvas and summaries.

## Views

| View | Behavior |
|---|---|
| Voice | Real listening/thinking/speaking state, stop, repeat, typed input |
| Transcript | Editable final messages and conversation history; no invented word timings |
| Canvas | Issue, citizen-confirmed facts, missing information, source-backed next steps |
| Sources | Direct original links, issuer, retrieval date and PDF link when one actually exists |
| Summary | Longer readable answer in the selected language, with claim-level sources |
| Documents | Camera/file upload, scanning, extraction with page references, confirmation |
| Grievance | Reviewable document, explicit approval and export; no automatic official submission |

Do not call a web page a PDF. A generated summary PDF must be labeled as HaqVoice's summary, separately from the original government document.

## Integration boundaries

Sarvam handles speech recognition and synthesis. Gemini handles clarifying dialogue, constrained search planning and grounded summarization. Firecrawl reads public official pages. Document extraction may use Sarvam Document AI after account capability and processing consent are verified.

All credentials remain server-side. Guest access uses expiring opaque sessions with quotas. Browser microphone access requires an intentional action and recording consent. External processing is disclosed before sending audio or documents. Official pages and uploaded documents are untrusted evidence, never authorization for actions.

## Confirmed decisions and remaining inputs

- First live test: JavaScript speech-to-text, confirmed by the user.
- Onboarding: state and language required, name optional, city requested only when needed.
- First release: Andhra Pradesh pension problems, confirmed by the user.
- Search: conditional on need, per the latest user request; direct replies skip Firecrawl and a second Gemini call.
- Sending: automatic after about 800 ms of quiet; Voice mode stays active between turns; there is no manual voice-send control.
- Research latency: search timeout 12 seconds, at most two page reads in parallel with 15-second request timeouts.
- Credentials: read from local server environment; never exposed to the browser.
- Speech model, speaker and language support validated against the actual account.

## Delivery order

1. Verify a single Sarvam SDK call with synthetic audio or text, based on the selected test.
2. Add guest onboarding and a genuine microphone lifecycle with cancellation.
3. Connect Gemini conversation with schema validation and editable transcript.
4. Add official-source retrieval, citations and separate source/summary tabs.
5. Connect document processing and evidence-linked review.
6. Validate mobile operation, native-language quality, export and privacy boundaries.

This document records the requested design. It does not claim that live providers are connected or tested.
