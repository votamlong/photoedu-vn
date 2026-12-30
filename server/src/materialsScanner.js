import fs from 'node:fs';
import path from 'node:path';
import { DRIVE_FOLDERS } from '../../shared/constants.js';
import { MATERIALS_DIR } from './db.js';

export const ALLOWED_EXTENSIONS = new Set(['.pdf', '.psd', '.png', '.jpg', '.jpeg', '.svg', '.html', '.json']);

export function scanMaterials() {
  return DRIVE_FOLDERS.map((folder) => {
    const dirPath = path.join(MATERIALS_DIR, folder.id);
    fs.mkdirSync(dirPath, { recursive: true });

    const files = [];
    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) continue;
      const fullPath = path.join(dirPath, entry.name);
      const stat = fs.statSync(fullPath);
      files.push({
        id: `${folder.id}/${entry.name}`,
        folderId: folder.id,
        name: entry.name,
        fileName: entry.name,
        ext: ext.replace('.', ''),
        size: stat.size,
        sizeBytes: stat.size,
        updatedAt: stat.mtime.toISOString(),
        url: `/materials/${encodeURIComponent(folder.id)}/${encodeURIComponent(entry.name)}`,
      });
    }
    files.sort((a, b) => a.fileName.localeCompare(b.fileName, 'vi'));
    return { ...folder, files };
  });
}
