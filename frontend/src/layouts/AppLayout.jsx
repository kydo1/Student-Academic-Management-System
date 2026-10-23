import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LuChevronDown, LuGraduationCap, LuKeyRound, LuLogOut, LuMenu, LuUserRound, LuX } from 'react-icons/lu';
import { useAuth } from '../context/AuthContext';
import { semestersApi } from '../api/semesters.api';
import { ROLE_LABELS } from '../utils/constants';
import { MENU_BY_ROLE } from './menuConfig';

const initialsOf = (name) =>
  (name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

const Brand = () => (
  <Link to="/" className="flex h-16 shrink-0 items-center gap-3 px-5">
    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-700 text-white">
      <LuGraduationCap className="h-5 w-5" />
    </span>
    <span className="leading-tight">
      <span className="block text-base font-bold text-white">SAMS</span>
      <span className="block text-xs text-slate-400">Cổng thông tin học vụ</span>
    </span>
  </Link>
);

const SidebarNav = ({ menu, onNavigate }) => (
  <nav className="flex-1 overflow-y-auto px-3 pb-4">
    {menu.map((item, index) =>
      item.section ? (
        <p key={`section-${index}`} className="px-3 pb-2 pt-6 text-xs font-medium text-slate-500">
          {item.section}
        </p>
      ) : (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
              isActive ? 'bg-primary-700 font-medium text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`
          }
        >
          <item.icon className="h-[18px] w-[18px] shrink-0" />
          {item.label}
        </NavLink>
      ),
    )}
  </nav>
);

const SidebarUser = ({ user, onLogout }) => (
  <div className="flex items-center gap-3 border-t border-white/10 px-4 py-4">
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-700 text-sm font-semibold text-white">
      {initialsOf(user?.displayName)}
    </span>
    <div className="min-w-0 flex-1 leading-tight">
      <p className="truncate text-sm font-medium text-white">{user?.displayName}</p>
      <p className="truncate text-xs text-slate-400">{user?.email}</p>
    </div>
    <button type="button" onClick={onLogout} title="Đăng xuất" aria-label="Đăng xuất" className="rounded-md p-2 text-slate-400 hover:bg-white/5 hover:text-white">
      <LuLogOut className="h-4 w-4" />
    </button>
  </div>
);

const SemesterChip = ({ semester }) => {
  if (!semester) return null;
  const active = semester.status === 'ACTIVE';
  return (
    <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-600 md:flex">
      <span className={`h-2 w-2 rounded-full ${active ? 'bg-emerald-500' : 'bg-amber-500'}`} />
      <span className="font-medium text-slate-800">{semester.name}</span>
      <span className="text-slate-400">năm học {semester.academicYear}</span>
    </div>
  );
};

const UserMenu = ({ user, onLogout }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-3 rounded-lg py-1.5 pl-1.5 pr-2 hover:bg-slate-100"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-50 text-sm font-semibold text-primary-700">
          {initialsOf(user?.displayName)}
        </span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-sm font-medium text-slate-900">{user?.displayName}</span>
          <span className="block text-xs text-slate-500">{ROLE_LABELS[user?.role]}</span>
        </span>
        <LuChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-2 w-56 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="truncate text-sm font-medium text-slate-900">{user?.displayName}</p>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
          </div>
          <Link role="menuitem" to="/ho-so" onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
            <LuUserRound className="h-4 w-4 text-slate-400" /> Hồ sơ cá nhân
          </Link>
          <Link role="menuitem" to="/doi-mat-khau" onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
            <LuKeyRound className="h-4 w-4 text-slate-400" /> Đổi mật khẩu
          </Link>
          <button role="menuitem" type="button" onClick={onLogout} className="flex w-full items-center gap-3 border-t border-slate-100 px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50">
            <LuLogOut className="h-4 w-4" /> Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
};

const findCurrentLabel = (menu, pathname) => {
  const items = menu.filter((item) => item.to);
  const exact = items.find((item) => item.to === pathname);
  if (exact) return exact.label;
  const prefix = items.filter((item) => !item.end && pathname.startsWith(`${item.to}/`)).sort((a, b) => b.to.length - a.to.length)[0];
  if (prefix) return prefix.label;
  if (pathname === '/ho-so') return 'Hồ sơ cá nhân';
  if (pathname === '/doi-mat-khau') return 'Đổi mật khẩu';
  return '';
};

const AppLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [semester, setSemester] = useState(null);
  const menu = MENU_BY_ROLE[user?.role] || [];
  const currentLabel = findCurrentLabel(menu, location.pathname);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    semestersApi.current().then(setSemester).catch(() => setSemester(null));
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-navy-900 lg:flex">
        <Brand />
        <SidebarNav menu={menu} />
        <SidebarUser user={user} onLogout={handleLogout} />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setDrawerOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-navy-900">
            <div className="flex items-center justify-between pr-3">
              <Brand />
              <button type="button" aria-label="Đóng menu" onClick={() => setDrawerOpen(false)} className="rounded-lg p-2 text-slate-300 hover:bg-white/5">
                <LuX className="h-5 w-5" />
              </button>
            </div>
            <SidebarNav menu={menu} onNavigate={() => setDrawerOpen(false)} />
            <SidebarUser user={user} onLogout={handleLogout} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" aria-label="Mở menu" onClick={() => setDrawerOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden">
              <LuMenu className="h-5 w-5" />
            </button>
            <p className="truncate text-sm text-slate-500">
              <span className="hidden sm:inline">{ROLE_LABELS[user?.role]}</span>
              {currentLabel && (
                <>
                  <span className="mx-2 hidden text-slate-300 sm:inline">/</span>
                  <span className="font-medium text-slate-900">{currentLabel}</span>
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <SemesterChip semester={semester} />
            <UserMenu user={user} onLogout={handleLogout} />
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
