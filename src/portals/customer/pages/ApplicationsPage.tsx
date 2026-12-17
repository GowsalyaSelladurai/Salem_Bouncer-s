"use client";
import Link from "next/link";import {useState} from "react";
import {APPLICATION_CATEGORIES,EXPERIENCE_OPTIONS} from "@/data/mock";import Tabs from "@/components/shared/Tabs";import Modal from "@/components/shared/Modal";
import {useApplications} from "@/context/ApplicationsContext";import type {Application} from "@/types";import {cn} from "@/utils/cn";
type G="Male"|"Female";
export default function Applications(){
const {submit}=useApplications();const [gender,setGender]=useState<G>("Male");const [category,setCategory]=useState("");const [done,setDone]=useState<Application|null>(null);
const cats=APPLICATION_CATEGORIES[gender];
const pickGender=(g:G)=>{setGender(g);if(!APPLICATION_CATEGORIES[g].some(c=>c.name===category))setCategory("")};
const onSubmit=(e:React.FormEvent<HTMLFormElement>)=>{e.preventDefault();const form=e.currentTarget;const d=new FormData(form);const s=(k:string)=>String(d.get(k)||"").trim();
const exp=EXPERIENCE_OPTIONS.find(x=>x.label===s("experience"));
const app=submit({fullName:s("fullName"),gender,mobile:s("mobile"),email:s("email"),age:+s("age"),address:s("address"),category,experience:s("experience"),expYears:exp?exp.years:0,height:+s("height"),weight:+s("weight")||0,details:s("details")});
setDone(app);form.reset();setGender("Male");setCategory("")};
return(<section className="mx-auto max-w-6xl px-4 py-12">
<h1 className="text-4xl">Apply as a <span className="text-brand-dark">Bouncer</span></h1>
<p className="mt-2 max-w-2xl text-stone-600">Join the Salem Bouncers team. Choose a category, fill in your details and submit your application. Our team will review it and contact you.</p>
<div className="mt-6"><Tabs tabs={["👨 Men","👩 Women"]} active={gender==="Male"?0:1} onChange={i=>pickGender(i===0?"Male":"Female")}/></div>
<h2 className="mb-3 mt-6 text-xl">1 · Choose a category <span className="text-stone-400">({gender==="Male"?"Men":"Women"})</span></h2>
<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{cats.map(c=>(<button type="button" key={c.name} onClick={()=>setCategory(c.name)} aria-pressed={category===c.name} className={cn("card text-left transition hover:-translate-y-1 hover:border-brand",category===c.name&&"border-brand ring-2 ring-brand bg-yellow-50")}>
<div className="mb-2 grid h-10 w-10 place-items-center rounded-lg bg-brand text-xl">{c.icon}</div><h3 className="text-base">{c.name}</h3><p className="mt-1 text-sm text-stone-500">{c.text}</p>{category===c.name&&<p className="mt-2 text-xs font-bold text-brand-dark">✔ Selected</p>}</button>))}</div>
<h2 className="mb-3 mt-8 text-xl">2 · Application form</h2>
<form className="card" onSubmit={onSubmit} onReset={()=>{setGender("Male");setCategory("")}}>
<div className="grid gap-x-4 sm:grid-cols-2">
<div><label className="label !mt-0" htmlFor="fullName">Full name</label><input id="fullName" name="fullName" required className="input" placeholder="As per ID proof"/></div>
<div><span className="label !mt-0">Gender</span><div className="flex gap-3">{(["Male","Female"] as G[]).map(g=>(<label key={g} className="flex flex-1 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm"><input type="radio" name="gender" checked={gender===g} onChange={()=>pickGender(g)} className="accent-yellow-500"/>{g==="Male"?"Male (Men)":"Female (Women)"}</label>))}</div></div>
<div><label className="label" htmlFor="mobile">Mobile number</label><input id="mobile" name="mobile" required type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} title="Enter a 10-digit mobile number" className="input" placeholder="10-digit number"/></div>
<div><label className="label" htmlFor="email">Email address</label><input id="email" name="email" required type="email" className="input"/></div>
<div><label className="label" htmlFor="age">Age</label><input id="age" name="age" required type="number" min={18} max={60} className="input" placeholder="18 – 60"/></div>
<div><label className="label" htmlFor="category">Preferred bouncer category</label><select id="category" required value={category} onChange={e=>setCategory(e.target.value)} className="input"><option value="">Select a category</option>{cats.map(c=><option key={c.name}>{c.name}</option>)}</select></div>
<div><label className="label" htmlFor="experience">Experience</label><select id="experience" name="experience" required defaultValue="" className="input"><option value="" disabled>Select experience</option>{EXPERIENCE_OPTIONS.map(o=><option key={o.label}>{o.label}</option>)}</select></div>
<div className="grid grid-cols-2 gap-4"><div><label className="label" htmlFor="height">Height (cm)</label><input id="height" name="height" required type="number" min={120} max={230} className="input"/></div><div><label className="label" htmlFor="weight">Weight (kg) <span className="font-normal text-stone-400">optional</span></label><input id="weight" name="weight" type="number" min={35} max={200} className="input"/></div></div>
<div className="sm:col-span-2"><label className="label" htmlFor="address">Address</label><textarea id="address" name="address" required rows={2} className="input"/></div>
<div className="sm:col-span-2"><label className="label" htmlFor="details">Additional details</label><textarea id="details" name="details" rows={3} className="input" placeholder="Previous employers, licences, availability, languages…"/></div></div>
<div className="mt-5 flex flex-wrap gap-3"><button type="submit" className="btn">Submit Application</button><button type="reset" className="btn-o">Reset</button></div></form>
<Modal open={!!done} onClose={()=>setDone(null)} title="Application submitted ✔">{done&&(<><p>Thank you, <b>{done.fullName}</b>. Your application has been received and is now <b>Pending</b> review.</p>
<div className="my-3 grid grid-cols-2 gap-2 text-sm"><div className="rounded-lg bg-stone-50 p-2"><span className="block text-xs text-stone-500">Reference</span>{done.id}</div><div className="rounded-lg bg-stone-50 p-2"><span className="block text-xs text-stone-500">Category</span>{done.category}</div></div>
<p className="text-sm text-stone-500">Our team will contact you on {done.mobile} or {done.email}.</p>
<div className="mt-4 flex gap-3"><Link href="/customer" className="btn">Back to home</Link><button className="btn-o" onClick={()=>setDone(null)}>Submit another</button></div></>)}</Modal></section>);}
