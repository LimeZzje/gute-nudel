// 📥 Claude's inbox (2026-11-29, his ask): Claude drops CENTRAL to-dos from the PC (nobody's until one of us hands it
// out on the Sprint board, see centralOpen in sprint.js). File in the data repo: claude/inbox.json =
// {items: [{id, text, note?, dod?: [{t}], ts}]}, written only by tools/inbox.py, never by the app. Each phone reads it with every
// post sync into S.claudeBox (id 'ci-<id>'); handing out / 🗑 = S.centralGone, shared via post.cgone.
import { commit } from './core.js';
import * as D from './data.js';
import { S } from './state.js';
import { render } from './app.js';

export async function syncInbox() {
  const box = await D.readClaudeInbox(); if (!box) return;
  const list = (box.items || []).filter(x => x && x.id && x.text).map(x => ({ id: 'ci-' + x.id, text: String(x.text).slice(0, 160), ts: x.ts || 0, ...(x.note ? { note: String(x.note).slice(0, 1000) } : {}), ...(Array.isArray(x.dod) && x.dod.length ? { dod: x.dod } : {}) }));
  if (JSON.stringify(list) === JSON.stringify(S.claudeBox || [])) return;
  S.claudeBox = list; commit(); render();
}
