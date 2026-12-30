import React, { useEffect, useState } from 'react';
import { FolderOpen, FileText, Download, Eye, Upload, Trash2, ExternalLink } from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function MaterialsPage() {
  const { user } = useAuth();
  const [folders, setFolders] = useState([]);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [uploadFile, setUploadFile] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  async function loadMaterials() {
    const res = await api.getMaterials();
    setFolders(res.folders || []);
    if (res.folders?.length) {
      setSelectedFolder((prev) => res.folders.find((f) => f.id === prev?.id) || res.folders[0]);
    }
  }

  useEffect(() => {
    loadMaterials();
  }, []);

  async function handleUpload(e) {
    e.preventDefault();
    if (!uploadFile || !selectedFolder) return;
    setStatusMsg('');
    try {
      await api.uploadMaterial(selectedFolder.id, uploadFile);
      setUploadFile(null);
      setStatusMsg('Đã tải tài liệu lên thư mục thành công!');
      await loadMaterials();
    } catch (err) {
      setStatusMsg(err.message);
    }
  }

  async function handleDelete(folderId, name) {
    try {
      await api.deleteMaterial(folderId, name);
      await loadMaterials();
    } catch (err) {
      setStatusMsg(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FolderOpen className="h-6 w-6 text-[#185ABD]" /> Kho Học liệu 8 Thư mục (Đồng bộ Google Drive &amp; Tệp mẫu)
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Tự động quét PDF hướng dẫn, ảnh minh họa, tài liệu HTML và tệp dự án `.pedu.json` từ thư mục `materials/`
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-2">
          {folders.map((f) => {
            const active = selectedFolder?.id === f.id;
            return (
              <button
                key={f.id}
                onClick={() => {
                  setSelectedFolder(f);
                  setPreviewFile(null);
                }}
                className={`w-full text-left rounded-2xl border p-3.5 transition ${
                  active ? 'border-[#185ABD] bg-blue-50/70 shadow-sm' : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold" style={{ color: f.color }}>
                    {f.name}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                    {f.files?.length || 0} tệp
                  </span>
                </div>
                <div className="font-bold text-sm text-slate-900 mt-0.5">{f.title}</div>
                <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">{f.description}</div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 space-y-4">
          {selectedFolder && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="font-mono text-xs font-bold text-[#185ABD]">{selectedFolder.name}</span>
                  <h2 className="font-display text-lg font-bold text-slate-900">{selectedFolder.title}</h2>
                </div>
                <span className="text-xs text-slate-500">Khối {selectedFolder.grades?.join(', ')}</span>
              </div>

              {user?.role === 'teacher' && (
                <form onSubmit={handleUpload} className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-3 border border-slate-200">
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.svg,.html,.json"
                    onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                    className="text-xs flex-1"
                  />
                  <button
                    type="submit"
                    disabled={!uploadFile}
                    className="rounded-xl bg-[#185ABD] px-4 py-2 text-xs font-bold text-white hover:bg-[#13489B] disabled:opacity-50 flex items-center gap-1"
                  >
                    <Upload className="h-3.5 w-3.5" /> Tải lên thư mục này
                  </button>
                  {statusMsg && <span className="w-full text-xs text-emerald-700 font-semibold">{statusMsg}</span>}
                </form>
              )}

              {selectedFolder.files?.length ? (
                <div className="space-y-2">
                  {selectedFolder.files.map((file, idx) => (
                    <div
                      key={idx}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="h-5 w-5 text-[#185ABD] shrink-0" />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-slate-900">{file.name}</div>
                          <div className="text-[11px] text-slate-500">
                            .{file.ext} • {(file.size / 1024).toFixed(1)} KB
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {['pdf', 'html', 'png', 'jpg', 'jpeg', 'svg'].includes(file.ext) && (
                          <button
                            type="button"
                            onClick={() => setPreviewFile(file)}
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white flex items-center gap-1"
                          >
                            <Eye className="h-3.5 w-3.5" /> Xem nhanh
                          </button>
                        )}
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg bg-[#185ABD] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#13489B] flex items-center gap-1"
                        >
                          <Download className="h-3.5 w-3.5" /> Tải về
                        </a>
                        {user?.role === 'teacher' && (
                          <button
                            type="button"
                            onClick={() => handleDelete(selectedFolder.id, file.name)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                  Chưa có tệp học liệu nào trong thư mục này. Giáo viên có thể tải lên tệp PDF, ảnh mẫu hoặc `.pedu.json`.
                </div>
              )}

              {previewFile && (
                <div className="rounded-2xl border border-slate-300 bg-slate-50 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>Xem trực tiếp: {previewFile.name}</span>
                    <a
                      href={previewFile.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#185ABD] hover:underline flex items-center gap-1"
                    >
                      Mở tab mới <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                  {['png', 'jpg', 'jpeg', 'svg'].includes(previewFile.ext) ? (
                    <img src={previewFile.url} alt={previewFile.name} className="max-h-[460px] mx-auto rounded-lg border border-slate-200 bg-white" />
                  ) : (
                    <iframe
                      title={previewFile.name}
                      src={previewFile.url}
                      className="w-full h-[480px] rounded-xl border border-slate-200 bg-white"
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
