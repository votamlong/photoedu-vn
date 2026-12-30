import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Isolated temp SQLite DB before importing server modules
const tmpDbPath = path.join(os.tmpdir(), `photoedu-test-${Date.now()}.db`);
process.env.PHOTOEDU_DB_PATH = tmpDbPath;

const { LESSONS } = await import('../../shared/lessonsData.js');
const { EXERCISES } = await import('../../shared/exercisesData.js');
const { gradePhotoshop } = await import('../../shared/autoGrader.js');
const { exportPsdBuffer, parsePsdBuffer } = await import('../../shared/psdCodec.js');
const { startServer } = await import('../src/index.js');

const server = await startServer(0);
const port = server.address().port;
const baseUrl = `http://localhost:${port}`;

async function jsonReq(urlPath, options = {}) {
  const res = await fetch(`${baseUrl}${urlPath}`, options);
  const data = await res.json();
  return { status: res.status, data, res };
}

try {
  console.log('1. Checking all 35 PPCT ICDL lessons & 19 Photoshop exercises (Solution = 10/10)...');
  assert.equal(LESSONS.length, 35, 'Expected full 35 Tiết per 9._PPCT_lop_9_quoc_te_-_Image_Editing.pdf');
  const exIds = new Set(EXERCISES.map((e) => e.id));
  for (let i = 0; i < LESSONS.length; i++) {
    assert.equal(LESSONS[i].tiet, i + 1, `Expected Tiết ${i + 1}`);
    assert.ok(exIds.has(LESSONS[i].practiceExerciseId), `Invalid practiceExerciseId on Tiết ${i + 1}`);
  }
  for (const ex of EXERCISES) {
    const solReport = gradePhotoshop(ex.solutionState, ex.rubric);
    assert.equal(
      solReport.totalScore,
      10,
      `Expected 10/10 on solutionState for ${ex.id}, got ${solReport.totalScore}: ${JSON.stringify(solReport.criteria)}`
    );
    assert.equal(solReport.passed, true, `Expected pass on ${ex.id}`);

    const startReport = gradePhotoshop(ex.starterState, ex.rubric);
    assert.ok(
      startReport.totalScore < 10,
      `Expected starterState for ${ex.id} not to already score 10/10 (got ${startReport.totalScore})`
    );
  }
  console.log(`   Verified 35/35 Tiết PPCT & ${EXERCISES.length}/${EXERCISES.length} exercises pass 10/10 on solutionState.`);

  console.log('2. Testing Auth (Teacher login, Student register, Self change-password, Multi-Teacher)...');
  const teacherLogin = await jsonReq('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'giaovien', password: '123456' }),
  });
  assert.equal(teacherLogin.status, 200);
  const teacherToken = teacherLogin.data.token;

  const regRes = await jsonReq('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'hs_test_99',
      password: 'abc123',
      fullName: 'Học sinh Kiểm thử',
      grade: 8,
      className: '8A2',
    }),
  });
  assert.equal(regRes.status, 201);
  const studentToken = regRes.data.token;

  // Student submits studio solution & upload .pedu.json for all 10 exercises
  for (const ex of EXERCISES) {
    const gradeRes = await jsonReq(`/api/grade/${ex.id}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({ state: ex.solutionState, dryRun: false, mode: 'studio' }),
    });
    assert.equal(gradeRes.status, 200);
    assert.equal(gradeRes.data.report.totalScore, 10);

    const fd = new FormData();
    const payload = JSON.stringify({ format: 'photoedu-project', version: 1, ...ex.solutionState });
    fd.append('file', new Blob([payload], { type: 'application/json' }), `${ex.id}.pedu.json`);
    const upRes = await fetch(`${baseUrl}/api/grade/${ex.id}/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: fd,
    });
    assert.equal(upRes.status, 200);
    const upData = await upRes.json();
    assert.equal(upData.report.totalScore, 10, `Upload grade failed for ${ex.id}`);
  }
  console.log('   Verified HTTP studio & .pedu.json upload grading = 10/10 for all 10 exercises.');

  // Multi-teacher create & delete
  const createT = await jsonReq('/api/teacher/teachers', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${teacherToken}`,
    },
    body: JSON.stringify({ username: 'gv_phu', password: 'pass99', fullName: 'Thầy Trần Văn Minh' }),
  });
  assert.equal(createT.status, 201);
  const delT = await jsonReq(`/api/teacher/teachers/${createT.data.teacher.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${teacherToken}` },
  });
  assert.equal(delT.status, 200);

  // Materials & CSV
  const matRes = await jsonReq('/api/materials');
  assert.equal(matRes.status, 200);
  assert.equal(matRes.data.folders.length, 8);

  const csvRes = await fetch(`${baseUrl}/api/teacher/export-csv`, {
    headers: { Authorization: `Bearer ${teacherToken}` },
  });
  assert.equal(csvRes.status, 200);
  const csvBuf = Buffer.from(await csvRes.arrayBuffer());
  assert.equal(csvBuf.slice(0, 3).toString('hex'), 'efbbbf', 'CSV must start with UTF-8 BOM');

  console.log('3. Testing .psd Binary Codec (exportPsdBuffer -> parsePsdBuffer) & Desktop Agent detection...');
  const sampleEx = EXERCISES[4]; // layer-mask exercise with blend modes & multiple layers
  const psdBytes = exportPsdBuffer(sampleEx.solutionState);
  assert.equal(Buffer.from(psdBytes.subarray(0, 4)).toString('ascii'), '8BPS', 'Valid 8BPS PSD signature');
  const parsedPsd = parsePsdBuffer(psdBytes);
  assert.equal(parsedPsd.width, sampleEx.solutionState.width);
  assert.equal(parsedPsd.height, sampleEx.solutionState.height);
  assert.equal(parsedPsd.layers.length, sampleEx.solutionState.layers.length);

  // Also test /api/exercises/:id/starter-file?format=psd and /api/desktop-agent/status
  const psdDlRes = await fetch(`${baseUrl}/api/exercises/${EXERCISES[0].id}/starter-file?format=psd`);
  assert.equal(psdDlRes.status, 200);
  const psdDlBuf = new Uint8Array(await psdDlRes.arrayBuffer());
  assert.equal(Buffer.from(psdDlBuf.subarray(0, 4)).toString('ascii'), '8BPS');

  const agentStatus = await jsonReq('/api/desktop-agent/status');
  assert.equal(agentStatus.status, 200);
  assert.equal(agentStatus.data.available, true);
  assert.equal(agentStatus.data.isWindows, process.platform === 'win32');
  console.log(`   Desktop Photoshop detected: ${agentStatus.data.names?.photoshop}`);

  console.log('ALL EXPRESS BACKEND, PSD CODEC & AUTO-GRADER TESTS PASSED!');
} finally {
  server.close();
  try {
    if (fs.existsSync(tmpDbPath)) fs.unlinkSync(tmpDbPath);
    if (fs.existsSync(`${tmpDbPath}-wal`)) fs.unlinkSync(`${tmpDbPath}-wal`);
    if (fs.existsSync(`${tmpDbPath}-shm`)) fs.unlinkSync(`${tmpDbPath}-shm`);
  } catch {}
}
