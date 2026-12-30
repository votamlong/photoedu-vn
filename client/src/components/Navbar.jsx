import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Brush,
  FolderOpen,
  Users,
  Award,
  LogIn,
  LogOut,
  Menu,
  X,
  KeyRound,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import ChangePasswordModal from './ChangePasswordModal.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [changePwdOpen, setChangePwdOpen] = useState(false);
  const [dbMode, setDbMode] = useState(null);

  useEffect(() => {
    api.getHealth().then((h) => setDbMode(h?.mode || null)).catch(() => {});
  }, []);

  const navClass = ({ isActive }) =>
    `flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#001E36] text-[#31A8FF] shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#001E36] text-[#31A8FF] font-display font-bold text-lg shadow-sm border border-[#31A8FF]/40">
              Ps
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-display text-lg font-bold text-slate-900 tracking-tight">
                  PhotoEdu <span className="text-[#185ABD]">VN</span>
                </span>
                {dbMode && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      dbMode === 'github-db' || dbMode === 'cloudflare-d1'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {dbMode === 'github-db' ? 'Live Cloud' : dbMode === 'cloudflare-d1' ? 'D1 Live' : 'Offline/Local'}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 leading-none">
                Photoshop THCS (Lớp 6–9) • Lý thuyết A–Z &amp; Studio Chấm Tự Động
              </p>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            <NavLink to="/ly-thuyet" className={navClass}>
              <BookOpen className="h-4 w-4" /> Lý thuyết A–Z
            </NavLink>
            <NavLink to="/thuc-hanh" className={navClass}>
              <Brush className="h-4 w-4" /> Thực hành Studio
            </NavLink>
            <NavLink to="/hoc-lieu" className={navClass}>
              <FolderOpen className="h-4 w-4" /> Kho học liệu (8)
            </NavLink>
            {user?.role === 'teacher' && (
              <NavLink to="/giao-vien" className={navClass}>
                <Users className="h-4 w-4" /> Quản lý Giáo viên &amp; AI
              </NavLink>
            )}
          </nav>

          <div className="hidden lg:flex items-center gap-2">
            {user ? (
              <>
                <Link
                  to="/ho-so"
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 hover:bg-slate-100"
                >
                  <Award className="h-4 w-4 text-[#FFAB19]" />
                  <div className="text-left">
                    <div className="text-xs font-bold text-slate-800">{user.fullName}</div>
                    <div className="text-[11px] text-slate-500">
                      {user.role === 'teacher' ? 'Giáo viên' : `Lớp ${user.className} • ${user.xp} XP`}
                    </div>
                  </div>
                </Link>
                <button
                  onClick={() => setChangePwdOpen(true)}
                  title="Đổi mật khẩu"
                  className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                >
                  <KeyRound className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  title="Đăng xuất"
                  className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-red-50 hover:text-red-600"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <Link
                to="/dang-nhap"
                className="flex items-center gap-1.5 rounded-xl bg-[#185ABD] px-4 py-2 text-sm font-semibold text-white hover:bg-[#13489B]"
              >
                <LogIn className="h-4 w-4" /> Đăng nhập / Đăng ký
              </Link>
            )}
          </div>

          <button
            onClick={() => setOpen((v) => !v)}
            className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-600"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {open && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 space-y-2 lg:hidden">
            <NavLink to="/ly-thuyet" onClick={() => setOpen(false)} className={navClass}>
              <BookOpen className="h-4 w-4" /> Lý thuyết A–Z
            </NavLink>
            <NavLink to="/thuc-hanh" onClick={() => setOpen(false)} className={navClass}>
              <Brush className="h-4 w-4" /> Thực hành Studio
            </NavLink>
            <NavLink to="/hoc-lieu" onClick={() => setOpen(false)} className={navClass}>
              <FolderOpen className="h-4 w-4" /> Kho học liệu (8 thư mục)
            </NavLink>
            {user?.role === 'teacher' && (
              <NavLink to="/giao-vien" onClick={() => setOpen(false)} className={navClass}>
                <Sparkles className="h-4 w-4" /> Quản lý Giáo viên &amp; AI
              </NavLink>
            )}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
              {user ? (
                <>
                  <Link to="/ho-so" onClick={() => setOpen(false)} className="text-sm font-bold text-[#185ABD]">
                    {user.fullName} ({user.xp} XP)
                  </Link>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setOpen(false);
                        setChangePwdOpen(true);
                      }}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold"
                    >
                      Đổi MK
                    </button>
                    <button
                      onClick={() => {
                        logout();
                        setOpen(false);
                        navigate('/');
                      }}
                      className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600"
                    >
                      Đăng xuất
                    </button>
                  </div>
                </>
              ) : (
                <Link
                  to="/dang-nhap"
                  onClick={() => setOpen(false)}
                  className="w-full text-center rounded-xl bg-[#185ABD] px-4 py-2 text-sm font-semibold text-white"
                >
                  Đăng nhập / Đăng ký
                </Link>
              )}
            </div>
          </div>
        )}
      </header>
      <ChangePasswordModal isOpen={changePwdOpen} onClose={() => setChangePwdOpen(false)} />
    </>
  );
}
