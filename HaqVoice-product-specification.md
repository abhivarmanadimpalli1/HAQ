# HaqVoice — Product and implementation specification

**Your voice. Your rights.**

Current implementation update: the local live-provider conversation flow is described in README.md and VOICE-SETUP.md. The capability table below records the earlier 0.1 baseline and is superseded by those files where they differ.

28 November 2026. This document combines the requested product specification, user flows, architecture, resource integration examples and deployment instructions. The runnable implementation is a local demonstration, not a production-ready public service. Completed features and remaining gates are distinguished below.

## 1. Source requirements and precedence

The authoritative product title is **HaqVoice**, from `prompt.md`. The product assists Indian citizens with civic-service concerns, initially interrupted pensions. The visual authority is `stripe.design.md`: indigo, organic mesh, white surfaces and deep navy. Financial-product features from the visual reference are excluded.

Input documents:

- [prompt.md](https://chatgpt.com/library?file_id=libfile_ff899eb5294c819192ade152c9e653de&account_id=personal)
- [stripe.design.md](https://chatgpt.com/library?file_id=libfile_d553b43b4fa481919977ff4f12284c6f&account_id=personal)

Repository resources, reviewed on 28 November 2026:

| Resource | Product role | Actual integration status |
|---|---|---|
| [GSAP](https://github.com/greensock/gsap) | Scoped marketing entrance motion, responsive motion controls | Architecture and sample component supplied; package installation blocked by npm DNS failure |
| [React Bits](https://github.com/DavidHDev/react-bits) | Restrained SpotlightCard treatment for marketing service tiles | Repository and component API inspected; sample wrapper supplied; not installed in the runnable build |
| [Toolcraft](https://github.com/pixel-point/toolcraft?fbclid=PAT01DUAVXa2hleHRuA2FlbQIxMABwZG9mAnNydGMGYXBwX2lkDzU2NzA2NzM0MzM1MjQyNwABp_Ax_pTO6cVRlC2Y5W1QXn80A304NQoK1apmSa6Hp6Hf-o1FfP8Wb5cqgi0B_aem_ji6bCCZjcq1ZHlLUPTxJqg) | Separate design utility for authoring the decorative mesh and previewing design tokens | Documented setup and asset contract supplied; starter installation not completed |

The listed repositories are incorporated into the implementation plan and examples. They are **not all incorporated into the running application**. Merely linking a repository does not count as installation or a verified integration. No library, CLI or service outside the supplied inputs is required by the running local build.

Consent, truthful claims, case authorization and accessible operation take precedence over decorative effects. Use the original prompt for the complete target contract; this document records the implemented subset and remaining work.

## 2. Product specification

### Users and jobs

| User | Need | Product response |
|---|---|---|
| Pension beneficiary | Explain an interruption without knowing administrative terminology | Short intake, editable transcript, confirmation, visible missing details |
| Citizen with a notice | Understand what the actual document says | Target: extraction with page references; current: quarantined upload only |
| Citizen preparing a grievance | Ask for review using confirmed facts | Versioned English draft, explicit approval, downloadable reviewed text |
| Returning citizen | Continue without re-entering committed information | Server-side case list and timeline within an expiring browser session |
| Authorized community worker | Help only citizens who explicitly granted access | Target: assigned-case dashboard; currently unavailable pending verified authentication and grants |

### Feature and acceptance map

| Capability | Current behavior | Target before public rollout |
|---|---|---|
| Landing | Mesh hero, language control, six categories, clear availability | Representative elderly-user testing |
| Pension intake | Free text saved with a unique turn identifier | Structured one-question-at-a-time voice intake |
| Fact confirmation | District, state, category, delay, concrete last-payment period and optional scheme | Spoken correction and conflict review |
| Persistence | SQLite with hashed opaque guest tokens and version checks | PostgreSQL migrations, durable verified accounts, backup restoration |
| Documents | JPEG/PNG/PDF magic-byte checks, size limit, private quarantine | Antivirus, structural/page validation, OCR evidence and review |
| Guidance | General preparation checklist with explicit uncertainty | Approved official-source retrieval with jurisdiction and freshness checks |
| Grievance | English template using confirmed facts; recipient unresolved | Verified routing, multilingual drafting and validated Unicode PDF |
| Export | Hash-bound approval and UTF-8 text download | Embedded licensed fonts and validated multilingual PDF generation |
| Timeline | Server-recorded events with IST presentation | Separate immutable audit storage and operational retention |
| Tasks | Saved task completion | Worker-scoped assignments and reconciliation |
| Voice | Optional browser read-aloud with consent; text fallback | Verified Sarvam STT/TTS adapter and cancellation tests |
| Worker access | Unavailable | OIDC login, stronger worker authentication, explicit expiring grants |
| Submission | Unavailable | Authorized connector with destination/version-specific approval and receipt |

The product never invents a pension cause, scheme, office, deadline, acknowledgment or recovered amount. An exported letter is prepared, never submitted. No recovery outcome is claimed.

### Complete implemented citizen flow

1. Choose a language; read the persistent demonstration banner.
2. Start a pension case, enter a synthetic statement and consent to local storage.
3. Confirm district, state, pension category, reported delay and concrete last-payment period. Scheme can remain unknown.
4. Optionally store a synthetic notice in quarantine. No extraction or file verification is implied.
5. Review the general preparation checklist. Cause and routing remain unverified.
6. Prepare the full English grievance. Edit it and save a revision if necessary.
7. Approve the exact saved version and download its reviewed text.
8. Return to My cases and inspect the persistent timeline. Delete the case and uploads when finished.

### Target voice flow

Consent → push-to-talk → server-side Sarvam STT → editable transcript → structured proposed facts → citizen confirmation → jurisdiction-specific research → reviewed plan → spoken draft review → approved export.

Recording is not enabled in the current build. Decorative waveform artwork is confined to a preview explicitly labeled synthetic. It is never presented as an active microphone.

## 3. UI and accessibility specification

### Visual tokens

| Token | Value | Use |
|---|---|---|
| Primary | `#533AFD` | Main action, focus, short emphasis |
| Primary deep | `#4434D4` | Hover and readable accents |
| Navy | `#1C1E54` | Demo banner, featured service, dark panels |
| Ink | `#0D253D` | Main text |
| Muted | `#58677E` | Functional body-text adaptation |
| Soft canvas | `#F6F9FC` | Workflow background |
| Cream | `#F5E9D4` | Closing feature band |
| Hairline | `#E3E8EE` | Borders and separators |
| Input border | `#A8C3DE` | Form boundaries |
| Mesh accents | Lavender, indigo, ruby, magenta, cream | Organic SVG backdrop only |

Use an approximately 1200px content container, 8px-based spacing, 16px operational card corners, pill buttons and at least 48px functional controls. Marketing display type remains light; operational text prioritizes legibility. Licensed Inter/Noto assets remain a release requirement. No proprietary Söhne font is distributed.

The landing page pairs editorial copy with a synthetic product preview, followed by a language strip, service grid, three-step explanation and cream action band. The product uses a focused main column with a summary sidebar on desktop and stacked panels on mobile.

The local build uses offline system fonts, CSS interaction transitions and an original layered SVG mesh. GSAP and React Bits are reserved for the corresponding integrated React build once installation succeeds. Toolcraft is a design-time utility, not a citizen-facing canvas; citizens should never need to understand design controls to prepare a grievance.

### Screen and component breakdown

| Screen | Components | Important state |
|---|---|---|
| Home | Header, LanguageSelector, MeshHero, ServiceGrid, ProductPreview | Synthetic preview / unavailable modules |
| Start | ConsentPanel, TextIntake | Consent required / text alternative |
| Case concern | TranscriptPanel | Saved statements / corrections |
| Confirmation | FactFields, ConfirmationPanel | Confirmed / unknown / stale |
| Documents | FilePicker, QuarantineList | Uploaded but unscanned / unsupported / too large |
| Plan | ActionChecklist, UncertaintyNotice | General guidance / sources unavailable |
| Grievance | DraftEditor, ApprovalPanel, ExportControls | Unsaved / revised / approved / prepared |
| My cases | CaseCards, EmptyState | Same-session authorized cases only |
| Help | CapabilityMatrix, PrivacyNotice | Honest storage and release limitations |
| Shared | CaseCanvas, Timeline, Toast | Cause unknown / save failure / offline |

Keyboard navigation uses native links, buttons, inputs and checkboxes. Add explicit high-contrast focus rings, preserve 320px reflow, respect reduced-motion preferences, and avoid announcing partial transcripts. Formal screen-reader, contrast, 200% zoom and native-language validation remain pending.

## 4. Architecture

### Runnable local demonstration

```mermaid
flowchart TD
  A["Browser interface"] --> B["Node HTTP API"]
  B --> C["Session and case authorization"]
  C --> D["Workflow and approval rules"]
  D --> E["SQLite case store"]
  B --> F["Private document quarantine"]
  D --> G["Reviewed text export"]
```

The UI never receives provider credentials. Case identifiers are not authorization tokens. A hashed, opaque session cookie scopes every API read and mutation. Mutations require an application request header, origin validation when present and optimistic version checks. Database writes use parameters. Case content is escaped before HTML rendering. A restrictive CSP limits executable code to local assets.

Local data uses JSON case aggregates inside SQLite rather than the target normalized PostgreSQL entity model. This is an explicit architecture deviation made to provide an offline runnable demonstration after package registry DNS failed. It does not satisfy the target production stack in the original prompt.

### Target architecture from prompt.md

```mermaid
flowchart TD
  A["Next.js citizen and worker UI"] --> B["Same-origin Fastify API"]
  H["Verified identity provider"] --> B
  B --> C["Authorization and workflow policy"]
  C --> D["PostgreSQL cases and jobs"]
  C --> E["Private object storage"]
  D --> F["Durable worker"]
  F --> G["Sarvam, OCR, research and LLM adapters"]
  F --> I["Unicode export service"]
```

Next.js, React, TypeScript, Fastify, PostgreSQL and private object storage are named in the supplied prompt. They are the target stack, not installed dependencies in this offline release. Do not add new providers without approval or a source requirement. Optional government integration remains absent until an authorized interface exists.

### Current source modules

```text
server.mjs               HTTP routes, session boundary, upload quarantine, downloads
lib/domain.mjs           Case mutations, confirmation rules, draft hashing and events
lib/store.mjs            SQLite schema and ownership-scoped parameterized queries
public/app.js            Routes, localized core labels and citizen workflow views
public/styles.css        Responsive source-derived design tokens and layout
public/mesh.svg          Original offline mesh asset
tests/journey.test.mjs   HTTP journey and security assertions
scripts/check.mjs        Module syntax and asset validation
scripts/reset.mjs        Reversible archive of demonstration data
examples/                Requested integration examples, excluded from runnable build
```

### API surface

All routes use `/api/v1`. JSON mutations require `X-HaqVoice-Request: 1` and the guest cookie. The mutation payload contains the expected integer `version`.

| Method | Path | Behavior |
|---|---|---|
| GET | `/health` | Capability status without private case data |
| POST | `/guest-sessions` | Expiring opaque session cookie |
| POST | `/cases` | New case after storage consent |
| GET | `/cases` | Current session's cases |
| GET | `/cases/:id` | Scoped case detail |
| POST | `/cases/:id/turns` | Idempotent text turn keyed by client turn ID |
| POST | `/cases/:id/facts` | Confirmed details; invalidates dependent artifacts |
| POST | `/cases/:id/documents` | Consented, bounded base64 upload to quarantine |
| POST | `/cases/:id/plan` | General checklist after fact confirmation |
| POST | `/cases/:id/draft` | English review draft |
| POST | `/cases/:id/edit-draft` | New draft version; clears approval |
| POST | `/cases/:id/approve` | Bind approval to content hash |
| POST | `/cases/:id/export` | Prepare approved export without submitting |
| GET | `/cases/:id/download` | Authorized reviewed UTF-8 text |
| POST | `/cases/:id/task` | Update task completion |
| DELETE | `/cases/:id` | Delete case and associated quarantine files |

Current routes differ from some HTTP verbs and normalized entities proposed in the original prompt. They describe this executable release only.

## 5. Resource integration examples

### GSAP: scoped entrance, no hidden essential content

This authored example uses GSAP's actual `matchMedia` and context APIs. It does not require the separate `@gsap/react` package. It belongs inside the eventual React frontend and is not executed by the offline build.

```jsx
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

export function MeshHero({ children }) {
  const root = useRef(null);
  useEffect(() => {
    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-reveal]', {
          y: 18, duration: 0.55, stagger: 0.08, ease: 'power2.out'
        });
      });
    }, root);
    return () => context.revert();
  }, []);
  return <section ref={root}>{children}</section>;
}
```

Animate editorial elements only. Never animate an idle voice orb as though recording were occurring. Ensure the React wrapper is compiled and tested with a pinned GSAP release before claiming integration.

### React Bits: service card composition

The inspected repository includes `src/content/Components/SpotlightCard/SpotlightCard.jsx`, which accepts children and class styling. Obtain the matching component, CSS and license from the same pinned commit. This integration wrapper is original application code:

```jsx
import SpotlightCard from './vendor/react-bits/SpotlightCard';

export function PensionServiceCard() {
  return (
    <SpotlightCard className="haq-service-card">
      <h3>Pension assistance</h3>
      <p>Confirm your details and prepare a letter for review.</p>
      <a href="/start">Start a pension case</a>
    </SpotlightCard>
  );
}
```

The `vendor` path is an explicit future destination, not a currently existing module. Set colors from the supplied design tokens, retain real keyboard focus on the link, and disable pointer-following decoration for reduced motion. Do not introduce another animation library for this effect.

### Toolcraft: mesh authoring utility

Toolcraft is a design-app starter and UI library, not a government API or backend package. Its reviewed README documents this setup command:

```powershell
# Run in a separate empty workspace after package access is restored.
npx @pixel-point/toolcraft create
```

Configure a dedicated asset tool around this application-owned contract:

```js
export const haqMeshContract = {
  output: 'public/mesh.svg',
  size: { width: 1600, height: 950 },
  palette: ['#F5E9D4', '#9B6829', '#B9B9F9', '#533AFD', '#EA2261', '#F96BEE'],
  containsCitizenData: false,
  runtimeRequirement: false
};
```

Use the starter's documented controls and export workflow to author decorative layers, then review and commit a static SVG to the main product. The contract above is HaqVoice configuration, **not an invented Toolcraft SDK**. No Toolcraft output was generated during this implementation; the current mesh was authored directly.

Toolcraft's starter includes its own dependency stack. If the constraint excludes its transitive dependencies despite the repository being an input, keep the design utility separate and resolve that constraint before installation. Do not silently add its entire stack to the citizen app.

## 6. Deployment instructions

### Run the verified local build

Prerequisite: Node.js 24 or newer, already present in this workspace. No package download is needed.

```powershell
Set-Location C:\Users\samsung\Downloads\HAQ
npm test
npm run build
$env:PORT='4317'
npm start
```

Open `http://127.0.0.1:4317`. Port 3000 is occupied or reserved on this computer. The server binds to loopback and rejects public binding in this release. `npm run build` performs syntax and asset checks; it is not a Next.js production compilation.

For automatic restart while editing:

```powershell
$env:PORT='4317'
npm run dev
```

### Reproduce the journey

1. Select Start a case, then Use a synthetic example.
2. Consent and continue.
3. Enter Kakinada, Andhra Pradesh, Old-age pension, 3 months, and an explicitly synthetic concrete last-payment month/year. Do not treat those examples as verified records.
4. Leave scheme blank if unknown; confirm the entered details.
5. Continue without a notice, or upload a synthetic notice and observe quarantine status.
6. Review the general checklist and prepare the draft.
7. Save any edits, approve the current version, then download text.
8. Reload and resume from My cases. Observe that the case remains Prepared rather than Submitted.

### Reset and rollback

Stop the server first, then run `npm run demo:reset`. It renames the current `data` directory to a timestamped backup instead of deleting it. Restart to begin fresh. The archive retains all previous records; it is not a deletion mechanism.

For a local rollback, stop the server, restore the corresponding source version and its compatible data archive, then restart and run the journey checks. Do not overwrite an active SQLite database or restore a database while writes are occurring.

### Production deployment gates

This release refuses `APP_MODE=production`. Do not expose it through a public tunnel and describe it as production ready.

Before public deployment:

1. Restore dependency access, adopt the specified Next.js/Fastify monorepo and commit pinned dependency lockfiles and applicable licenses.
2. Implement normalized PostgreSQL migrations, private object storage, durable jobs and verified identity ownership/claiming.
3. Configure TLS, secure cookies, proxy-aware origin checks, rate limits, secrets, backups, restore checks and monitoring.
4. Implement approved Sarvam, LLM, OCR and research adapters with explicit unavailable states and documented data processing.
5. Add document scanning, robust parser/page limits, provenance-linked extraction and official-source allowlists with SSRF protection.
6. Complete native-language review, verified multilingual PDF export and accessible user testing.
7. Implement scoped citizen grants, worker assignments, retention, consent withdrawal and derivative deletion.
8. Verify production rejection of demonstration identities, fixture credentials and synthetic government outcomes.

The target requires server execution, PostgreSQL, storage and workers. A static-only host is insufficient. Select the authorized hosting environment and regions before writing environment-specific deployment manifests.

## 7. Verification and limitations

Executed checks:

- Node module syntax and required asset validation.
- HTTP-based synthetic journey against a real temporary SQLite database.
- Consent enforcement, cross-session denial, stale-version rejection, turn retry behavior, cause uncertainty, approval gating, edit invalidation and restart persistence.
- Rejection of unsupported uploaded content, private quarantine boundary and production startup rejection.

Browser visual testing, Android microphone behavior, native-language quality, screen-reader behavior, actual PDF shaping, live provider contracts and public deployment are not validated. A browser preview attempt encountered a local connection issue; no successful visual inspection is claimed.

### Delivery checklist

- [x] Product title and core journey derived from `prompt.md`.
- [x] Indigo/mesh/navy UI derived from `stripe.design.md`.
- [x] Comprehensive specification, flows, architecture, examples and deployment instructions.
- [x] All three requested repositories reviewed and mapped to explicit roles.
- [x] No billing, checkout, subscription collection or transaction features implemented.
- [x] Runnable text-based pension preparation demonstration with persistence and approval.
- [ ] Install, pin and test GSAP, React Bits and Toolcraft integration.
- [ ] Complete the remaining P0 voice, extraction, grounded research, worker and multilingual PDF requirements.
- [ ] Pass production readiness gates and deployment validation.

