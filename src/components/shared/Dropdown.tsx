"use client";
import Link from "next/link";import {useEffect,useRef,useState} from "react";
export type DropdownItem={label:string;href?:string};
export default function Dropdown({label,items}:{label:React.ReactNode;items:DropdownItem[]}){
const [open,setOpen]=useState(false);const ref=useRef<HTMLDivElement>(null);
useEffect(()=>{const h=(e:MouseEvent)=>{if(ref.current&&!ref.current.contains(e.target as Node))setOpen(false)};document.addEventListener("mousedown",h);return()=>document.removeEventListener("mousedown",h)},[]);
return(<div ref={ref} className="relative"><button onClick={()=>setOpen(!open)} aria-haspopup="menu" aria-expanded={open} className="flex items-center gap-2 rounded-lg border bg-white px-3 py-1.5 text-sm">{label} ▾</button>
{open&&<div role="menu" className="absolute right-0 z-40 mt-2 w-48 overflow-hidden rounded-lg border bg-white shadow-lg">{items.map(i=>(<Link key={i.label} href={i.href||"#"} onClick={()=>setOpen(false)} className="block px-4 py-2 text-sm hover:bg-stone-100">{i.label}</Link>))}</div>}</div>);}
