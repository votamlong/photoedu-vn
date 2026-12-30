import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import worker from '../../worker/index.js';
import { EXERCISES } from '../../shared/exercisesData.js';

// In-memory mock of GitHub Contents API
let ghFile = null;

const mockFetch = async (url, init = {}) => {
  const method = (init.method || 'GET').toUpperCase();
  if (String(url).includes('api.github.com/repos/votamlong/photoedu-db/contents/')) {
    if (method === 'GET') {
      if (!ghFile) return new Response('Not Found', { status: 404 });
      return new Response(JSON.stringify({ content: ghFile.content, sha: ghFile.sha }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (method === 'PUT') {
      const body = JSON.parse(init.body);
      const nextSha = crypto.createHash('sha1').update(body.content).digest('hex');
      ghFile = { content: body.content, sha: nextSha };
      return new Response(JSON.stringify({ content: { sha: nextSha } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }
  return new Response('Unhandled URL', { status: 500 });
};

const env = {
  GITHUB_TOKEN: 'github_pat_mock_123456',
  GITHUB_DB_REPO: 'votamlong/photoedu-db',
  JWT_SECRET: 'test-secret',
};

// Patch global fetch temporarily since worker default export delegates to handleApi(..., fetchImpl = fetch)
const origFetch = globalThis.fetch;
globalThis.fetch = mockFetch;

try {
  console.log('1. Checking GitHub DB health...');
  const healthRes = await worker.fetch(new Request('https://photoedu-vn.workers.dev/api/health'), env, {});
  const health = await healthRes.json();
  assert.equal(health.liveDb, true);
  assert.equal(health.mode, 'github-db');
  assert.equal(health.repo, 'votamlong/photoedu-db');

  console.log('2. Testing Teacher login + Auto-initialize GitHub DB...');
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

  console.log('3. Registering Student in GitHub DB + Auto-grading 10/10...');
  const regRes = await worker.fetch(
    new Request('https://photoedu-vn.workers.dev/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'hs_gh_1', password: '123456', fullName: 'HS GitHub Cloud', grade: 7, className: '7A3' }),
    }),
    env,
    {}
  );
  assert.equal(regRes.status, 201);
  const { token: hsToken } = await regRes.json();

  const ex = EXERCISES[0];
  const gradeRes = await worker.fetch(
    new Request(`https://photoedu-vn.workers.dev/api/grade/${ex.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${hsToken}` },
      body: JSON.stringify({ state: ex.solutionState, dryRun: false }),
    }),
    env,
    {}
  );
  assert.equal(gradeRes.status, 200);
  const gradeData = await gradeRes.json();
  assert.equal(gradeData.report.totalScore, 10);

  console.log('4. Teacher sees new GitHub DB student in roster & exports CSV...');
  const rosterRes = await worker.fetch(
    new Request('https://photoedu-vn.workers.dev/api/teacher/students', {
      headers: { Authorization: `Bearer ${teacherToken}` },
    }),
    env,
    {}
  );
  const roster = await rosterRes.json();
  assert.ok(roster.students.some((s) => s.username === 'hs_gh_1'));

  console.log('ALL WORKER GITHUB-DB TESTS PASSED!');
} finally {
  globalThis.fetch = origFetch;
}
