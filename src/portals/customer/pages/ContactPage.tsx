"use client";
import {useState} from "react";import {CONTACT,SERVICES} from "@/data/mock";
export default function Contact(){const [ok,setOk]=useState(false);
return(<section className="mx-auto max-w-6xl px-4 py-12"><h1 className="mb-5 text-4xl">Contact</h1><div className="grid gap-6 md:grid-cols-2">
<form className="card" onSubmit={e=>{e.preventDefault();setOk(true);e.currentTarget.reset()}}><label className="label !mt-0">Name</label><input required className="input"/><label className="label">Contact number</label><input required type="tel" className="input"/><label className="label">Email</label><input type="email" className="input"/>
<label className="label">Service required</label><select className="input">{SERVICES.map(s=><option key={s.slug}>{s.name}</option>)}</select><label className="label">Enquiry details</label><textarea rows={4} className="input"/><button className="btn mt-4">Send enquiry</button>{ok&&<p className="mt-3 text-sm text-green-700">Thank you! We will get back to you shortly.</p>}</form>
<div><div className="grid h-60 place-items-center rounded-xl border bg-stone-200 text-center text-sm">📍 Google Map placeholder<br/>{CONTACT.address}</div>
<div className="card mt-4"><p>✉ {CONTACT.email}</p><div className="mt-3 flex flex-wrap gap-2"><a className="btn btn-sm" href="#">WhatsApp</a><a className="btn btn-sm" href="#">Call</a><a className="btn-o btn-sm" href="#">Instagram</a></div></div></div></div></section>);}
