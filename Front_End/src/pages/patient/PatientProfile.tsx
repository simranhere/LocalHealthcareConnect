import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import api, { errMsg } from "../../lib/api";
import type { EmergencyContact } from "../../lib/types";
import AccountForm from "../../components/AccountForm";
import { Alert, Button, Card, Field, Input, PageHeader, Select, Spinner, TagInput, Textarea } from "../../components/ui";

const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function PatientProfile() {
  const [loading, setLoading] = useState(true);
  const [blood, setBlood] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [allergies, setAllergies] = useState<string[]>([]);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [insurance, setInsurance] = useState("");
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/patient/profile").then((r) => {
      const p = r.data.doc;
      setBlood(p.blood_group);
      setHistory(p.medical_history);
      setAllergies(p.allergies);
      setContacts(p.emergency_contacts);
      setInsurance(p.insurance_details);
    }).finally(() => setLoading(false));
  }, []);

  const setContact = (i: number, k: keyof EmergencyContact, v: string) =>
    setContacts(contacts.map((c, j) => (j === i ? { ...c, [k]: v } : c)));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const list = contacts.filter((c) => c.name.trim() || c.phone.trim());
    for (const c of list) {
      if (!c.name.trim()) return setMsg({ type: "error", text: "Each emergency contact needs a name" });
      if (!/^\d{10}$/.test(c.phone.trim())) return setMsg({ type: "error", text: `Phone for ${c.name} must be 10 digits` });
    }
    setSaving(true);
    try {
      await api.put("/patient/profile", { blood_group: blood, medical_history: history, allergies, emergency_contacts: list, insurance_details: insurance });
      setContacts(list);
      setMsg({ type: "success", text: "Medical information saved" });
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader title="My profile" subtitle="Your details are visible only to you and the platform admin." />
      <div className="grid gap-6 lg:grid-cols-2">
        <AccountForm />

        <Card>
          <form onSubmit={save} className="space-y-5">
            <h2 className="text-lg font-bold">Medical information</h2>
            <Field label="Blood group">
              <Select value={blood} onChange={(e) => setBlood(e.target.value)}>
                <option value="">Not known</option>
                {BLOOD.map((b) => <option key={b}>{b}</option>)}
              </Select>
            </Field>
            <Field label="Medical history"><TagInput value={history} onChange={setHistory} placeholder="e.g. Diabetes" suggestions={["Diabetes", "Hypertension", "Asthma", "Thyroid"]} /></Field>
            <Field label="Allergies"><TagInput value={allergies} onChange={setAllergies} placeholder="e.g. Penicillin" suggestions={["Penicillin", "Dust", "Peanuts", "Lactose"]} /></Field>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-semibold">Emergency contacts</span>
                <Button type="button" variant="ghost" size="sm" onClick={() => setContacts([...contacts, { name: "", relation: "", phone: "" }])}><Plus size={15} /> Add</Button>
              </div>
              {contacts.length === 0 && <p className="text-sm text-muted">No emergency contacts added.</p>}
              <div className="space-y-2">
                {contacts.map((c, i) => (
                  <div key={i} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2">
                    <Input placeholder="Name" value={c.name} onChange={(e) => setContact(i, "name", e.target.value)} />
                    <Input placeholder="Relation" value={c.relation} onChange={(e) => setContact(i, "relation", e.target.value)} />
                    <Input placeholder="Phone" maxLength={10} value={c.phone} onChange={(e) => setContact(i, "phone", e.target.value)} />
                    <button type="button" onClick={() => setContacts(contacts.filter((_, j) => j !== i))} className="cursor-pointer px-1 text-muted hover:text-danger" aria-label="Remove contact"><Trash2 size={17} /></button>
                  </div>
                ))}
              </div>
            </div>

            <Field label="Insurance details"><Textarea rows={2} value={insurance} onChange={(e) => setInsurance(e.target.value)} placeholder="Provider, policy name" /></Field>
            {msg && <Alert type={msg.type}>{msg.text}</Alert>}
            <Button type="submit" loading={saving}>Save medical information</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
