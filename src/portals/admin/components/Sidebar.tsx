"use client";
import Link from "next/link";import {usePathname} from "next/navigation";import {useApplications} from "@/context/ApplicationsContext";
const NAV=[["dashboard","📊 Dashboard"],["bookings","📅 Bookings"],["staff","🧍 Staff"],["hire","🤝 Hire"],["availability","🗓️ Availability"],["services","🧩 Services"],["customers","👥 Customers"],["finance","💰 Commission & Pay"],["reports","📈 Reports"]];
export default function Sidebar(){const p=usePathname();const {pendingCount}=useApplications();
return(<aside className="flex gap-1 overflow-x-auto bg-ink-soft p-3 text-white md:min-h-screen md:w-56 md:flex-col md:overflow-visible">
<div className="hidden px-3 py-3 font-display text-lg uppercase md:block">🛡️ Salem <span className="text-brand">Admin</span></div>
{NAV.map(([h,t])=>(<Link key={h} href={`/admin/${h}`} className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm ${p.endsWith(h)?"bg-brand font-bold text-neutral-900":"hover:bg-white/10"}`}>{t}{h==="hire"&&pendingCount>0&&<span className="ml-2 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{pendingCount}</span>}</Link>))}
<Link href="/admin/login" className="whitespace-nowrap rounded-lg px-3 py-2 text-sm hover:bg-white/10 md:mt-auto">⎋ Logout</Link></aside>);}
