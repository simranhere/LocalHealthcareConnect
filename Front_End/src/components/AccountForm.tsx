// Edits the common USER attributes (name, phone, gender, dob, address, profile_pic) + password
import { useState } from "react";
import type { FormEvent } from "react";
import { Camera, KeyRound } from "lucide-react";
import api, { errMsg, getUser, updateStoredUser } from "../lib/api";
import type { User } from "../lib/types";
import { Avatar, Button, Card, Field, Input, Select, Alert, Modal } from "./ui";

export default function AccountForm({ onSaved }: { onSaved?: (u: User) => void }) {
  const u = getUser()!;
  const [form, setForm] = useState({
    name: u.name || "",
    phone: u.phone || "",
    gender: u.gender || "",
    date_of_birth: u.date_of_birth ? u.date_of_birth.slice(0, 10) : "",
    street: u.address?.street || "",
    city: u.address?.city || "",
    state: u.address?.state || "",
    pincode: u.address?.pincode || "",
  });
  const [pic, setPic] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!form.name.trim()) return setMsg({ type: "error", text: "Name is required" });
    if (form.phone && !/^[6-9]\d{9}$/.test(form.phone)) return setMsg({ type: "error", text: "Enter a valid 10-digit mobile number" });
    if (form.pincode && !/^\d{6}$/.test(form.pincode)) return setMsg({ type: "error", text: "Pincode must be 6 digits" });

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (pic) fd.append("profile_pic", pic);
    setSaving(true);
    try {
      const r = await api.put("/user/account", fd);
      updateStoredUser(r.data.doc);
      setMsg({ type: "success", text: "Personal details saved" });
      setPic(null);
      onSaved?.(r.data.doc);
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <form onSubmit={submit} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Personal details</h2>
          <Button type="button" variant="outline" size="sm" onClick={() => setPwOpen(true)}><KeyRound size={15} /> Change password</Button>
        </div>

        <div className="flex items-center gap-4">
          {preview ? <img src={preview} alt="" className="h-20 w-20 rounded-full object-cover" /> : <Avatar src={u.profile_pic} name={u.name} size={80} />}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm font-semibold hover:border-brand hover:text-brand">
            <Camera size={16} /> {u.profile_pic || preview ? "Change photo" : "Upload photo"}
            <input
              type="file" accept="image/*" hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (f.size > 5 * 1024 * 1024) return setMsg({ type: "error", text: "Image must be under 5 MB" });
                setPic(f);
                setPreview(URL.createObjectURL(f));
              }}
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" required><Input value={form.name} onChange={set("name")} /></Field>
          <Field label="Email"><Input value={u.email} disabled className="bg-paper" /></Field>
          <Field label="Phone"><Input value={form.phone} onChange={set("phone")} placeholder="10-digit mobile" maxLength={10} /></Field>
          <Field label="Gender">
            <Select value={form.gender} onChange={set("gender")}>
              <option value="">Prefer not to say</option><option>Male</option><option>Female</option><option>Other</option>
            </Select>
          </Field>
          <Field label="Date of birth" hint={u.age != null ? `Age: ${u.age} years` : undefined}>
            <Input type="date" value={form.date_of_birth} max={new Date().toISOString().slice(0, 10)} onChange={set("date_of_birth")} />
          </Field>
          <Field label="Pincode"><Input value={form.pincode} onChange={set("pincode")} maxLength={6} /></Field>
          <div className="sm:col-span-2"><Field label="Street"><Input value={form.street} onChange={set("street")} /></Field></div>
          <Field label="City"><Input value={form.city} onChange={set("city")} /></Field>
          <Field label="State"><Input value={form.state} onChange={set("state")} /></Field>
        </div>

        {msg && <Alert type={msg.type}>{msg.text}</Alert>}
        <Button type="submit" loading={saving}>Save personal details</Button>
      </form>
      <PasswordModal open={pwOpen} onClose={() => setPwOpen(false)} />
    </Card>
  );
}

function PasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [oldPassword, setOld] = useState("");
  const [newPassword, setNew] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) return setMsg({ type: "error", text: "New password must be at least 8 characters" });
    if (newPassword !== confirm) return setMsg({ type: "error", text: "Passwords do not match" });
    setSaving(true);
    try {
      await api.put("/user/change-password", { oldPassword, newPassword });
      setMsg({ type: "success", text: "Password changed" });
      setOld(""); setNew(""); setConfirm("");
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Change password">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Current password"><Input type="password" value={oldPassword} onChange={(e) => setOld(e.target.value)} /></Field>
        <Field label="New password"><Input type="password" value={newPassword} onChange={(e) => setNew(e.target.value)} /></Field>
        <Field label="Confirm new password"><Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
        {msg && <Alert type={msg.type}>{msg.text}</Alert>}
        <Button type="submit" loading={saving} className="w-full">Update password</Button>
      </form>
    </Modal>
  );
}
