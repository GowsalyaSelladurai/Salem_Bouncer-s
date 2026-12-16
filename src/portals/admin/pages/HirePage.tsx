"use client";
import Link from "next/link";import {useState} from "react";
import Tabs from "@/components/shared/Tabs";import Modal from "@/components/shared/Modal";
import {useApplications} from "@/context/ApplicationsContext";import type {Application} from "@/types";import {cn} from "@/utils/cn";
import StatusBadge from "../components/StatusBadge";
const TABS=["All","Pending","Accepted","Rejected"];
type Msg={kind:"ok"|"warn"|"reject";text:string;staff?:boolean};
const BANNER={ok:"bg-green-100 text-green-800",warn:"bg-yellow-100 text-yellow-800",reject:"bg-red-100 text-red-800"};
const F=({k,v,wide}:{k:string;v:string|number;wide?:boolean})=>(<div className={cn("rounded-lg bg-stone-50 p-2",wide&&"col-span-2")}><span className="block text-xs text-stone-500">{k}</span>{v||"—"}</div>);
export default function Hire(){
const {applications,accept,reject}=useApplications();
const [tab,setTab]=useState(0);const [q,setQ]=useState("");const [g,setG]=useState("");const [view,setView]=useState<Application|null>(null);const [confirm,setConfirm]=useState<Application|null>(null);const [msg,setMsg]=useState<Msg|null>(null);
const count=(s:string)=>s==="All"?applications.length:applications.filter(a=>a.status===s).length;
const ql=q.trim().toLowerCase();
const list=applications.filter(a=>(tab===0||a.status===TABS[tab])&&(!g||a.gender===g)&&(!ql||[a.fullName,a.mobile,a.email,a.category,a.id].some(v=>v.toLowerCase().includes(ql))));
const doAccept=(a:Application)=>{const r=accept(a.id);setMsg({kind:r.ok?"ok":"warn",text:r.message,staff:r.ok});setView(null)};
const doReject=(a:Application)=>{const r=reject(a.id);setMsg({kind:r.ok?"reject":"warn",text:r.message});setConfirm(null);setView(null)};
const actions=(a:Application)=>{const p=a.status==="Pending";return(<div className="flex flex-wrap gap-2"><button className="btn-o btn-sm" onClick={()=>setView(a)}>👁 View</button>
<button className="btn btn-sm disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-brand" disabled={!p} onClick={()=>doAccept(a)}>✔ Hire</button>
<button className="btn-o btn-sm disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent" disabled={!p} onClick={()=>setConfirm(a)}>✖ Reject</button></div>)};
const tone={Pending:"border-yellow-400",Accepted:"border-green-500",Rejected:"border-red-500",All:"border-stone-400"} as Record<string,string>;
return(<><h1 className="mb-5 text-3xl">Hire · Bouncer Applications</h1>
<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{TABS.map(t=>(<div key={t} className={cn("card border-l-4",tone[t])}><p className="text-sm text-stone-500">{t==="All"?"Total applications":t}</p><p className="font-display text-4xl">{count(t)}</p></div>))}</div>
{msg&&<div role="status" className={cn("mt-5 flex items-start justify-between gap-3 rounded-lg p-3 text-sm",BANNER[msg.kind])}><p>{msg.text}{msg.staff&&<Link href="/admin/staff" className="ml-2 font-semibold underline">View in Staff →</Link>}</p><button onClick={()=>setMsg(null)} aria-label="Dismiss" className="font-bold">✕</button></div>}
<div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"><Tabs tabs={TABS.map(t=>`${t} (${count(t)})`)} active={tab} onChange={setTab}/>
<div className="flex flex-col gap-2 sm:flex-row"><input value={q} onChange={e=>setQ(e.target.value)} placeholder="🔍 Search name, mobile, email, category or ID" className="input sm:w-80" aria-label="Search applications"/>
<select value={g} onChange={e=>setG(e.target.value)} className="input sm:!w-auto" aria-label="Filter by gender"><option value="">All genders</option><option>Male</option><option>Female</option></select></div></div>
<div className="card mt-4 hidden overflow-x-auto xl:block"><table className="w-full"><thead><tr>{["Applicant","Gender","Contact","Experience","Category","Applied on","Status","Actions"].map(h=><th key={h} className="th">{h}</th>)}</tr></thead><tbody>{list.map(a=>(<tr key={a.id}>
<td className="td"><b>{a.fullName}</b><span className="block text-xs text-stone-500">{a.id}</span></td><td className="td">{a.gender}</td><td className="td">{a.mobile}<span className="block text-xs text-stone-500">{a.email}</span></td><td className="td">{a.experience}</td><td className="td">{a.category}</td><td className="td">{a.date}</td><td className="td"><StatusBadge status={a.status}/></td><td className="td">{actions(a)}</td></tr>))}</tbody></table></div>
<div className="mt-4 grid gap-4 sm:grid-cols-2 xl:hidden">{list.map(a=>(<div key={a.id} className="card"><div className="flex items-start justify-between gap-2"><div><h3 className="text-lg">{a.fullName}</h3><p className="text-xs text-stone-500">{a.id} · {a.date}</p></div><StatusBadge status={a.status}/></div>
<p className="mt-2 text-sm"><b>{a.category}</b> · {a.gender}</p><p className="text-sm text-stone-600">{a.experience} · 📞 {a.mobile}</p><p className="mb-3 truncate text-sm text-stone-600">✉ {a.email}</p>{actions(a)}</div>))}</div>
{!list.length&&<div className="card mt-4 text-center text-stone-500">No applications match your filters.</div>}
<p className="mt-3 text-xs text-stone-500">Accepting an application hires the applicant and adds them to Staff automatically. Rejected applicants are never added to Staff.</p>
<Modal open={!!view} onClose={()=>setView(null)} title={view?`Application ${view.id}`:""}>{view&&(<><div className="mb-3"><StatusBadge status={view.status}/></div><div className="grid grid-cols-2 gap-2 text-sm"><F k="Full name" v={view.fullName}/><F k="Applied on" v={view.date}/><F k="Gender" v={view.gender}/><F k="Age" v={view.age}/><F k="Mobile" v={view.mobile}/><F k="Email" v={view.email}/><F k="Category" v={view.category}/><F k="Experience" v={view.experience}/><F k="Height" v={`${view.height} cm`}/><F k="Weight" v={view.weight?`${view.weight} kg`:""}/><F k="Address" v={view.address} wide/><F k="Additional details" v={view.details} wide/></div>
{view.status==="Pending"?<div className="mt-4 flex flex-wrap gap-2"><button className="btn" onClick={()=>doAccept(view)}>✔ Hire / Accept</button><button className="btn-o" onClick={()=>setConfirm(view)}>✖ Reject</button></div>:view.status==="Accepted"?<Link href="/admin/staff" className="btn mt-4 block">View in Staff →</Link>:null}</>)}</Modal>
<Modal open={!!confirm} onClose={()=>setConfirm(null)} title="Reject application?">{confirm&&(<><p>Reject <b>{confirm.fullName}</b>&apos;s application for <b>{confirm.category}</b>? The applicant will be marked as Rejected and will not be added to Staff.</p><div className="mt-4 flex gap-3"><button className="btn" onClick={()=>doReject(confirm)}>Yes, reject</button><button className="btn-o" onClick={()=>setConfirm(null)}>Cancel</button></div></>)}</Modal></>);}
