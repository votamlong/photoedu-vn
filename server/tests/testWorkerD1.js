import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import worker from '../../worker/index.js';
import { EXERCISES } from '../../shared/exercisesData.js';

// In-memory Cloudflare D1 shim backed by node:sqlite
function createD1Mock() {
  const sqlite = new DatabaseSync(':memory:');
  return {
    prepare(sql) {
      const stmt = sqlite.prepare(sql);
      return {
        args: [],
        bind(...params) {
          this.args = params.map((p) => (p === undefined ? null : p));
          return this;
        },
        async first() {
          return stmt.get(...this.args) || null;
        },
        async all() {
          return { results: stmt.all(...this.args) };
        },
        async run() {
          const info = stmt.run(...this.args);
          return { success: true, meta: { last_row_id: Number(info.lastInsertRowid) } };
        },
      };
    },
  };
}

const env = { DB: createD1Mock(), JWT_SECRET: 'd1-test-secret' };

console.log('1. Checking D1 Worker health...');
const hRes = await worker.fetch(new Request('https://photoedu-vn.workers.dev/api/health'), env, {});
const hData = await hRes.json();
assert.equal(hData.liveDb, true);
assert.equal(hData.mode, 'cloudflare-d1');

console.log('2. Testing D1 Seed + Teacher Login + Student Registration...');
const loginRes = await worker.fetch(
  new Request('https://photoedu-vn.workers.dev/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'giaovien', password: '123456' }),
  }),
  env,
  {}
);
assert.equal(loginRes.status, 200);
const { token: teacherToken } = await loginRes.json();

const regRes = await worker.fetch(
  new Request('https://photoedu-vn.workers.dev/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'hs_d1_test', password: '123456', fullName: 'HS D1 Test', grade: 9, className: '9A1' }),
  }),
  env,
  {}
);
assert.equal(regRes.status, 201);
const { token: hsToken } = await regRes.json();

// Verify password change persists across sessions (new password works, old password rejected)
const chPwdRes = await worker.fetch(
  new Request('https://photoedu-vn.workers.dev/api/auth/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${hsToken}` },
    body: JSON.stringify({ currentPassword: '123456', newPassword: 'newpass789' }),
  }),
  env,
  {}
);
assert.equal(chPwdRes.status, 200);

const oldLoginRes = await worker.fetch(
  new Request('https://photoedu-vn.workers.dev/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'hs_d1_test', password: '123456' }),
  }),
  env,
  {}
);
assert.equal(oldLoginRes.status, 401);

const newLoginRes = await worker.fetch(
  new Request('https://photoedu-vn.workers.dev/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'hs_d1_test', password: 'newpass789' }),
  }),
  env,
  {}
);
assert.equal(newLoginRes.status, 200);

console.log('3. Testing D1 Auto-Grader + Analytics...');
const ex = EXERCISES[4];
const gRes = await worker.fetch(
  new Request(`https://photoedu-vn.workers.dev/api/grade/${ex.id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${hsToken}` },
    body: JSON.stringify({ state: ex.solutionState, dryRun: false }),
  }),
  env,
  {}
);
assert.equal(gRes.status, 200);
const gData = await gRes.json();
assert.equal(gData.report.totalScore, 10);

const anaRes = await worker.fetch(
  new Request('https://photoedu-vn.workers.dev/api/teacher/analytics', {
    headers: { Authorization: `Bearer ${teacherToken}` },
  }),
  env,
  {}
);
assert.equal(anaRes.status, 200);
const ana = await anaRes.json();
assert.ok(ana.analytics.students.some((s) => s.username === 'hs_d1_test'));

console.log('ALL WORKER CLOUDFLARE-D1 TESTS PASSED!');
