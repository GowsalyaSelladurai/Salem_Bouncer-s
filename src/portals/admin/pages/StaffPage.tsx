"use client";
import {useState} from "react";import {STAFF,SERVICES} from "@/data/mock";import type {Staff} from "@/types";import Modal from "@/components/shared/Modal";import {inr} from "@/utils/format";import {cn} from "@/utils/cn";
type Row=Staff&{active:boolean};
export default function StaffAdmin(){const [rows,setRows]=useState<Row[]>(STAFF.map(s=>({...s,active:true})));const [open,setOpen]=useState(false);const [cur,setCur]=useState<Row|null>(null);
const edit=(r:Row|null)=>{setCur(r);setOpen(true)};
const save=(e:React.FormEvent<HTMLFormElement>)=>{e.preventDefault();const d=new FormData(e.currentTarget);const v=(k:string)=>String(d.get(k)||"");
const patch={name:v("name"),service:v("service"),price:+v("price"),height:+v("height"),weight:+v("weight")};
if(cur)setRows(rows.map(r=>r.id===cur.id?{...r,...patch}:r));else setRows([...rows,{id:Date.now(),gender:"Male",exp:0,spec:"—",lang:"Tamil",loc:"Salem",model:"Package",active:true,...patch}]);setOpen(false)};
return(<><div className="mb-5 flex items-center justify-between"><h1 className="text-3xl">Staff Profiles</h1><button className="btn btn-sm" onClick={()=>edit(null)}>+ Add staff</button></div>
<div className="card overflow-x-auto"><table className="w-full"><thead><tr>{["Name","Category","H / W","Price","Active",""].map(h=><th key={h} className="th">{h}</th>)}</tr></thead><tbody>{rows.map(s=>(<tr key={s.id} className={cn(!s.active&&"opacity-50")}><td className="td">{s.name}</td><td className="td">{s.service}</td><td className="td">{s.height} cm / {s.weight} kg</td><td className="td">{inr(s.price)}</td>
<td className="td"><input type="checkbox" checked={s.active} aria-label="Active" className="accent-yellow-500" onChange={()=>setRows(rows.map(r=>r.id===s.id?{...r,active:!r.active}:r))}/></td><td className="td"><button className="btn-o btn-sm" onClick={()=>edit(s)}>Edit</button></td></tr>))}</tbody></table></div>
<Modal open={open} onClose={()=>setOpen(false)} title={cur?"Edit staff profile":"Add staff profile"}><form key={cur?.id??"new"} onSubmit={save}><div className="grid gap-x-4 sm:grid-cols-2">
<div><label className="label">Name</label><input name="name" required defaultValue={cur?.name} className="input"/></div><div><label className="label">Category</label><select name="service" defaultValue={cur?.service} className="input">{SERVICES.map(s=><option key={s.slug}>{s.name}</option>)}</select></div>
<div><label className="label">Height (cm)</label><input name="height" type="number" required defaultValue={cur?.height} className="input"/></div><div><label className="label">Weight (kg)</label><input name="weight" type="number" required defaultValue={cur?.weight} className="input"/></div>
<div><label className="label">Price (₹)</label><input name="price" type="number" required defaultValue={cur?.price} className="input"/></div><div><label className="label">Photo</label><input type="file" className="input"/></div></div><button className="btn mt-4">Save profile</button></form></Modal></>);}
