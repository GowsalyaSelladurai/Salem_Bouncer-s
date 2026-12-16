"use client";
import {createContext,useCallback,useContext,useEffect,useMemo,useState} from "react";
import {APPLICATIONS} from "@/data/mock";import type {Application,Staff} from "@/types";

/* Frontend-only shared state for the Applications (customer) ↔ Hire (admin) ↔ Staff (admin) workflow.
   Persisted in the browser (localStorage) so it survives page reloads. No backend or API involved. */
const KEY="salem-bouncers:applications:v1";
export type NewApplication=Omit<Application,"id"|"date"|"status">;
type Result={ok:boolean;message:string};
type Ctx={applications:Application[];hiredStaff:Staff[];pendingCount:number;submit:(d:NewApplication)=>Application;accept:(id:string)=>Result;reject:(id:string)=>Result};
const C=createContext<Ctx|null>(null);
const num=(id:string)=>parseInt(id.replace(/\D/g,""),10)||0;

export const toStaff=(a:Application):Staff=>({id:2000+num(a.id),name:a.fullName,service:a.category,gender:a.gender,height:a.height,weight:a.weight,exp:a.expYears,spec:"New hire",lang:"—",loc:a.address,price:0,model:"Not set",hired:true,mobile:a.mobile,email:a.email});

export function ApplicationsProvider({children}:{children:React.ReactNode}){
const [apps,setApps]=useState<Application[]>(APPLICATIONS);const [ready,setReady]=useState(false);
useEffect(()=>{try{const raw=localStorage.getItem(KEY);if(raw)setApps(JSON.parse(raw))}catch{}setReady(true);
const onStorage=(e:StorageEvent)=>{if(e.key===KEY&&e.newValue){try{setApps(JSON.parse(e.newValue))}catch{}}};
window.addEventListener("storage",onStorage);return()=>window.removeEventListener("storage",onStorage)},[]);
useEffect(()=>{if(ready){try{localStorage.setItem(KEY,JSON.stringify(apps))}catch{}}},[apps,ready]);

const submit=useCallback((d:NewApplication):Application=>{
const app:Application={...d,id:`SB-APP-${Math.max(1000,...apps.map(a=>num(a.id)))+1}`,date:new Date().toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}),status:"Pending"};
setApps(p=>[app,...p]);return app},[apps]);

const accept=useCallback((id:string):Result=>{const a=apps.find(x=>x.id===id);
if(!a)return{ok:false,message:"Application not found."};
if(a.status!=="Pending")return{ok:false,message:`${a.fullName}'s application is already ${a.status}.`};
if(apps.some(x=>x.status==="Accepted"&&(x.mobile===a.mobile||x.email.toLowerCase()===a.email.toLowerCase())))return{ok:false,message:`${a.fullName} is already hired as a Bouncer (same mobile or email). Duplicate not added to Staff.`};
setApps(p=>p.map(x=>x.id===id?{...x,status:"Accepted" as const}:x));
return{ok:true,message:`${a.fullName} accepted and hired as ${a.category}. Added to the Staff list.`}},[apps]);

const reject=useCallback((id:string):Result=>{const a=apps.find(x=>x.id===id);
if(!a)return{ok:false,message:"Application not found."};
if(a.status!=="Pending")return{ok:false,message:`${a.fullName}'s application is already ${a.status}.`};
setApps(p=>p.map(x=>x.id===id?{...x,status:"Rejected" as const}:x));
return{ok:true,message:`${a.fullName}'s application was rejected. The applicant was not added to Staff.`}},[apps]);

const value=useMemo<Ctx>(()=>({applications:apps,hiredStaff:apps.filter(a=>a.status==="Accepted").map(toStaff),pendingCount:apps.filter(a=>a.status==="Pending").length,submit,accept,reject}),[apps,submit,accept,reject]);
return <C.Provider value={value}>{children}</C.Provider>;}

export function useApplications(){const c=useContext(C);if(!c)throw new Error("useApplications must be used inside <ApplicationsProvider>");return c;}
