"use client";
import {createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from "react";
import {usePathname,useRouter} from "next/navigation";
import type {Application,Staff} from "@/types";
import type {ApiApplication,ApiStaff,ApiSubmittedApplication} from "@/lib/api/types";
import type {AdminStaffItem,AdminStaffListData} from "@/types/booking-api";
import {ApiRequestError,adminStaffToUiStaff,api,formatDate,toUiApplication,toUiStaff} from "@/lib/api/client";
import {PHOTO_FIELD,PHOTO_SIDES,type PhotoBlobs} from "@/utils/applicationPhotos";

/* Shared state for the Applications (customer) ↔ Hire (admin) ↔ Staff (admin) workflow.
   Everything is read from and written to PostgreSQL through the API routes:
     POST /api/applications                         customer submits (fields + four photos)
     GET  /api/admin/applications                   Hire screen list
     POST /api/admin/applications/:id/accept|reject Hire / Reject
     GET  /api/admin/staff, PATCH /api/admin/staff/:id  Staff screen
   Admin data is loaded only on Admin Portal pages and refreshed every 30 s, so new
   applications appear in the Hire screen automatically. */
export type NewApplication=Omit<Application,"id"|"date"|"status"|"photos">;
export type Result={ok:boolean;message:string};
export type StaffPatch={name?:string;service?:string;height?:number;weight?:number;price?:number;active?:boolean};
type Ctx={applications:Application[];hiredStaff:Staff[];pendingCount:number;loading:boolean;error:string|null;
refresh:()=>Promise<void>;
submit:(d:NewApplication,photos:PhotoBlobs)=>Promise<Application>;
accept:(id:string)=>Promise<Result>;reject:(id:string)=>Promise<Result>;
updateStaff:(id:string,patch:StaffPatch)=>Promise<Result>};
const C=createContext<Ctx|null>(null);
const POLL_MS=30_000;

export function ApplicationsProvider({children}:{children:React.ReactNode}){
const pathname=usePathname()||"";const router=useRouter();
const isAdmin=pathname.startsWith("/admin")&&pathname!=="/admin"&&!pathname.startsWith("/admin/login");
const [apps,setApps]=useState<Application[]>([]);const [staff,setStaff]=useState<Staff[]>([]);
const [loading,setLoading]=useState(false);const [error,setError]=useState<string|null>(null);
const busy=useRef(false);const loaded=useRef(false);

const onAuthError=useCallback((e:unknown)=>{if(e instanceof ApiRequestError&&e.status===401){router.replace(`/admin/login?next=${encodeURIComponent(pathname)}`);return true}return false},[router,pathname]);

const refresh=useCallback(async()=>{if(busy.current)return;busy.current=true;if(!loaded.current)setLoading(true);
try{const [a,s]=await Promise.all([api<{applications:ApiApplication[]}>("/api/admin/applications"),api<AdminStaffListData>("/api/admin/staff")]);
setApps(a.applications.map(toUiApplication));setStaff((s.items??[]).map(adminStaffToUiStaff));setError(null);loaded.current=true}
catch(e){if(!onAuthError(e))setError(e instanceof Error?e.message:"Could not load data from the server.")}
finally{busy.current=false;setLoading(false)}},[onAuthError]);

useEffect(()=>{if(!isAdmin)return;refresh();
const t=setInterval(()=>{if(document.visibilityState==="visible")refresh()},POLL_MS);
const onFocus=()=>refresh();window.addEventListener("focus",onFocus);
return()=>{clearInterval(t);window.removeEventListener("focus",onFocus)}},[isAdmin,refresh]);

/* Customer submit — multipart upload of the form fields and the four photos. Throws ApiRequestError on failure. */
const submit=useCallback(async(d:NewApplication,files:PhotoBlobs):Promise<Application>=>{
const fd=new FormData();
const fields:Record<string,string>={fullName:d.fullName,gender:d.gender,mobile:d.mobile,email:d.email,age:String(d.age),address:d.address,
category:d.category,experience:d.experience,height:String(d.height),weight:d.weight?String(d.weight):"",details:d.details};
Object.entries(fields).forEach(([k,v])=>fd.append(k,v));
PHOTO_SIDES.forEach(p=>{const f=files[p.side];if(f)fd.append(PHOTO_FIELD[p.side],f,f instanceof File?f.name:`${p.side}.jpg`)});
const {application:r}=await api<{application:ApiSubmittedApplication}>("/api/applications",{method:"POST",body:fd});
return{...d,id:r.referenceNo,category:r.preferredCategory,mobile:r.mobileNumber,email:r.email,date:formatDate(r.createdAt),createdAt:r.createdAt,status:"Pending"}},[]);

const decide=useCallback(async(id:string,action:"accept"|"reject"):Promise<Result>=>{
const a=apps.find(x=>x.id===id||x.uuid===id);
if(!a?.uuid)return{ok:false,message:"Application not found."};
try{const r=await api<{application:ApiApplication;staff?:ApiStaff;message:string}>(`/api/admin/applications/${a.uuid}/${action}`,{method:"POST"});
const updated=toUiApplication(r.application);
setApps(p=>p.map(x=>x.uuid===updated.uuid?updated:x));
if(r.staff){const s=toUiStaff(r.staff);setStaff(p=>p.some(x=>x.id===s.id)?p:[s,...p])}
return{ok:true,message:r.message}}
catch(e){if(onAuthError(e))return{ok:false,message:"Your session has expired. Please sign in again."};
if(e instanceof ApiRequestError&&e.status===409)refresh();
return{ok:false,message:e instanceof Error?e.message:"Something went wrong."}}},[apps,onAuthError,refresh]);
const accept=useCallback((id:string)=>decide(id,"accept"),[decide]);
const reject=useCallback((id:string)=>decide(id,"reject"),[decide]);

const updateStaff=useCallback(async(id:string,patch:StaffPatch):Promise<Result>=>{
try{const body:Record<string,unknown>={};
if(patch.name!==undefined)body.displayName=patch.name;
if(patch.service!==undefined)body.serviceCategory=patch.service;
if(patch.height!==undefined)body.heightCm=patch.height;
if(patch.weight!==undefined)body.weightKg=patch.weight;
if(patch.price!==undefined)body.consultancyPriceInr=patch.price||null;
if(patch.active!==undefined)body.isActive=patch.active;
const item=await api<AdminStaffItem>(`/api/admin/staff/${id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
const s=adminStaffToUiStaff(item);setStaff(p=>p.map(x=>x.id===s.id?s:x));return{ok:true,message:"Saved."}}
catch(e){if(onAuthError(e))return{ok:false,message:"Your session has expired. Please sign in again."};
return{ok:false,message:e instanceof Error?e.message:"Could not save."}}},[onAuthError]);

const value=useMemo<Ctx>(()=>({applications:apps,hiredStaff:staff,pendingCount:apps.filter(a=>a.status==="Pending").length,loading,error,
refresh,submit,accept,reject,updateStaff}),[apps,staff,loading,error,refresh,submit,accept,reject,updateStaff]);
return <C.Provider value={value}>{children}</C.Provider>;}

export function useApplications(){const c=useContext(C);if(!c)throw new Error("useApplications must be used inside <ApplicationsProvider>");return c;}
