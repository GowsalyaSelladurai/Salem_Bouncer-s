"use client";
import {useState} from "react";import Tabs from "@/components/shared/Tabs";import Modal from "@/components/shared/Modal";
const TABS=["All","Photos","Videos"];const ITEMS=Array.from({length:12},(_,i)=>({n:i+1,video:i%4===3}));
export default function Gallery(){const [t,setT]=useState(0);const [open,setOpen]=useState<number|null>(null);const items=ITEMS.filter(x=>t===0||(t===2)===x.video);const cur=ITEMS.find(x=>x.n===open);
return(<section className="mx-auto max-w-6xl px-4 py-12"><h1 className="mb-5 text-4xl">Event Gallery</h1><div className="mb-5"><Tabs tabs={TABS} active={t} onChange={setT}/></div>
<div className="grid grid-cols-2 gap-3 md:grid-cols-4">{items.map(x=>(<button key={x.n} onClick={()=>setOpen(x.n)} className="grid aspect-[4/3] place-items-center rounded-lg bg-gradient-to-br from-stone-500 to-ink-soft text-sm text-white transition hover:scale-[1.02]">{x.video?"▶ Video":"📷 Photo"} {x.n}</button>))}</div>
<Modal open={open!==null} onClose={()=>setOpen(null)} title={cur?`Event ${cur.video?"video":"photo"} ${cur.n}`:""}><div className="grid aspect-video place-items-center rounded-lg bg-gradient-to-br from-stone-500 to-ink-soft text-white">{cur?.video?"▶ Video preview":"📷 Photo preview"}</div><p className="mt-3 text-xs text-stone-500">Event media is published only after client permission.</p></Modal></section>);}
