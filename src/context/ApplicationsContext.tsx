"use client";
import {createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from "react";
import {usePathname,useRouter} from "next/navigation";
import type {Application} from "@/types";
import type {ApiApplication,ApiSubmittedApplication} from "@/lib/api/types";
import {IDEMPOTENCY_HEADER} from "@/lib/enquiry-constants";
import {ApiRequestError,api,formatDate,toUiApplication} from "@/lib/api/client";
import {PHOTO_FIELD,PHOTO_SIDES,type PhotoBlobs} from "@/utils/applicationPhotos";

/* Shared state for the Applications (customer) ↔ Hire (admin) workflow.
   Everything is read from and written to PostgreSQL through the API routes:
     POST /api/applications                         customer submits (fields + four photos)
     GET  /api/admin/applications                   Hire screen list
     POST /api/admin/applications/:id/accept|reject Hire / Reject (creates draft StaffProfile)
   Admin data is loaded only on Admin Portal pages and refreshed every 30 s, so new
   applications appear in the Hire screen automatically. */
export type NewApplication=Omit<Application,"id"|"date"|"status"|"photos">;
export type Result={ok:boolean;message:string};
type Ctx={applications:Application[];pendingCount:number;loading:boolean;error:string|null;
refresh:()=>Promise<void>;
submit:(d:NewApplication,photos:PhotoBlobs,idempotencyKey?:string)=>Promise<Application>;
accept:(id:string)=>Promise<Result>;reject:(id:string)=>Promise<Result>};
const C=createContext<Ctx|null>(null);
const POLL_MS=30_000;

export function ApplicationsProvider({children}:{children:React.ReactNode}){
const pathname=usePathname()||"";const router=useRouter();
const pathnameRef=useRef(pathname);
pathnameRef.current=pathname;
const isAdmin=pathname.startsWith("/admin")&&pathname!=="/admin"&&!pathname.startsWith("/admin/login");
const isHirePage=pathname.startsWith("/admin/hire");
const [apps,setApps]=useState<Application[]>([]);
const [countOnlyPending,setCountOnlyPending]=useState<number|null>(null);
const [loading,setLoading]=useState(false);const [error,setError]=useState<string|null>(null);
const loaded=useRef(false);const countLoaded=useRef(false);const lastFetchedAt=useRef(0);
const inFlightList=useRef<Promise<void>|null>(null);
const inFlightCount=useRef<Promise<void>|null>(null);

const onAuthError=useCallback((e:unknown)=>{if(e instanceof ApiRequestError&&e.status===401){router.replace(`/admin/login?next=${encodeURIComponent(pathnameRef.current)}`);return true}return false},[router]);

const refresh=useCallback(async(signal?:AbortSignal)=>{
if(inFlightList.current)return inFlightList.current;
if(!loaded.current)setLoading(true);
const req=(async()=>{
try{const a=await api<{applications:ApiApplication[]}>("/api/admin/applications",{signal});
const mapped=a.applications.map(toUiApplication);
setApps(mapped);setCountOnlyPending(mapped.filter(x=>x.status==="Pending").length);setError(null);loaded.current=true;lastFetchedAt.current=Date.now()}
catch(e){if(e instanceof DOMException&&e.name==="AbortError")return;if(!onAuthError(e))setError(e instanceof Error?e.message:"Could not load data from the server.")}
finally{inFlightList.current=null;setLoading(false)}
})();
inFlightList.current=req;
return req;
},[onAuthError]);

const refreshCount=useCallback(async(signal?:AbortSignal)=>{
if(inFlightCount.current||inFlightList.current)return inFlightCount.current??inFlightList.current;
const req=(async()=>{
try{const res=await api<{pendingCount:number}>("/api/admin/applications/count",{signal});
setCountOnlyPending(res.pendingCount);countLoaded.current=true;lastFetchedAt.current=Date.now()}
catch(e){if(e instanceof DOMException&&e.name==="AbortError")return;onAuthError(e)}
finally{inFlightCount.current=null}
})();
inFlightCount.current=req;
return req;
},[onAuthError]);

useEffect(()=>{if(!isAdmin)return;
const controller=new AbortController();
if(isHirePage){
  if(!loaded.current||Date.now()-lastFetchedAt.current>=POLL_MS){void refresh(controller.signal)}
}else if(!countLoaded.current||Date.now()-lastFetchedAt.current>=POLL_MS){
  void refreshCount(controller.signal);
}
const t=setInterval(()=>{
  if(document.visibilityState!=="visible")return;
  if(Date.now()-lastFetchedAt.current<POLL_MS)return;
  if(isHirePage){void refresh(controller.signal)}else{void refreshCount(controller.signal)}
},POLL_MS);
const onFocus=()=>{
  if(Date.now()-lastFetchedAt.current<POLL_MS)return;
  if(isHirePage){void refresh(controller.signal)}else{void refreshCount(controller.signal)}
};
window.addEventListener("focus",onFocus);
return()=>{controller.abort();clearInterval(t);window.removeEventListener("focus",onFocus)}},[isAdmin,isHirePage,refresh,refreshCount]);

/* Customer submit — multipart upload of the form fields and the four photos. Throws ApiRequestError on failure. */
const submit=useCallback(async(d:NewApplication,files:PhotoBlobs,idempotencyKey?:string):Promise<Application>=>{
const fd=new FormData();
const fields:Record<string,string>={fullName:d.fullName,gender:d.gender,mobile:d.mobile,email:d.email,age:String(d.age),address:d.address,
category:d.category,experience:d.experience,height:String(d.height),weight:d.weight?String(d.weight):"",details:d.details};
Object.entries(fields).forEach(([k,v])=>fd.append(k,v));
PHOTO_SIDES.forEach(p=>{const f=files[p.side];if(f)fd.append(PHOTO_FIELD[p.side],f,f instanceof File?f.name:`${p.side}.jpg`)});
const {application:r}=await api<{application:ApiSubmittedApplication}>("/api/applications",{
  method:"POST",
  body:fd,
  ...(idempotencyKey?{headers:{[IDEMPOTENCY_HEADER]:idempotencyKey}}:{}),
});
return{...d,id:r.referenceNo,category:r.preferredCategory,mobile:r.mobileNumber,email:r.email,date:formatDate(r.createdAt),createdAt:r.createdAt,status:"Pending"}},[]);

const decide=useCallback(async(id:string,action:"accept"|"reject"):Promise<Result>=>{
const a=apps.find(x=>x.id===id||x.uuid===id);
if(!a?.uuid)return{ok:false,message:"Application not found."};
try{const r=await api<{application:ApiApplication;message:string}>(`/api/admin/applications/${a.uuid}/${action}`,{method:"POST"});
const updated=toUiApplication(r.application);
setApps(p=>p.map(x=>x.uuid===updated.uuid?updated:x));
return{ok:true,message:r.message}}
catch(e){if(onAuthError(e))return{ok:false,message:"Your session has expired. Please sign in again."};
if(e instanceof ApiRequestError&&e.status===409)refresh();
return{ok:false,message:e instanceof Error?e.message:"Something went wrong."}}},[apps,onAuthError,refresh]);
const accept=useCallback((id:string)=>decide(id,"accept"),[decide]);
const reject=useCallback((id:string)=>decide(id,"reject"),[decide]);

const pendingCount=loaded.current?apps.filter(a=>a.status==="Pending").length:(countOnlyPending??0);
const value=useMemo<Ctx>(()=>({applications:apps,pendingCount,loading,error,
refresh:()=>refresh(),submit,accept,reject}),[apps,pendingCount,loading,error,refresh,submit,accept,reject]);
return <C.Provider value={value}>{children}</C.Provider>;}

export function useApplications(){const c=useContext(C);if(!c)throw new Error("useApplications must be used inside <ApplicationsProvider>");return c;}
