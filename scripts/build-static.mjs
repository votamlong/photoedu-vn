import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DRIVE_FOLDERS } from '../shared/constants.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CLIENT_DIR = path.join(ROOT, 'client');
const MATERIALS_DIR = path.join(ROOT, 'materials');
const ALLOWED_EXT = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.svg', '.html', '.json']);

function run(cmd, cwd = ROOT, extraEnv = {}) {
  console.log(`> ${cmd}`);
  execSync(cmd, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });
}

if (!fs.existsSync(path.join(ROOT, 'node_modules'))) {
  run('npm install');
}
if (!fs.existsSync(path.join(CLIENT_DIR, 'node_modules'))) {
  run('npm install', CLIENT_DIR);
}

const manifest = DRIVE_FOLDERS.map((folder) => {
  const dirPath = path.join(MATERIALS_DIR, folder.id);
  const files = [];
  if (fs.existsSync(dirPath)) {
    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_EXT.has(ext)) continue;
      const stat = fs.statSync(path.join(dirPath, entry.name));
      files.push({
        id: `${folder.id}/${entry.name}`,
        folderId: folder.id,
        fileName: entry.name,
        ext: ext.replace('.', ''),
        sizeBytes: stat.size,
        updatedAt: stat.mtime.toISOString(),
        url: `/materials/${encodeURIComponent(folder.id)}/${encodeURIComponent(entry.name)}`,
      });
    }
    files.sort((a, b) => a.fileName.localeCompare(b.fileName, 'vi'));
  }
  return { ...folder, files };
});

fs.mkdirSync(path.join(CLIENT_DIR, 'public'), { recursive: true });
fs.writeFileSync(
  path.join(CLIENT_DIR, 'public', 'materials-manifest.json'),
  JSON.stringify(manifest, null, 2),
  'utf8'
);

// Copy materials/ to client/public/materials/ for Cloudflare Workers & GitHub Pages
const publicMatsDir = path.join(CLIENT_DIR, 'public', 'materials');
fs.rmSync(publicMatsDir, { recursive: true, force: true });
if (fs.existsSync(MATERIALS_DIR)) {
  fs.cpSync(MATERIALS_DIR, publicMatsDir, { recursive: true });
}

run('npm run build', CLIENT_DIR, {
  VITE_STATIC_MODE: process.env.CF_PAGES || process.env.WORKERS_CI || process.env.GITHUB_ACTIONS ? 'true' : '',
  VITE_CF_PAGES: process.env.CF_PAGES || '',
  VITE_WORKERS_CI: process.env.WORKERS_CI || '',
});

console.log('Static build for PhotoEdu VN (Cloudflare Workers / GitHub Pages) completed!');
