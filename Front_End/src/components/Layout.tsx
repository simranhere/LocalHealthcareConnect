import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import Navbar from "./Navbar";
import { getUser } from "../lib/api";
import type { Role } from "../lib/types";

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t border-line bg-white py-6 text-center text-sm text-muted">
        Better Access &nbsp;|&nbsp; Local Care &nbsp;|&nbsp; Healthier Communities
      </footer>
    </div>
  );
}

export function ProtectedRoute({ role, children }: { role?: Role; children: ReactNode }) {
  const user = getUser();
  const token = localStorage.getItem("token");
  if (!user || !token) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return <>{children}</>;
}
