import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { UserRound, Stethoscope, Eye, EyeOff } from "lucide-react";
import api, { errMsg, saveSession, homeFor } from "../lib/api";
import { Alert, Button, Field, Input } from "../components/ui";
import AuthShell from "./AuthShell";

type Form = { name: string; email: string; phone: string; password: string; confirm: string };

export default function Signup() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [role, setRole] = useState<"Patient" | "Doctor">(params.get("role") === "Doctor" ? "Doctor" : "Patient");
  const [form, setForm] = useState<Form>({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<Partial<Form>>({});
  const [show, setShow] = useState(false);
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (k: keyof Form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const validate = (): Partial<Form> => {
    const e: Partial<Form> = {};
    if (form.name.trim().length < 3) e.name = "Enter your full name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email)) e.email = "Enter a valid email address";
    if (!/^[6-9]\d{9}$/.test(form.phone)) e.phone = "Enter a valid 10-digit mobile number";
    if (form.password.length < 8) e.password = "Minimum 8 characters";
    else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) e.password = "Use letters and at least one number";
    if (form.confirm !== form.password) e.confirm = "Passwords do not match";
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    setServerError("");
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      const name = role === "Doctor" && !/^dr\.?\s/i.test(form.name.trim()) ? "Dr. " + form.name.trim() : form.name.trim();
      const r = await api.post("/user/signup", { name, email: form.email.trim(), phone: form.phone, password: form.password, role });
      saveSession(r.data.token, r.data.doc);
      // send new users straight to complete their profile
      navigate(role === "Doctor" ? "/doctor/profile" : homeFor(role), { replace: true });
    } catch (err) {
      setServerError(errMsg(err));
    } finally {
      setLoading(false);
    }
  };

  const roleBtn = (r: "Patient" | "Doctor", icon: React.ReactNode, sub: string) => (
    <button
      type="button"
      onClick={() => setRole(r)}
      className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 text-left transition ${role === r ? "border-brand bg-brand-soft" : "border-line hover:border-[#bcd]"}`}
    >
      <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${role === r ? "bg-brand text-white" : "bg-paper text-muted"}`}>{icon}</span>
      <span><span className="block font-bold">{r}</span><span className="block text-xs text-muted">{sub}</span></span>
    </button>
  );

  return (
    <AuthShell title="Create your account" subtitle="Choose how you will use Local Healthcare Connect.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-3">
          {roleBtn("Patient", <UserRound size={18} />, "Find & review doctors")}
          {roleBtn("Doctor", <Stethoscope size={18} />, "List your practice")}
        </div>
        <Field label="Full name" error={errors.name}><Input value={form.name} onChange={set("name")} placeholder={role === "Doctor" ? "Dr. Anjali Sharma" : "Prabhsimran Singh"} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" error={errors.email}><Input type="email" value={form.email} onChange={set("email")} placeholder="you@example.com" /></Field>
          <Field label="Mobile" error={errors.phone}><Input value={form.phone} onChange={set("phone")} maxLength={10} placeholder="9876543210" /></Field>
        </div>
        <Field label="Password" error={errors.password}>
          <div className="relative">
            <Input type={show ? "text" : "password"} value={form.password} onChange={set("password")} className="pr-11" />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted" aria-label="Toggle password">
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </Field>
        <Field label="Confirm password" error={errors.confirm}><Input type={show ? "text" : "password"} value={form.confirm} onChange={set("confirm")} /></Field>
        {serverError && <Alert type="error">{serverError}</Alert>}
        <Button type="submit" loading={loading} className="w-full">Create {role.toLowerCase()} account</Button>
        <p className="text-center text-xs text-muted">Admin accounts are created by the platform administrator.</p>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Already registered? <Link to="/login" className="font-semibold text-brand hover:underline">Log in</Link>
      </p>
    </AuthShell>
  );
}
