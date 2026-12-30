import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { DRIVE_FOLDERS } from '../shared/constants.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CLIENT_DIR = path.join(ROOT, 'client');
const MATERIALS_DIR = path.join(ROOT, 'materials');
const ALLOWED_EXT = new Set(['.pdf', '.psd', '.png', '.jpg', '.jpeg', '.svg', '.html', '.json']);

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
        name: entry.name,
        fileName: entry.name,
        ext: ext.replace('.', ''),
        size: stat.size,
        sizeBytes: stat.size,
        updatedAt: stat.mtime.toISOString(),
        url: `./materials/${encodeURIComponent(folder.id)}/${encodeURIComponent(entry.name)}`,
      });
    }
    files.sort((a, b) => a.fileName.localeCompare(b.fileName, 'vi'));
  }
  return { ...folder, files };
});

fs.mkdirSync(path.join(CLIENT_DIR, 'public'), { recursive: true });
fs.writeFileSync(
  path.join(CLIENT_DIR, 'public', 'materials-manifest.json'),
  JSON.stringify({ folders: manifest }, null, 2),
  'utf8'
);

// Bundle portable Windows Local Agent (launches Adobe Photoshop + Always-on-Top HUD without Node.js)
const agentDir = path.join(ROOT, 'scripts', 'portable-agent');
const hudSrc = path.join(ROOT, 'server', 'src', 'examHud.ps1');
if (fs.existsSync(agentDir) && fs.existsSync(hudSrc)) {
  const zip = new JSZip();
  zip.file('Chay-PhotoEdu-Agent.bat', fs.readFileSync(path.join(agentDir, 'Chay-PhotoEdu-Agent.bat')));
  zip.file('PhotoEdu-Agent.ps1', fs.readFileSync(path.join(agentDir, 'PhotoEdu-Agent.ps1')));
  zip.file('examHud.ps1', fs.readFileSync(hudSrc));
  const zipBuf = await zip.generateAsync({ type: 'nodebuffer' });
  fs.writeFileSync(path.join(CLIENT_DIR, 'public', 'PhotoEdu-Local-Agent.zip'), zipBuf);
}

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
