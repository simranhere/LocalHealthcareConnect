import { useState } from "react";
import { ThumbsUp, Trash2 } from "lucide-react";
import api, { errMsg, formatDate, getUser, imgUrl } from "../lib/api";
import type { Review } from "../lib/types";
import { Avatar, Stars } from "./ui";

export default function ReviewItem({ r, onDeleted, onError }: { r: Review; onDeleted?: () => void; onError?: (m: string) => void }) {
  const me = getUser();
  const [count, setCount] = useState(r.helpful_count ?? r.helpful_by.length);
  const [mine, setMine] = useState(me ? r.helpful_by.includes(me._id) : false);
  const [zoom, setZoom] = useState("");
  const isAuthor = !!me && r.patient?.user?._id === me._id;

  const toggle = async () => {
    if (!me) return onError?.("Log in to mark reviews as helpful");
    try {
      const res = await api.post(`/review/${r._id}/helpful`);
      setCount(res.data.helpful_count);
      setMine(res.data.helpful);
    } catch (e) {
      onError?.(errMsg(e));
    }
  };

  const del = async () => {
    if (!window.confirm("Delete this review permanently?")) return;
    try {
      await api.delete(`/review/${r._id}`);
      onDeleted?.();
    } catch (e) {
      onError?.(errMsg(e));
    }
  };

  return (
    <div className="border-b border-line py-5 last:border-0">
      <div className="flex items-start gap-3">
        <Avatar src={r.patient?.user?.profile_pic} name={r.patient?.user?.name || "Patient"} size={40} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-bold">{r.patient?.user?.name || "Former patient"} {isAuthor && <span className="text-xs font-semibold text-brand">(you)</span>}</p>
              <div className="flex items-center gap-2 text-sm text-muted"><Stars value={r.rating} size={14} /> {formatDate(r.created_at)}</div>
            </div>
          </div>
          <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-[#2c3e52]">{r.comment}</p>
          {r.images.length > 0 && (
            <div className="mt-3 flex gap-2">
              {r.images.map((src) => (
                <button key={src} onClick={() => setZoom(src)} className="cursor-zoom-in">
                  <img src={imgUrl(src)} alt="Review attachment" className="h-20 w-20 rounded-lg object-cover" />
                </button>
              ))}
            </div>
          )}
          <div className="mt-3 flex items-center gap-4 text-sm">
            {!isAuthor && (
              <button onClick={toggle} className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 font-semibold ${mine ? "bg-brand-soft text-brand-dark" : "text-muted hover:bg-paper"}`}>
                <ThumbsUp size={15} className={mine ? "fill-current" : ""} /> Helpful {count > 0 && `(${count})`}
              </button>
            )}
            {isAuthor && count > 0 && <span className="text-muted">{count} found this helpful</span>}
            {(isAuthor || me?.role === "Admin") && (
              <button onClick={del} className="inline-flex cursor-pointer items-center gap-1 text-muted hover:text-danger"><Trash2 size={14} /> Delete</button>
            )}
          </div>
        </div>
      </div>
      {zoom && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-6" onClick={() => setZoom("")}>
          <img src={imgUrl(zoom)} alt="" className="max-h-full max-w-full rounded-xl" />
        </div>
      )}
    </div>
  );
}
