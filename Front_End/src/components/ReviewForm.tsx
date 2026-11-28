import { useState } from "react";
import type { FormEvent } from "react";
import { ImagePlus, X } from "lucide-react";
import api, { errMsg, imgUrl } from "../lib/api";
import type { Review } from "../lib/types";
import { Alert, Button, Field, StarInput, Textarea } from "./ui";

// Create or edit the logged-in patient's review for one doctor
export default function ReviewForm({ doctorId, existing, onSaved }: { doctorId: string; existing?: Review | null; onSaved: (r: Review, msg: string) => void }) {
  const [rating, setRating] = useState(existing?.rating || 0);
  const [comment, setComment] = useState(existing?.comment || "");
  const [keep, setKeep] = useState<string[]>(existing?.images || []);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!rating) return setError("Please choose a star rating");
    if (comment.trim().length < 10) return setError("Please write at least 10 characters about your experience");
    const fd = new FormData();
    fd.append("doctor", doctorId);
    fd.append("rating", String(rating));
    fd.append("comment", comment.trim());
    fd.append("keepImages", JSON.stringify(keep));
    files.forEach((f) => fd.append("images", f));
    setSaving(true);
    try {
      const r = await api.post("/review", fd);
      setFiles([]);
      setKeep(r.data.doc.images);
      onSaved(r.data.doc, r.data.msg);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const slots = 3 - keep.length - files.length;

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Your rating" required><StarInput value={rating} onChange={setRating} /></Field>
      <Field label="Your experience" required hint={`${comment.length}/1000`}>
        <Textarea value={comment} maxLength={1000} onChange={(e) => setComment(e.target.value)} placeholder="How was the consultation? Was the doctor attentive, was the clinic clean, how long did you wait?" />
      </Field>
      <div>
        <span className="mb-1.5 block text-sm font-semibold">Photos (optional, up to 3)</span>
        <div className="flex flex-wrap gap-2">
          {keep.map((u) => (
            <Thumb key={u} src={imgUrl(u)} onRemove={() => setKeep(keep.filter((x) => x !== u))} />
          ))}
          {files.map((f, i) => (
            <Thumb key={i} src={URL.createObjectURL(f)} onRemove={() => setFiles(files.filter((_, j) => j !== i))} />
          ))}
          {slots > 0 && (
            <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-line text-xs text-muted hover:border-brand hover:text-brand">
              <ImagePlus size={20} /> Add
              <input
                type="file" accept="image/*" multiple hidden
                onChange={(e) => {
                  const picked = Array.from(e.target.files || []).filter((f) => f.size <= 5 * 1024 * 1024).slice(0, slots);
                  setFiles([...files, ...picked]);
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
      </div>
      {error && <Alert type="error">{error}</Alert>}
      <Button type="submit" loading={saving}>{existing ? "Update review" : "Publish review"}</Button>
    </form>
  );
}

function Thumb({ src, onRemove }: { src: string; onRemove: () => void }) {
  return (
    <div className="relative">
      <img src={src} alt="" className="h-20 w-20 rounded-lg object-cover" />
      <button type="button" onClick={onRemove} className="absolute -right-1.5 -top-1.5 cursor-pointer rounded-full bg-ink p-0.5 text-white" aria-label="Remove image"><X size={12} /></button>
    </div>
  );
}
