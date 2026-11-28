import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { Plus, ExternalLink, Building2, Pencil } from "lucide-react";
import api, { errMsg, getUser } from "../../lib/api";
import type { City, Clinic, Doctor } from "../../lib/types";
import AccountForm from "../../components/AccountForm";
import ClinicForm from "../../components/ClinicForm";
import { Alert, Button, Card, Field, Input, Modal, PageHeader, Select, Spinner, TagInput, Textarea, VerifiedBadge } from "../../components/ui";

const SPECS = ["General Physician", "Pediatrician", "Cardiologist", "Dermatologist", "Dentist", "Gynecologist", "Orthopedic Surgeon", "ENT Specialist", "Psychiatrist", "Ophthalmologist"];
const LANGS = ["English", "Hindi", "Punjabi", "Bengali", "Tamil", "Telugu", "Marathi", "Urdu"];

export default function DoctorProfile() {
  const me = getUser()!;
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [f, setF] = useState({ license_no: "", years_experience: "0", consultation_fee: "0", bio: "", clinic: "" });
  const [specs, setSpecs] = useState<string[]>([]);
  const [langs, setLangs] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState<"new" | "edit" | null>(null);

  const loadClinics = () => api.get("/clinic").then((r) => setClinics(r.data.docs));

  useEffect(() => {
    Promise.all([api.get("/doctor/profile"), loadClinics(), api.get("/city").then((r) => setCities(r.data.docs))])
      .then(([r]) => {
        const d: Doctor = r.data.doc;
        setDoctor(d);
        setF({
          license_no: d.license_no, years_experience: String(d.years_experience), consultation_fee: String(d.consultation_fee),
          bio: d.bio, clinic: d.clinic?._id || "",
        });
        setSpecs(d.specializations);
        setLangs(d.languages);
      })
      .finally(() => setLoading(false));
  }, []);

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!f.clinic) return setMsg({ type: "error", text: "Please select the clinic you work at (or add it)" });
    if (!specs.length) return setMsg({ type: "error", text: "Add at least one specialization" });
    if (f.license_no && !/^[A-Za-z0-9\-/]{5,20}$/.test(f.license_no)) return setMsg({ type: "error", text: "License number must be 5-20 letters/digits" });
    const exp = Number(f.years_experience);
    if (isNaN(exp) || exp < 0 || exp > 70) return setMsg({ type: "error", text: "Experience must be between 0 and 70 years" });
    setSaving(true);
    try {
      const r = await api.put("/doctor/profile", {
        ...f, years_experience: exp, consultation_fee: Number(f.consultation_fee) || 0, specializations: specs, languages: langs,
      });
      setDoctor(r.data.doc);
      setMsg({ type: "success", text: r.data.msg + (doctor?.verified && !r.data.doc.verified ? " — license changed, awaiting re-verification" : "") });
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    } finally {
      setSaving(false);
    }
  };

  if (loading || !doctor) return <Spinner />;
  const selected = clinics.find((c) => c._id === f.clinic);
  const canEditClinic = selected && selected.created_by === me._id;

  return (
    <div>
      <PageHeader
        title="My profile"
        subtitle="This is what patients see in search results."
        action={doctor.clinic && <Link to={`/doctors/${doctor._id}`}><Button variant="outline"><ExternalLink size={16} /> View public profile</Button></Link>}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <form onSubmit={save} className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Professional details</h2>
              <VerifiedBadge verified={doctor.verified} />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="License / Reg. no." hint="Verified by admin"><Input value={f.license_no} onChange={set("license_no")} placeholder="PMC-12345" /></Field>
              <Field label="Experience (years)"><Input type="number" min={0} max={70} value={f.years_experience} onChange={set("years_experience")} /></Field>
              <Field label="Consultation fee (₹)"><Input type="number" min={0} value={f.consultation_fee} onChange={set("consultation_fee")} /></Field>
            </div>
            <Field label="Specializations" required><TagInput value={specs} onChange={setSpecs} placeholder="e.g. Cardiologist" suggestions={SPECS} /></Field>
            <Field label="Languages spoken"><TagInput value={langs} onChange={setLangs} placeholder="e.g. Hindi" suggestions={LANGS} /></Field>
            <Field label="Bio" hint={`${f.bio.length}/1500`}><Textarea maxLength={1500} value={f.bio} onChange={set("bio")} placeholder="Qualifications, areas of interest, approach to care…" /></Field>

            <div className="rounded-xl border border-line p-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-bold"><Building2 size={16} className="text-brand" /> Clinic you work at <span className="text-danger">*</span></div>
              <Select value={f.clinic} onChange={set("clinic")}>
                <option value="">Select clinic</option>
                {clinics.map((c) => <option key={c._id} value={c._id}>{c.clinic_name} — {c.city?.city_name}</option>)}
              </Select>
              {selected && <p className="mt-2 text-sm text-muted">{[selected.address.street, selected.address.city].filter(Boolean).join(", ")} · {selected.contact_no}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setModal("new")}><Plus size={15} /> My clinic isn't listed</Button>
                {canEditClinic && <Button type="button" variant="ghost" size="sm" onClick={() => setModal("edit")}><Pencil size={14} /> Edit this clinic</Button>}
              </div>
            </div>

            {msg && <Alert type={msg.type}>{msg.text}</Alert>}
            <Button type="submit" loading={saving}>Save professional details</Button>
          </form>
        </Card>

        <AccountForm />
      </div>

      <Modal open={modal !== null} onClose={() => setModal(null)} title={modal === "edit" ? "Edit clinic" : "Add your clinic"} wide>
        <ClinicForm
          key={modal || "x"}
          cities={cities}
          clinic={modal === "edit" ? selected : null}
          onSaved={async (c) => {
            await loadClinics();
            setF((p) => ({ ...p, clinic: c._id }));
            setModal(null);
            setMsg({ type: "success", text: `Clinic "${c.clinic_name}" saved. Remember to save your profile.` });
          }}
        />
      </Modal>
    </div>
  );
}
