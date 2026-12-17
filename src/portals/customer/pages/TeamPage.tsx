"use client";
import Link from "next/link";import {useState} from "react";import {SERVICES,STAFF} from "@/data/mock";import type {Staff} from "@/types";import Modal from "@/components/shared/Modal";import {inr} from "@/utils/format";import StaffCard from "../components/StaffCard";
type F={service:string;gender:string;h:number;w:number};const INIT:F={service:"",gender:"",h:150,w:40};
export default function Team(){const [f,setF]=useState<F>(INIT);const [sel,setSel]=useState<Staff|null>(null);const set=<K extends keyof F>(k:K,v:F[K])=>setF({...f,[k]:v});
const list=STAFF.filter(s=>(!f.service||s.service===f.service)&&(!f.gender||s.gender===f.gender)&&s.height>=f.h&&s.weight>=f.w);
return(<section className="mx-auto max-w-6xl px-4 py-12"><h1 className="mb-5 text-4xl">Our Team</h1><div className="grid gap-6 md:grid-cols-[250px_1fr]">
<aside className="card h-fit"><h3>Filters</h3>
<label className="label">Service</label><select className="input" value={f.service} onChange={e=>set("service",e.target.value)}><option value="">All</option>{SERVICES.map(s=><option key={s.slug}>{s.name}</option>)}</select>
<label className="label">Gender</label><select className="input" value={f.gender} onChange={e=>set("gender",e.target.value)}><option value="">Any</option><option>Male</option><option>Female</option></select>
<label className="label">Min height: {f.h} cm</label><input type="range" min="150" max="190" value={f.h} onChange={e=>set("h",+e.target.value)} className="w-full accent-yellow-500"/>
<label className="label">Min weight: {f.w} kg</label><input type="range" min="40" max="100" value={f.w} onChange={e=>set("w",+e.target.value)} className="w-full accent-yellow-500"/>
<button className="btn btn-sm mt-4" onClick={()=>setF(INIT)}>Reset</button></aside>
<div><p className="mb-3 text-sm text-stone-500">{list.length} profile(s) found</p><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{list.map(s=><StaffCard key={s.id} s={s} onView={setSel}/>)}</div>{!list.length&&<p>No match. Try relaxing the filters.</p>}</div></div>
<Modal open={!!sel} onClose={()=>setSel(null)} title={sel?.name}>{sel&&(<><p className="text-stone-500">{sel.service} · {sel.model}</p><div className="my-3 grid grid-cols-2 gap-2 text-sm">{([["Gender",sel.gender],["Height",`${sel.height} cm`],["Weight",`${sel.weight} kg`],["Experience",`${sel.exp} years`],["Specialization",sel.spec],["Languages",sel.lang],["Location",sel.loc],["Price",inr(sel.price)+" / event"]] as string[][]).map(([k,v])=>(<div key={k} className="rounded-lg bg-stone-50 p-2"><span className="block text-xs text-stone-500">{k}</span>{v}</div>))}</div>
<Link href={`/customer/booking?staff=${encodeURIComponent(sel.name)}`} className="btn block">Book {sel.name}</Link></>)}</Modal></section>);}
