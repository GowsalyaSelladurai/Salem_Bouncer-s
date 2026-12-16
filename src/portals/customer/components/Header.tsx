"use client";
import Link from "next/link";import {usePathname} from "next/navigation";import {useState} from "react";
const LINKS=[["/customer","Home"],["/customer/services","Services"],["/customer/team","Our Team"],["/customer/applications","Applications"],["/customer/gallery","Gallery"],["/customer/about","About"],["/customer/contact","Contact"],["/customer/track","Track Booking"]];
export default function Header(){const p=usePathname();const [o,setO]=useState(false);
return(<header className="sticky top-0 z-30 bg-ink-soft text-white"><div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
<Link href="/customer" className="font-display text-xl uppercase tracking-wider">🛡️ Salem <span className="text-brand">Bouncers</span></Link>
<button className="rounded border border-stone-500 px-3 py-1 lg:hidden" onClick={()=>setO(!o)} aria-label="Menu">☰</button>
<nav className={`${o?"flex":"hidden"} absolute left-0 right-0 top-16 flex-col gap-1 bg-ink-soft p-3 lg:static lg:flex lg:flex-row lg:items-center lg:p-0`}>
{LINKS.map(([h,t])=>(<Link key={h} href={h} onClick={()=>setO(false)} className={`rounded px-3 py-2 text-sm hover:text-brand ${p===h?"text-brand":"text-stone-300"}`}>{t}</Link>))}
<Link href="/customer/booking" className="btn btn-sm lg:ml-2">Book Now</Link></nav></div></header>);}
