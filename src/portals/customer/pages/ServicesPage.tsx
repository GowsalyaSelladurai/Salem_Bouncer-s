"use client";
import Link from "next/link";import {useState} from "react";import {SERVICES,PACKAGES} from "@/data/mock";import Tabs from "@/components/shared/Tabs";
export default function Services(){const [i,setI]=useState(0);const s=SERVICES[i];
return(<section className="mx-auto max-w-6xl px-4 py-12"><h1 className="mb-5 text-4xl">Services</h1>
<div className="mb-5"><Tabs tabs={SERVICES.map(x=>`${x.icon} ${x.name}`)} active={i} onChange={setI}/></div>
<div className="card"><h2 className="text-2xl">{s.name}</h2><p className="mt-1 text-stone-600">{s.text} Choose between two pricing models.</p>
<div className="mt-4 grid gap-4 md:grid-cols-2"><div className="card"><h3>Consultancy</h3><p className="mt-1 text-sm text-stone-500">Staff are arranged through us and a configured percentage of their earnings goes to the owner. Final process to be confirmed by the client.</p></div>
<div className="card"><h3>Package</h3><p className="mb-2 mt-1 text-sm text-stone-500">Pay by type of work or service (dummy packages):</p>{PACKAGES.map(p=>(<div key={p.name} className="flex justify-between border-t py-2 text-sm"><span><b>{p.name}</b> <span className="text-stone-500">{p.detail}</span></span><b className="text-brand-dark">{p.price}</b></div>))}</div></div>
<div className="mt-5 flex gap-3"><Link href="/customer/team" className="btn">View staff</Link><Link href="/customer/booking" className="btn-o">Enquire</Link></div></div></section>);}
