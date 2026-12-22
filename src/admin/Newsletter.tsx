import { useCallback, useEffect, useState } from "react";
import { Copy as CopyIcon, Trash2 } from "lucide-react";
import type { Subscriber } from "../../shared/store";
import type { AdminCopy } from "./copy";
import { adminApi, Button, Card, errorText, Message, send } from "./lib";

export default function Newsletter({ a }: { a: AdminCopy }) {
  const [list, setList] = useState<Subscriber[] | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setList(await adminApi<Subscriber[]>("subscribers"));
    } catch (e) {
      setError(errorText(a, e));
    }
  }, [a]);

  useEffect(() => {
    load();
  }, [load]);

  async function remove(email: string) {
    if (!window.confirm(a.newsletter.confirmDelete(email))) return;
    try {
      await send("DELETE", `subscribers/${encodeURIComponent(email)}`);
      await load();
    } catch (e) {
      setError(errorText(a, e));
    }
  }

  if (error) return <Message tone="error">{error}</Message>;
  if (!list) return <Message>{a.loading}</Message>;
  if (!list.length) return <Message>{a.newsletter.empty}</Message>;

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-sans text-[14px] font-bold">{a.newsletter.count(list.length)}</p>
        <Button
          onClick={async () => {
            await navigator.clipboard.writeText(list.map((s) => s.email).join(", "));
            setCopied(true);
          }}
        >
          <CopyIcon className="h-4 w-4" /> {copied ? a.newsletter.copied : a.newsletter.copy}
        </Button>
      </div>
      <ul className="mt-3 divide-y divide-line/10">
        {list.map((s) => (
          <li key={s.email} className="flex items-center justify-between gap-3 py-2 font-sans text-[14px]">
            <span dir="ltr" className="min-w-0 truncate">{s.email}</span>
            <button type="button" onClick={() => remove(s.email)} aria-label={`${a.delete} — ${s.email}`} className="shrink-0 p-2 text-ink/40 hover:text-accent">
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
