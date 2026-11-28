import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, X, LogOut, LayoutDashboard, UserRound, Search, Star, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { getUser, clearSession, homeFor } from "../lib/api";
import { Avatar } from "./ui";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg width="34" height="34" viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="9" fill="#0E8C7E" />
        <path d="M13 7h6v6h6v6h-6v6h-6v-6H7v-6h6z" fill="#fff" />
      </svg>
      <span className={`leading-tight ${light ? "text-white" : "text-ink"}`}>
        <span className="block text-[15px] font-extrabold tracking-tight">Local Healthcare</span>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Connect</span>
      </span>
    </span>
  );
}

export default function Navbar() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(getUser());

  useEffect(() => {
    const f = () => setUser(getUser());
    window.addEventListener("user-updated", f);
    return () => window.removeEventListener("user-updated", f);
  }, []);

  const logout = () => {
    clearSession();
    navigate("/login");
  };

  let links: { to: string; label: string; icon: ReactNode }[] = [{ to: "/doctors", label: "Find Doctors", icon: <Search size={16} /> }];
  if (user?.role === "Patient")
    links = [
      { to: "/patient/dashboard", label: "Dashboard", icon: <LayoutDashboard size={16} /> },
      { to: "/doctors", label: "Find Doctors", icon: <Search size={16} /> },
      { to: "/patient/reviews", label: "My Reviews", icon: <Star size={16} /> },
      { to: "/patient/profile", label: "My Profile", icon: <UserRound size={16} /> },
    ];
  if (user?.role === "Doctor")
    links = [
      { to: "/doctor/dashboard", label: "Dashboard", icon: <LayoutDashboard size={16} /> },
      { to: "/doctor/profile", label: "My Profile", icon: <UserRound size={16} /> },
      { to: "/doctors", label: "Directory", icon: <Search size={16} /> },
    ];
  if (user?.role === "Admin")
    links = [
      { to: "/admin", label: "Admin Panel", icon: <ShieldCheck size={16} /> },
      { to: "/doctors", label: "Directory", icon: <Search size={16} /> },
    ];

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${isActive ? "bg-brand-soft text-brand-dark" : "text-muted hover:text-ink"}`;

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to={user ? homeFor(user.role) : "/"}><Logo /></Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end className={linkCls}>{l.icon}{l.label}</NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <div className="flex items-center gap-2">
                <Avatar src={user.profile_pic} name={user.name} size={34} />
                <div className="leading-tight">
                  <div className="max-w-[140px] truncate text-sm font-bold">{user.name}</div>
                  <div className="text-xs text-muted">{user.role}</div>
                </div>
              </div>
              <button onClick={logout} className="cursor-pointer rounded-lg p-2 text-muted hover:bg-[#fdecea] hover:text-danger" title="Log out" aria-label="Log out">
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm font-semibold text-muted hover:text-ink">Log in</Link>
              <Link to="/signup" className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">Sign up</Link>
            </>
          )}
        </div>

        <button className="cursor-pointer md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>

      {open && (
        <div className="border-t border-line bg-white px-4 py-3 md:hidden">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end className={linkCls} onClick={() => setOpen(false)}>{l.icon}{l.label}</NavLink>
          ))}
          <div className="mt-2 border-t border-line pt-2">
            {user ? (
              <button onClick={logout} className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-sm font-semibold text-danger"><LogOut size={16} /> Log out</button>
            ) : (
              <div className="flex gap-3 px-3 py-2">
                <Link to="/login" className="font-semibold text-ink">Log in</Link>
                <Link to="/signup" className="font-semibold text-brand">Sign up</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
