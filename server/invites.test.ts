// People invited and not joined yet (invites.ts): an invited.json that does not read is kept aside, never saved over
// with the next invite, so the other people still invited are not lost (setaside.ts, like the other data files).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const data = fs.mkdtempSync(path.join(os.tmpdir(), 'td-invites-'));
process.env.TASKDESK_DATA = data;
process.on('exit', () => fs.rmSync(data, { recursive: true, force: true }));

const { invitedList, noteInvited, dropInvited, resetInvitedForTest } = await import('./invites.ts');
const dir = path.join(data, 'people');
const file = path.join(dir, 'invited.json');
const asides = () => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.startsWith('invited.json.broken-')) : []);

test('a missing invited.json is an empty list, and nothing is kept aside', () => {
  resetInvitedForTest();
  assert.deepEqual(invitedList(), {});
  noteInvited('alice', { name: 'Alice', admin: false, at: 1 });
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(file, 'utf8'))), ['alice']);
  assert.deepEqual(asides(), []);
  assert.equal(dropInvited('alice'), true);
});

test('an invited.json that does not read is kept, not saved over by the next invite', () => {
  // Two people still invited, the file cut off (a hand edit, a disk error).
  const cut = '{"bob":{"name":"Bob","admin":false,"at":1},"carol":{"name":"Carol","admin":true,"at":2';
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, cut);
  resetInvitedForTest();
  assert.deepEqual(invitedList(), {});
  // The admin adds someone: the new file has them, and the cut-off one is still there to repair.
  noteInvited('dave', { name: 'Dave', admin: false, at: 3 });
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(file, 'utf8'))), ['dave']);
  const kept = asides();
  assert.equal(kept.length, 1, 'the broken file is kept once');
  assert.equal(fs.readFileSync(path.join(dir, kept[0]), 'utf8'), cut);
});
