import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, Stethoscope, ChevronLeft, ChevronRight, X } from "lucide-react";
import api, { errMsg } from "../lib/api";
import type { City, Doctor } from "../lib/types";
import DoctorCard from "../components/DoctorCard";
import { Empty, PageHeader, Select, Spinner, Alert } from "../components/ui";

export default function FindDoctors() {
  const [params, setParams] = useSearchParams();
  const [cities, setCities] = useState<City[]>([]);
  const [specs, setSpecs] = useState<string[]>([]);
  const [langs, setLangs] = useState<string[]>([]);
  const [docs, setDocs] = useState<Doctor[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [qText, setQText] = useState(params.get("q") || "");

  const filters = {
    q: params.get("q") || "",
    city: params.get("city") || "",
    specialization: params.get("specialization") || "",
    language: params.get("language") || "",
    verified: params.get("verified") || "",
    sort: params.get("sort") || "rating",
    page: params.get("page") || "1",
  };

  useEffect(() => {
    api.get("/doctor/filters").then((r) => {
      setCities(r.data.cities);
      setSpecs(r.data.specializations);
      setLangs(r.data.languages);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    setError("");
    api.get("/doctor/search", { params: { ...filters, limit: 9 } })
      .then((r) => { setDocs(r.data.docs); setTotal(r.data.total); setTotalPages(r.data.totalPages || 1); })
      .catch((e) => setError(errMsg(e)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const update = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v); else p.delete(k);
    if (k !== "page") p.delete("page");
    setParams(p);
  };

  // debounce the free-text search
  useEffect(() => {
    const t = setTimeout(() => { if (qText !== filters.q) update("q", qText.trim()); }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qText]);

  const active = [filters.city, filters.specialization, filters.language, filters.verified, filters.q].filter(Boolean).length;
  const page = parseInt(filters.page);

  return (
    <div>
      <PageHeader title="Find a doctor" subtitle="Search local doctors, compare ratings and contact their clinic directly." />

      <div className="mb-6 rounded-2xl border border-line bg-white p-4">
        <div className="flex items-center gap-2 rounded-xl border border-line px-3 focus-within:border-brand">
          <Search size={18} className="text-muted" />
          <input value={qText} onChange={(e) => setQText(e.target.value)} placeholder="Search by doctor name, specialty or clinic…" className="w-full py-2.5 outline-none" />
          {qText && <button onClick={() => setQText("")} className="cursor-pointer text-muted" aria-label="Clear"><X size={16} /></button>}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Select value={filters.city} onChange={(e) => update("city", e.target.value)} aria-label="City">
            <option value="">All cities</option>
            {cities.map((c) => <option key={c._id} value={c._id}>{c.city_name}, {c.state}</option>)}
          </Select>
          <Select value={filters.specialization} onChange={(e) => update("specialization", e.target.value)} aria-label="Specialization">
            <option value="">All specializations</option>
            {specs.map((s) => <option key={s}>{s}</option>)}
          </Select>
          <Select value={filters.language} onChange={(e) => update("language", e.target.value)} aria-label="Language">
            <option value="">Any language</option>
            {langs.map((s) => <option key={s}>{s}</option>)}
          </Select>
          <Select value={filters.sort} onChange={(e) => update("sort", e.target.value)} aria-label="Sort">
            <option value="rating">Top rated</option>
            <option value="experience">Most experienced</option>
            <option value="fee_low">Fee: low to high</option>
            <option value="fee_high">Fee: high to low</option>
            <option value="newest">Newest</option>
          </Select>
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-sm font-medium">
            <input type="checkbox" checked={filters.verified === "true"} onChange={(e) => update("verified", e.target.checked ? "true" : "")} className="accent-[#0e8c7e]" />
            Verified only
          </label>
        </div>
        {active > 0 && (
          <button onClick={() => { setQText(""); setParams(new URLSearchParams()); }} className="mt-3 inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-brand">
            <SlidersHorizontal size={14} /> Clear {active} filter{active > 1 ? "s" : ""}
          </button>
        )}
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {loading ? (
        <Spinner label="Finding doctors…" />
      ) : docs.length === 0 ? (
        <Empty icon={<Stethoscope size={32} />} title="No doctors match your search" text="Try another city or specialization, or clear the filters." />
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">{total} doctor{total !== 1 ? "s" : ""} found</p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{docs.map((d) => <DoctorCard key={d._id} d={d} />)}</div>
          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button disabled={page <= 1} onClick={() => update("page", String(page - 1))} className="cursor-pointer rounded-lg border border-line bg-white p-2 disabled:opacity-40" aria-label="Previous page"><ChevronLeft size={18} /></button>
              <span className="text-sm font-semibold">Page {page} of {totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => update("page", String(page + 1))} className="cursor-pointer rounded-lg border border-line bg-white p-2 disabled:opacity-40" aria-label="Next page"><ChevronRight size={18} /></button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
