import { useState } from "react";
import type { FormEvent } from "react";
import api, { errMsg } from "../lib/api";
import type { City, Clinic } from "../lib/types";
import { Alert, Button, Field, Input, Select, TagInput, Textarea } from "./ui";

// Create / edit a CLINIC (LOCATED_IN a CITY)
export default function ClinicForm({ cities, clinic, onSaved }: { cities: City[]; clinic?: Clinic | null; onSaved: (c: Clinic) => void }) {
  const [f, setF] = useState({
    clinic_name: clinic?.clinic_name || "",
    contact_no: clinic?.contact_no || "",
    city: clinic?.city?._id || "",
    street: clinic?.address?.street || "",
    pincode: clinic?.address?.pincode || "",
    description: clinic?.description || "",
  });
  const [emails, setEmails] = useState<string[]>(clinic?.email || []);
  const [services, setServices] = useState<string[]>(clinic?.services || []);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!f.clinic_name.trim()) return setError("Clinic name is required");
    if (!/^\d{10,11}$/.test(f.contact_no)) return setError("Contact number must be 10-11 digits");
    if (!f.city) return setError("Please select the city");
    if (f.pincode && !/^\d{6}$/.test(f.pincode)) return setError("Pincode must be 6 digits");
    const bad = emails.find((m) => !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m));
    if (bad) return setError(`Invalid email: ${bad}`);

    setSaving(true);
    try {
      const body = { ...f, email: emails, services };
      const r = clinic ? await api.put(`/clinic/${clinic._id}`, body) : await api.post("/clinic", body);
      onSaved(r.data.doc);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Clinic name" required><Input value={f.clinic_name} onChange={set("clinic_name")} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Contact number" required><Input value={f.contact_no} maxLength={11} onChange={set("contact_no")} /></Field>
        <Field label="City" required>
          <Select value={f.city} onChange={set("city")}>
            <option value="">Select city</option>
            {cities.map((c) => <option key={c._id} value={c._id}>{c.city_name}, {c.state}</option>)}
          </Select>
        </Field>
        <Field label="Street / area"><Input value={f.street} onChange={set("street")} /></Field>
        <Field label="Pincode"><Input value={f.pincode} maxLength={6} onChange={set("pincode")} /></Field>
      </div>
      <Field label="Email addresses"><TagInput value={emails} onChange={setEmails} placeholder="info@clinic.com" /></Field>
      <Field label="Services"><TagInput value={services} onChange={setServices} placeholder="e.g. X-Ray" suggestions={["General Medicine", "Diagnostics", "Pharmacy", "Vaccination", "Physiotherapy"]} /></Field>
      <Field label="Description"><Textarea rows={3} value={f.description} onChange={set("description")} /></Field>
      {error && <Alert type="error">{error}</Alert>}
      <Button type="submit" loading={saving} className="w-full">{clinic ? "Save clinic" : "Add clinic"}</Button>
    </form>
  );
}
