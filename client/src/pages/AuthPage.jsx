import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, UserPlus, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { GRADES } from '@shared/constants.js';

export default function AuthPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [grade, setGrade] = useState(7);
  const [className, setClassName] = useState('7A1');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const u =
        mode === 'login'
          ? await login(username, password)
          : await register({ username, password, fullName, grade: Number(grade), className });
      navigate(u.role === 'teacher' ? '/giao-vien' : '/thuc-hanh');
    } catch (error) {
      setErr(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function quickLogin(u, p) {
    setErr('');
    setLoading(true);
    try {
      const logged = await login(u, p);
      navigate(logged.role === 'teacher' ? '/giao-vien' : '/thuc-hanh');
    } catch (error) {
      setErr(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-md space-y-5">
        <div className="text-center space-y-1">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#001E36] text-[#31A8FF] font-display text-xl font-bold">
            Ps
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {mode === 'login' ? 'Đăng nhập PhotoEdu VN' : 'Đăng ký Tài khoản Học sinh'}
          </h1>
          <p className="text-xs text-slate-500">Lưu tiến độ bài học, điểm tự chấm &amp; huy hiệu thiết kế</p>
        </div>

        <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErr('');
            }}
            className={`rounded-lg py-2 ${mode === 'login' ? 'bg-white text-[#185ABD] shadow-sm' : 'text-slate-600'}`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErr('');
            }}
            className={`rounded-lg py-2 ${mode === 'register' ? 'bg-white text-[#185ABD] shadow-sm' : 'text-slate-600'}`}
          >
            Đăng ký Học sinh
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Họ và tên học sinh</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Minh Quân"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Khối lớp</label>
                  <select
                    value={grade}
                    onChange={(e) => {
                      const g = Number(e.target.value);
                      setGrade(g);
                      setClassName(`${g}A1`);
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    {GRADES.map((g) => (
                      <option key={g} value={g}>Khối {g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Tên lớp</label>
                  <input
                    required
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    placeholder="7A1"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Tên đăng nhập</label>
            <input
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="hocsinh hoặc giaovien"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Mật khẩu</label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {err && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" /> {err}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#185ABD] py-2.5 text-sm font-bold text-white hover:bg-[#13489B] disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {mode === 'login' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {loading ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản Học sinh'}
          </button>
        </form>

        <div className="border-t border-slate-200 pt-4 space-y-2">
          <div className="text-center text-[11px] font-semibold text-slate-500">Đăng nhập nhanh tài khoản mẫu (mật khẩu 123456):</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => quickLogin('hocsinh', '123456')}
              className="rounded-xl border border-blue-200 bg-blue-50 py-2 text-xs font-bold text-[#185ABD] hover:bg-blue-100"
            >
              Học sinh mẫu (7A1)
            </button>
            <button
              type="button"
              onClick={() => quickLogin('giaovien', '123456')}
              className="rounded-xl border border-purple-200 bg-purple-50 py-2 text-xs font-bold text-[#7C3AED] hover:bg-purple-100"
            >
              Giáo viên Quản trị
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
