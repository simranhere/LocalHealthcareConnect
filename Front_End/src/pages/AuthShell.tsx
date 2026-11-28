import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Star, MapPin } from "lucide-react";
import { Logo } from "../components/Navbar";

// Two-column layout shared by Login and Signup
export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-ink p-10 text-white lg:flex">
        <div className="pointer-events-none absolute -bottom-32 -right-32 h-[28rem] w-[28rem] rounded-full bg-brand/30 blur-3xl" />
        <Link to="/"><Logo light /></Link>
        <div className="relative">
          <h2 className="text-4xl font-extrabold leading-tight">Better access.<br />Local care.<br />Healthier communities.</h2>
          <ul className="mt-8 space-y-3 text-[#c6d2de]">
            <li className="flex items-center gap-3"><MapPin size={18} className="text-[#5fd3c3]" /> Doctors and clinics in your city</li>
            <li className="flex items-center gap-3"><ShieldCheck size={18} className="text-[#5fd3c3]" /> Licenses verified by admins</li>
            <li className="flex items-center gap-3"><Star size={18} className="text-[#5fd3c3]" /> Honest reviews from patients</li>
          </ul>
        </div>
        <p className="relative text-sm text-[#8fa1b4]">Local Healthcare Connect Platform</p>
      </div>
      <div className="flex items-center justify-center bg-white px-5 py-12">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 inline-block lg:hidden"><Logo /></Link>
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
