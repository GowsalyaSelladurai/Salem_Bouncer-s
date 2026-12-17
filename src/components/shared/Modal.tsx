"use client";
import {useEffect} from "react";
type Props={open:boolean;onClose:()=>void;title?:string;children:React.ReactNode};
export default function Modal({open,onClose,title,children}:Props){
useEffect(()=>{if(!open)return;const h=(e:KeyboardEvent)=>{if(e.key==="Escape")onClose()};document.addEventListener("keydown",h);return()=>document.removeEventListener("keydown",h)},[open,onClose]);
if(!open)return null;
return(<div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" role="dialog" aria-modal="true" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
<div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 shadow-2xl"><div className="mb-3 flex items-start justify-between gap-4"><h2 className="text-xl">{title}</h2><button onClick={onClose} aria-label="Close" className="rounded px-2 text-xl text-stone-500 hover:bg-stone-100">✕</button></div>{children}</div></div>);}
