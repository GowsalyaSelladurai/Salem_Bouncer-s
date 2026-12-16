"use client";
import Link from "next/link";import {useEffect,useState} from "react";import {SERVICES} from "@/data/mock";import Modal from "@/components/shared/Modal";
const FIELDS:[string,string][]=[["Name","text"],["Phone","tel"],["Email","email"],["Event date","date"],["Time / duration","text"],["Venue / location","text"]];
export default function Booking(){const [staff,setStaff]=useState("");const [done,setDone]=useState(false);
useEffect(()=>{setStaff(new URLSearchParams(window.location.search).get("staff")||"")},[]);
return(<section className="mx-auto max-w-4xl px-4 py-12"><h1 className="mb-5 text-4xl">Booking / Enquiry</h1>
<form className="card" onSubmit={e=>{e.preventDefault();setDone(true)}}><div className="grid gap-x-4 sm:grid-cols-2">
{FIELDS.map(([l,t])=>(<div key={l}><label className="label">{l}</label><input required={l!=="Time / duration"} type={t} className="input"/></div>))}
<div><label className="label">Event type</label><select className="input"><option>Wedding</option><option>Celebrity / VIP event</option><option>Corporate / Concert</option><option>Private security</option></select></div>
<div><label className="label">Number of staff required</label><input type="number" min="1" defaultValue="1" className="input"/></div></div>
<label className="label">Services required (select one or more)</label><div className="flex flex-wrap gap-2">{SERVICES.map(s=>(<label key={s.slug} className="flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm"><input type="checkbox" className="accent-yellow-500"/>{s.name}</label>))}</div>
<label className="label">Pricing model</label><div className="flex gap-3">{["Consultancy","Package"].map((m,i)=>(<label key={m} className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm"><input type="radio" name="pm" defaultChecked={!i} className="accent-yellow-500"/>{m}</label>))}</div>
<label className="label">Selected staff</label><p className="text-sm">{staff?<span className="tag">{staff}</span>:<>None yet. <Link href="/customer/team" className="font-semibold underline">Choose from our team</Link></>}</p>
<label className="label">Notes</label><textarea rows={3} className="input"/>
<p className="mt-3 text-xs text-stone-500">The final price is confirmed after the admin reviews availability and shares a quotation. Online payment is planned for a future phase.</p><button className="btn mt-4">Submit enquiry</button></form>
<Modal open={done} onClose={()=>setDone(false)} title="Enquiry received ✔"><p>Reference SB-1045. The admin has been notified. You will receive an acknowledgement and status updates by WhatsApp or email.</p><Link href="/customer" className="btn mt-4 block">Back to home</Link></Modal></section>);}
