// A fresh clone starts the server with no .env and none of its data folders. It must create them, so
// the video list answers with an empty list instead of a 500.

import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'fs/promises';
import { tmpdir } from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const serverDir = path.dirname(fileURLToPath(import.meta.url)) + '/..';
const base = await mkdtemp(path.join(tmpdir(), 'cf-startup-'));

after(async () => {
  await rm(base, { recursive: true, force: true });
});

test('starting with missing data folders creates them and lists no videos', async () => {
  const child = spawn(process.execPath, ['index.js'], {
    cwd: serverDir,
    env: {
      ...process.env,
      PORT: '0',
      VIDEOS_DIR: path.join(base, 'videos'),
      RESULTS_DIR: path.join(base, 'results'),
      JOBS_DIR: path.join(base, 'jobs'),
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  try {
    // Wait for the server to start and read the actual bound port from its log line.
    // PORT=0 tells the OS to pick a free port; the server prints the real one.
    const port = await new Promise((resolve, reject) => {
      child.on('error', reject);
      child.on('exit', (code) => reject(new Error(`server exited early with code ${code}`)));
      child.stdout.on('data', (chunk) => {
        const match = String(chunk).match(/Server running on port (\d+)/);
        if (match) resolve(Number(match[1]));
      });
    });

    const res = await fetch(`http://localhost:${port}/api/videos`);

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), []);
    for (const name of ['videos', 'results', 'jobs']) {
      assert.ok(existsSync(path.join(base, name)), `${name} should have been created`);
    }
  } finally {
    child.removeAllListeners('exit');
    child.kill();
  }
});
