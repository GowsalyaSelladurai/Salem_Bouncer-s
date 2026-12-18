"use client";
import {useMemo,useState} from "react";
import {BOOKINGS} from "@/data/mock";
import {inr} from "@/utils/format";
import {cn} from "@/utils/cn";

/* Palette (Reports screen only):
   Gold  #E6B325 / #B8860B   Dark  #111111 / #292929   Light  #D6D6D6 / #FAF9F6 */

const PERIODS=["Daily","Weekly","Monthly"];
const PERIOD_SCOPE=["Today vs yesterday","This week vs last week","This month vs last month"];

/* Demo figures – UI only, no backend. Index matches PERIODS. */
const BARS:[string,number[]][]=[["Bookings",[30,55,80]],["Revenue",[25,50,65]],["Consultancy commission",[15,30,40]],["Staff payments",[20,45,55]]];

type Kpi={label:string;values:number[];change:number[];money?:boolean;note:string};
const KPIS:Kpi[]=[
{label:"Bookings",values:[4,18,64],change:[33,12,9],note:"Confirmed and completed events"},
{label:"Revenue",values:[38000,214000,862000],change:[18,9,5],money:true,note:"Invoiced to customers"},
{label:"Consultancy commission",values:[5700,32100,129300],change:[18,9,5],money:true,note:"Owner share of revenue"},
{label:"Staff payments",values:[24500,138000,546000],change:[-6,4,5],money:true,note:"Paid and due to staff"}];

/* Chart series in ₹ thousands */
const SERIES:{labels:string[];revenue:number[];payments:number[]}[]=[
{labels:["Sat","Sun","Mon","Tue","Wed","Thu","Fri"],revenue:[22,31,18,40,52,76,38],payments:[14,19,11,26,33,48,24]},
{labels:["W1","W2","W3","W4","W5","W6"],revenue:[168,190,152,214,236,214],payments:[104,121,98,140,151,138]},
{labels:["Jul","Aug","Sep","Oct","Nov","Dec"],revenue:[612,580,704,768,821,862],payments:[390,372,446,488,520,546]}];

const STATUS_STYLE:Record<string,string>={
Completed:"bg-[#111111] text-[#E6B325]",
Confirmed:"bg-[#111111] text-[#FAF9F6]",
"Staff Assigned":"bg-[#292929] text-[#FAF9F6]",
Pending:"border border-[#B8860B] text-[#B8860B]",
"Under Review":"border border-[#B8860B] text-[#B8860B]",
"Quotation Shared":"bg-[#E6B325] text-[#111111]",
Cancelled:"bg-[#D6D6D6] text-[#292929] line-through"};

function Pill({status}:{status:string}){return <span className={cn("inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold",STATUS_STYLE[status]||"bg-[#D6D6D6] text-[#292929]")}>{status}</span>;}

function Change({v}:{v:number}){const up=v>=0;return(<span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold tabular-nums",up?"bg-[#E6B325] text-[#111111]":"bg-[#292929] text-[#D6D6D6]")}><svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true" className={up?"":"rotate-180"}><path d="M4 1l3 5H1z" fill="currentColor"/></svg>{Math.abs(v)}%<span className="sr-only">{up?"increase":"decrease"}</span></span>);}

function TrendChart({p}:{p:number}){
const s=SERIES[p];const W=640,H=260,L=44,B=28,T=12;const max=Math.ceil(Math.max(...s.revenue)/100)*100||100;
const slot=(W-L)/s.labels.length;const bw=Math.min(22,slot/3.2);const y=(v:number)=>T+(H-T-B)*(1-v/max);
const ticks=[0,0.25,0.5,0.75,1].map(t=>Math.round(max*t));
return(<svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${PERIODS[p]} revenue and staff payments chart`}>
{ticks.map(t=>(<g key={t}><line x1={L} x2={W} y1={y(t)} y2={y(t)} stroke="#D6D6D6" strokeDasharray={t?"3 4":undefined}/><text x={L-8} y={y(t)+4} textAnchor="end" fontSize="11" fill="#292929">{t?`${t}k`:"0"}</text></g>))}
{s.labels.map((lb,i)=>{const cx=L+slot*i+slot/2;return(<g key={lb}>
<rect x={cx-bw-2} y={y(s.revenue[i])} width={bw} height={H-B-y(s.revenue[i])} rx="4" fill="#E6B325"><title>{`${lb} revenue: ${inr(s.revenue[i]*1000)}`}</title></rect>
<rect x={cx+2} y={y(s.payments[i])} width={bw} height={H-B-y(s.payments[i])} rx="4" fill="#292929"><title>{`${lb} staff payments: ${inr(s.payments[i]*1000)}`}</title></rect>
<text x={cx} y={H-8} textAnchor="middle" fontSize="12" fill="#292929">{lb}</text></g>);})}
</svg>);}

export default function Reports(){
const [p,setP]=useState(2);const [gen,setGen]=useState(false);
const mix=useMemo(()=>{const m=new Map<string,number>();BOOKINGS.forEach(b=>m.set(b.service,(m.get(b.service)||0)+1));return [...m.entries()].sort((a,b)=>b[1]-a[1]);},[]);
const total=BOOKINGS.length;const top=KPIS[1];

return(<div className="-m-4 min-h-full bg-[#FAF9F6] p-4 text-[#111111] md:-m-8 md:p-8">
{/* Header */}
<header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
<div><h1 className="text-3xl text-[#111111] md:text-4xl">Reports</h1><p className="mt-1 text-sm text-[#292929]">Bookings, revenue and payouts for Salem Bouncers. {PERIOD_SCOPE[p]}.</p></div>
<div className="flex flex-col gap-3 sm:flex-row sm:items-center">
<div role="tablist" aria-label="Report period" className="inline-flex rounded-xl border border-[#D6D6D6] bg-[#FAF9F6] p-1">
{PERIODS.map((t,i)=>(<button key={t} role="tab" aria-selected={i===p} onClick={()=>{setP(i);setGen(false);}} className={cn("flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B8860B] sm:flex-none",i===p?"bg-[#111111] text-[#E6B325] shadow":"text-[#292929] hover:bg-[#D6D6D6]")}>{t}</button>))}
</div>
<button onClick={()=>setGen(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#E6B325] px-5 py-2.5 text-sm font-bold text-[#111111] transition hover:bg-[#B8860B] hover:text-[#FAF9F6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2">
<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>Generate report</button>
</div></header>

{gen&&(<div role="status" className="mb-6 flex items-start gap-3 rounded-xl border border-[#B8860B] bg-[#111111] p-4 text-sm text-[#FAF9F6]">
<span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#E6B325] text-[#111111]" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12l5 5L20 7"/></svg></span>
<p className="flex-1"><span className="font-bold text-[#E6B325]">{PERIODS[p]} report generated (demo).</span> <span className="text-[#D6D6D6]">Figures below reflect the {PERIODS[p].toLowerCase()} view.</span></p>
<button onClick={()=>setGen(false)} aria-label="Dismiss" className="rounded p-1 text-[#D6D6D6] hover:text-[#E6B325]"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>)}

{/* Hero + KPIs */}
<section className="mb-6 overflow-hidden rounded-2xl bg-[#111111] text-[#FAF9F6]">
<div className="grid gap-px bg-[#292929] md:grid-cols-2 xl:grid-cols-4">
{KPIS.map((k,i)=>(<div key={k.label} className={cn("bg-[#111111] p-5 md:p-6",i===1&&"relative")}>
{i===1&&<span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#B8860B] to-[#E6B325]" aria-hidden="true"/>}
<div className="flex items-center justify-between gap-2"><p className="text-sm text-[#D6D6D6]">{k.label}</p><Change v={k.change[p]}/></div>
<p className={cn("mt-3 font-display text-3xl tabular-nums tracking-wide md:text-4xl",i===1?"text-[#E6B325]":"text-[#FAF9F6]")}>{k.money?inr(k.values[p]):k.values[p]}</p>
<p className="mt-1 text-xs text-[#D6D6D6]">{k.note}</p></div>))}
</div></section>

{/* Chart + breakdown */}
<div className="mb-6 grid gap-6 lg:grid-cols-3">
<section className="rounded-2xl border border-[#D6D6D6] bg-[#FAF9F6] p-5 shadow-[0_1px_0_#D6D6D6] md:p-6 lg:col-span-2">
<div className="mb-4 flex flex-wrap items-start justify-between gap-3">
<div><h2 className="text-xl text-[#111111]">Revenue vs staff payments</h2><p className="text-sm text-[#292929]">{PERIODS[p]} trend in ₹ thousands. Latest revenue {inr(top.values[p])}.</p></div>
<div className="flex gap-4 text-xs text-[#292929]"><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#E6B325]"/>Revenue</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#292929]"/>Staff payments</span></div>
</div>
<div className="overflow-x-auto"><div className="min-w-[420px]"><TrendChart p={p}/></div></div>
</section>

<section className="rounded-2xl bg-[#292929] p-5 text-[#FAF9F6] md:p-6">
<h2 className="text-xl">Target progress</h2><p className="mb-5 text-sm text-[#D6D6D6]">{PERIODS[p]} goals reached so far</p>
<ul className="space-y-5">{BARS.map(([l,v])=>(<li key={l}>
<div className="mb-2 flex items-baseline justify-between text-sm"><span>{l}</span><span className="font-bold tabular-nums text-[#E6B325]">{v[p]}%</span></div>
<div className="h-2.5 overflow-hidden rounded-full bg-[#111111]" role="progressbar" aria-label={l} aria-valuenow={v[p]} aria-valuemin={0} aria-valuemax={100}>
<div className="h-full rounded-full bg-gradient-to-r from-[#B8860B] to-[#E6B325] transition-all duration-500 motion-reduce:transition-none" style={{width:`${v[p]}%`}}/></div></li>))}</ul>
</section></div>

{/* Service mix + recent bookings */}
<div className="grid gap-6 lg:grid-cols-3">
<section className="rounded-2xl border border-[#D6D6D6] bg-[#FAF9F6] p-5 md:p-6">
<h2 className="text-xl text-[#111111]">Bookings by service</h2><p className="mb-5 text-sm text-[#292929]">Share of {total} recent bookings</p>
<ul className="space-y-4">{mix.map(([s,n],i)=>{const pct=Math.round(n/total*100);return(<li key={s}>
<div className="mb-1.5 flex justify-between gap-3 text-sm"><span className="truncate font-medium">{s}</span><span className="shrink-0 tabular-nums text-[#292929]">{n} · {pct}%</span></div>
<div className="h-2 rounded-full bg-[#D6D6D6]"><div className={cn("h-full rounded-full",i===0?"bg-[#E6B325]":"bg-[#292929]")} style={{width:`${pct}%`}}/></div></li>);})}</ul>
</section>

<section className="rounded-2xl border border-[#D6D6D6] bg-[#FAF9F6] lg:col-span-2">
<div className="flex items-center justify-between border-b border-[#D6D6D6] p-5 md:px-6"><div><h2 className="text-xl text-[#111111]">Recent bookings</h2><p className="text-sm text-[#292929]">Latest enquiries and their status</p></div><span className="rounded-full bg-[#111111] px-3 py-1 text-xs font-bold text-[#E6B325] tabular-nums">{total}</span></div>
{/* Mobile list */}
<ul className="divide-y divide-[#D6D6D6] md:hidden">{BOOKINGS.map(b=>(<li key={b.id} className="flex items-start justify-between gap-3 p-4">
<div className="min-w-0"><p className="font-semibold">{b.customer}</p><p className="truncate text-sm text-[#292929]">{b.service}</p><p className="mt-1 text-xs text-[#B8860B]">{b.id} · {b.date}</p></div><Pill status={b.status}/></li>))}</ul>
{/* Tablet / desktop table */}
<div className="hidden overflow-x-auto md:block"><table className="w-full text-left text-sm">
<thead><tr className="bg-[#111111] text-[#D6D6D6]">{["Booking","Customer","Service","Event date","Status"].map(h=><th key={h} scope="col" className="whitespace-nowrap px-6 py-3 text-xs font-semibold">{h}</th>)}</tr></thead>
<tbody>{BOOKINGS.map((b,i)=>(<tr key={b.id} className={cn("border-b border-[#D6D6D6] transition-colors hover:bg-[#D6D6D6]/40",i%2===1&&"bg-[#D6D6D6]/20")}>
<td className="whitespace-nowrap px-6 py-3.5 font-bold text-[#B8860B]">{b.id}</td>
<td className="whitespace-nowrap px-6 py-3.5 font-medium">{b.customer}</td>
<td className="whitespace-nowrap px-6 py-3.5 text-[#292929]">{b.service}</td>
<td className="whitespace-nowrap px-6 py-3.5 tabular-nums text-[#292929]">{b.date}</td>
<td className="whitespace-nowrap px-6 py-3.5"><Pill status={b.status}/></td></tr>))}</tbody></table></div>
</section></div>
</div>);}