// 📥 Claude's inbox (2026-11-29, his ask): Claude can drop a to-do into one person's Liste from the PC.
// File in the data repo: claude/inbox.json = {items: [{id, to: 'stand'|'stefan', text, note?, ts}]}, written only by
// tools/inbox.py. Each phone READS it with every post sync and takes the items addressed to it ONCE (S.inboxSeen,
// merged across that person's devices in merge.js). Taken = a normal to-do (id 'ci-<id>'), so done / 🗑 / moving it
// works like any other; the file is never written by the app.
import { commit, toast } from './core.js';
import * as D from './data.js';
import { S } from './state.js';
import { render } from './app.js';

export async function syncInbox() {
  const box = await D.readClaudeInbox(); if (!box) return;
  const seen = new Set(S.inboxSeen || []), got = [];
  for (const x of box.items || []) {
    if (!x || !x.id || !x.text || x.to !== D.me() || seen.has(x.id)) continue;
    seen.add(x.id);
    const id = 'ci-' + x.id; if (S.items.some(i => i.id === id)) continue;
    const it = { id, text: String(x.text).slice(0, 160), where: 'liste', created: x.ts || Date.now(), pile: 'woche', pileTs: Date.now() };
    if (x.note) it.note = String(x.note).slice(0, 500);
    S.items.push(it); got.push(it.text);
  }
  if (seen.size === (S.inboxSeen || []).length) return;
  S.inboxSeen = [...seen].slice(-200);
  commit(true); render();
  if (got.length) toast('📥 Neu in der Liste: ' + got.join(', '));
}
