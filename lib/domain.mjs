import { createHash, randomUUID } from 'node:crypto';
export const fields = ['district', 'state', 'category', 'delay', 'lastPayment', 'scheme'];
export const hash = text => createHash('sha256').update(text).digest('hex');
export function fault(code, message, status = 400) { const e = new Error(message); e.code = code; e.status = status; throw e; }
export function event(c, type, detail) { c.events.push({ id: randomUUID(), type, detail, at: new Date().toISOString(), actor: 'Citizen · guest session' }); }
export function makeCase(locale = 'en') {
  const c = { id: randomUUID(), version: 1, locale, status: 'intake', createdAt: new Date().toISOString(), facts: {}, turns: [], documents: [], events: [], tasks: [], draft: null, plan: null };
  event(c, 'Case opened', 'Synthetic demonstration. No government records accessed.'); return c;
}
export function updateFacts(c, input) {
  if (!input || typeof input !== 'object') fault('INVALID_FACTS', 'Enter the case details.');
  for (const key of fields) {
    const f = input[key];
    if (!f || typeof f.value !== 'string' || f.value.length > 200 || typeof f.confirmed !== 'boolean') fault('INVALID_FACT', 'Check the supplied details.');
    c.facts[key] = { value: f.value.trim(), confirmed: f.confirmed, origin: 'citizen_statement', at: new Date().toISOString() };
  }
  c.draft = null; c.plan = null; c.tasks = []; c.status = 'needs_information';
  event(c, 'Details updated', 'Citizen-stated facts saved. Previous plan and draft approval invalidated.');
}
export function planCase(c) {
  for (const key of ['district', 'state', 'category', 'delay', 'lastPayment']) {
    if (!c.facts[key]?.confirmed || !c.facts[key].value) fault('CONFIRMATION_REQUIRED', 'Confirm location, pension category, reported delay and last payment period first.');
  }
  c.plan = { createdAt: new Date().toISOString(), cause: 'Unknown — payment records have not been accessed.', sources: [], routing: 'Unverified — confirm the responsible office and scheme before delivery.', steps: ['Confirm the exact pension scheme and the office responsible for your record.', 'Gather available payment records and any notices. Do not share bank PINs, passwords or OTPs.', 'Review a letter requesting the reason for the interruption and the steps needed to correct the record.'], disclaimer: 'General preparation checklist only. Live official-source research is unavailable; no scheme-specific rules or deadlines have been verified.' };
  c.tasks = c.plan.steps.map(title => ({ id: randomUUID(), title, done: false }));
  c.status = 'ready_for_review'; event(c, 'Preparation checklist created', 'General guidance only; official routing remains unresolved.');
}
export function draftCase(c) {
  if (!c.plan) fault('PLAN_REQUIRED', 'Review the preparation checklist first.');
  const value = key => c.facts[key]?.confirmed ? c.facts[key].value : '[Not confirmed]';
  const content = `DRAFT — REVIEW REQUIRED\n\nRecipient: [Responsible office to verify before delivery]\nSubject: Request to investigate interruption of pension payments\n\nRespected Sir/Madam,\n\nI request a review of the interruption of my pension payments.\n\nDistrict: ${value('district')}\nState: ${value('state')}\nPension category: ${value('category')}\nScheme: ${value('scheme')}\nReported delay: ${value('delay')}\nLast payment period (citizen reported): ${value('lastPayment')}\n\nThe reason for the interruption is unknown. Please review my record and advise the reason and any corrective steps required. These details are citizen-reported and are not a verified payment ledger.\n\nSupporting documents: ${c.documents.length ? `${c.documents.length} uploaded file(s), not scanned or reviewed; verify before attaching.` : 'None supplied.'}\n\nCitizen name: ____________________\nContact preference: ____________________\nDate: ____________________\nSignature: ____________________\n\nPrepared with HaqVoice. This letter has not been submitted. Recipient and routing require verification.`;
  c.draft = { version: (c.draft?.version || 0) + 1, content, hash: hash(content), approvedHash: null, language: 'en', exported: false };
  event(c, 'Grievance draft prepared', 'English draft; citizen review required.');
}
export function mutate(c, action, body) {
  if (!Number.isInteger(body.version) || body.version !== c.version) fault('STALE_VERSION', 'This case changed. Reload it before saving.', 409);
  if (action === 'facts') updateFacts(c, body.facts);
  else if (action === 'turns') {
    if (typeof body.text !== 'string' || !body.text.trim() || body.text.length > 4000 || typeof body.turnId !== 'string' || body.turnId.length > 100) fault('INVALID_TURN', 'Enter a message of up to 4,000 characters.');
    if (c.turns.some(t => t.id === body.turnId)) return c;
    c.turns.push({ id: body.turnId, text: body.text.trim(), at: new Date().toISOString() });
    event(c, 'Issue recorded', 'Text statement saved; details require explicit confirmation.');
  } else if (action === 'plan') planCase(c);
  else if (action === 'draft') draftCase(c);
  else if (action === 'edit-draft') {
    if (!c.draft || typeof body.content !== 'string' || body.content.length > 20000 || !body.content.trim()) fault('INVALID_DRAFT', 'Enter a draft of up to 20,000 characters.');
    c.draft = { ...c.draft, content: body.content, version: c.draft.version + 1, hash: hash(body.content), approvedHash: null, exported: false };
    c.status = 'ready_for_review'; event(c, 'Draft revised', 'Previous approval invalidated.');
  } else if (action === 'approve') {
    if (!c.draft || body.hash !== c.draft.hash) fault('DRAFT_CHANGED', 'Review the latest draft before approving.', 409);
    c.draft.approvedHash = c.draft.hash; event(c, 'Draft approved', `Citizen approved version ${c.draft.version}. No submission was made.`);
  } else if (action === 'export') {
    if (!c.draft || c.draft.approvedHash !== c.draft.hash) fault('APPROVAL_REQUIRED', 'Approve the current draft before exporting.');
    if (c.draft.exported) return c;
    c.draft.exported = true; c.status = 'prepared'; event(c, 'Export prepared', 'Approved text made available for download. This is not an official submission.');
  } else if (action === 'task') {
    const t = c.tasks.find(t => t.id === body.id); if (!t || typeof body.done !== 'boolean') fault('INVALID_TASK', 'Task not found.');
    t.done = body.done; event(c, 'Checklist updated', body.done ? 'Citizen marked a preparation task complete.' : 'Preparation task reopened.');
  } else fault('UNAVAILABLE', 'This action is not available.', 404);
  c.version++; c.updatedAt = new Date().toISOString(); return c;
}
