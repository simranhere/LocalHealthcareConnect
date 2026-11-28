import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MessageSquareText, Pencil, Trash2, ThumbsUp } from "lucide-react";
import api, { errMsg, formatDate, imgUrl } from "../../lib/api";
import type { Doctor, Review } from "../../lib/types";
import { Avatar, Button, Card, Empty, PageHeader, Spinner, Stars } from "../../components/ui";

import useToast from "../../components/useToast";

export default function MyReviews() {
  const [docs, setDocs] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const { toastNode, success, error } = useToast();

  const load = () => api.get("/review/mine").then((r) => setDocs(r.data.docs)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const del = async (id: string) => {
    if (!window.confirm("Delete this review permanently?")) return;
    try {
      await api.delete(`/review/${id}`);
      success("Review deleted");
      load();
    } catch (e) {
      error(errMsg(e));
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      {toastNode}
      <PageHeader title="My reviews" subtitle="Reviews you have written for doctors." action={<Link to="/doctors"><Button variant="outline">Review a doctor</Button></Link>} />
      {docs.length === 0 ? (
        <Empty icon={<MessageSquareText size={32} />} title="You haven't written any reviews" text="Visited a doctor recently? Your review helps others choose well." action={<Link to="/doctors"><Button>Find your doctor</Button></Link>} />
      ) : (
        <div className="space-y-4">
          {docs.map((r) => {
            const d = r.doctor as Doctor;
            return (
              <Card key={r._id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <Link to={`/doctors/${d?._id}`} className="flex items-center gap-3">
                    <Avatar src={d?.user?.profile_pic} name={d?.user?.name} size={44} />
                    <div>
                      <p className="font-bold hover:text-brand">{d?.user?.name || "Doctor removed"}</p>
                      <p className="text-sm text-muted">{d?.clinic?.clinic_name}</p>
                    </div>
                  </Link>
                  <div className="flex gap-2">
                    <Link to={`/doctors/${d?._id}`}><Button variant="outline" size="sm"><Pencil size={14} /> Edit</Button></Link>
                    <Button variant="danger" size="sm" onClick={() => del(r._id)}><Trash2 size={14} /> Delete</Button>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2 text-sm text-muted"><Stars value={r.rating} size={15} /> {formatDate(r.created_at)}</div>
                <p className="mt-2 text-[15px]">{r.comment}</p>
                {r.images.length > 0 && (
                  <div className="mt-3 flex gap-2">{r.images.map((s) => <img key={s} src={imgUrl(s)} alt="" className="h-16 w-16 rounded-lg object-cover" />)}</div>
                )}
                <p className="mt-3 flex items-center gap-1.5 text-sm text-muted"><ThumbsUp size={14} /> {r.helpful_count} found this helpful</p>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
