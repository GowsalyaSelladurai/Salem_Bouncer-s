import Link from "next/link";
import type { Staff } from "@/types";
import { inr } from "@/utils/format";

interface Props {
  s: Staff;
  onView?: (s: Staff) => void;
  selected?: boolean;
  onToggleSelect?: (s: Staff) => void;
}

export default function StaffCard({ s, onView, selected, onToggleSelect }: Props) {
  const ini = s.name
    .split(" ")
    .map((x) => x[0])
    .join("");

  return (
    <div className={`card ${selected ? "ring-2 ring-brand" : ""}`}>
      <div className="relative mb-3 grid h-36 place-items-center rounded-lg bg-gradient-to-br from-stone-600 to-ink-soft font-display text-4xl text-brand">
        <span className="absolute left-2 top-2 rounded-full bg-brand px-2 py-0.5 font-sans text-[11px] font-bold text-neutral-900">
          {s.model}
        </span>
        {selected && (
          <span className="absolute right-2 top-2 rounded-full bg-green-600 px-2 py-0.5 font-sans text-[11px] font-bold text-white">
            Selected ✓
          </span>
        )}
        {ini}
      </div>
      <h3 className="text-lg">{s.name}</h3>
      <p className="text-sm text-stone-500">{s.service}</p>
      <div className="my-2">
        {[s.gender, `${s.height} cm`, `${s.weight} kg`, `${s.exp} yrs exp`].map((t) => (
          <span key={t} className="tag">
            {t}
          </span>
        ))}
      </div>
      <p className="text-xs text-stone-500">
        {s.spec} · {s.lang} · 📍{s.loc}
      </p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="font-extrabold text-brand-dark">
          {s.price > 0 ? (
            <>
              {inr(s.price)}
              <small className="font-normal text-stone-500"> / event</small>
            </>
          ) : (
            <small className="font-normal text-stone-500">Quote on request</small>
          )}
        </span>
        <span className="flex gap-2">
          {onView && (
            <button type="button" className="btn-o btn-sm" onClick={() => onView(s)}>
              Profile
            </button>
          )}
          {onToggleSelect ? (
            <button
              type="button"
              className={selected ? "btn-o btn-sm" : "btn btn-sm"}
              onClick={() => onToggleSelect(s)}
            >
              {selected ? "Remove" : "Select"}
            </button>
          ) : (
            <Link href={`/customer/booking?staff=${encodeURIComponent(s.name)}`} className="btn btn-sm">
              Select
            </Link>
          )}
        </span>
      </div>
    </div>
  );
}
