"use client";
import {useState} from "react";import {STAFF} from "@/data/mock";
export default function Availability(){const [who,setWho]=useState(STAFF[0].name);const [conflict,setConflict]=useState(false);const [ok,setOk]=useState(false);
const assign=()=>{const c=who==="Arjun K.";setConflict(c);setOk(!c)};
return(<><h1 className="mb-5 text-3xl">Availability & Assignment</h1><div className="card max-w-2xl"><h3>Assign staff to an event</h3><div className="grid gap-x-4 sm:grid-cols-2">
<div><label className="label">Staff</label><select className="input" value={who} onChange={e=>setWho(e.target.value)}>{STAFF.map(s=><option key={s.id}>{s.name}</option>)}</select></div>
<div><label className="label">Booking</label><select className="input"><option>SB-1036 · 28 Dec, 6 PM – 11 PM</option><option>SB-1039 · 28 Dec, 8 PM – 12 AM</option></select></div></div>
<div className="mt-4 flex gap-2"><button className="btn btn-sm" onClick={assign}>Assign</button><button className="btn-o btn-sm">Replace</button><button className="btn-o btn-sm">Remove</button></div>
{conflict&&<p className="mt-3 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">⚠ {who} is already assigned on 28 Dec, 6–11 PM. Overlapping assignment blocked.</p>}{ok&&<p className="mt-3 rounded bg-green-100 p-3 text-sm text-green-800">{who} assigned successfully.</p>}
<p className="mt-3 text-xs text-stone-500">Availability is managed by date and time. Select "Arjun K." to preview the clash warning.</p></div></>);}
