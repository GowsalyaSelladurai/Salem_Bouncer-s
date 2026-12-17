"use client";
import {useState} from "react";import Tabs from "@/components/shared/Tabs";
const PERIODS=["Daily","Weekly","Monthly"];const BARS:[string,number[]][]=[["Bookings",[30,55,80]],["Revenue",[25,50,65]],["Consultancy commission",[15,30,40]],["Staff payments",[20,45,55]]];
export default function Reports(){const [p,setP]=useState(2);const [gen,setGen]=useState(false);
return(<><h1 className="mb-5 text-3xl">Reports</h1><div className="card"><div className="mb-5 flex flex-wrap items-center gap-2"><Tabs tabs={PERIODS} active={p} onChange={i=>{setP(i);setGen(false)}}/><button className="btn btn-sm ml-auto" onClick={()=>setGen(true)}>Generate report</button></div>
{BARS.map(([l,v])=>(<div key={l} className="mb-3"><p className="text-sm">{l}</p><div className="h-3 rounded bg-stone-100"><div className="h-3 rounded bg-brand transition-all" style={{width:`${v[p]}%`}}/></div></div>))}
{gen&&<p className="mt-3 rounded bg-green-100 p-2 text-sm text-green-800">{PERIODS[p]} report generated (demo).</p>}</div></>);}
