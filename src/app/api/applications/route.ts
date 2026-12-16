import {applicationSchema} from "@/server/validation/application";
import {checkPhotoFile} from "@/server/storage/photoStorage";
import {createApplication} from "@/server/services/applicationService";
import {badRequest,clientIp,ok,route,tooLarge} from "@/server/http";
import {rateLimit} from "@/server/rateLimit";
import type {PhotoViewType} from "@prisma/client";

export const runtime="nodejs";
export const dynamic="force-dynamic";

/* Form field name → photo view type. The browser sends exactly these four file fields. */
const PHOTO_FIELDS:{field:string;view:PhotoViewType;label:string}[]=[
{field:"photoFront",view:"FRONT",label:"Front View"},{field:"photoRight",view:"RIGHT",label:"Right Side View"},
{field:"photoLeft",view:"LEFT",label:"Left Side View"},{field:"photoBack",view:"BACK",label:"Back View"}];
const MAX_BODY=4*5*1024*1024+512*1024; // four 5 MB photos + form fields

/** POST /api/applications — public. multipart/form-data with the form fields and four photos. */
export const POST=route(async(req:Request)=>{
rateLimit(`apply:${clientIp(req)}`,10,15*60_000,"Too many applications from this device. Please try again a little later.");
const len=Number(req.headers.get("content-length")||0);
if(len>MAX_BODY)throw tooLarge("The upload is too large. Each photo must be under 5 MB.");
if(!(req.headers.get("content-type")||"").includes("multipart/form-data"))throw badRequest("Please submit the application form with photos.");

let form:FormData;
try{form=await req.formData()}catch{throw badRequest("The form could not be read. Please try again.")}

const str=(k:string)=>{const v=form.get(k);return typeof v==="string"?v:undefined};
const input=applicationSchema.parse({fullName:str("fullName"),gender:str("gender"),mobile:str("mobile"),email:str("email"),age:str("age"),
address:str("address"),category:str("category"),experience:str("experience"),height:str("height"),weight:str("weight")??"",details:str("details")});

// Exactly one file per side.
const photos={} as Record<PhotoViewType,Awaited<ReturnType<typeof checkPhotoFile>>>;
for(const p of PHOTO_FIELDS){
const files=form.getAll(p.field);
if(files.length>1)throw badRequest(`Please upload only one ${p.label} photo.`,{[p.field]:"Only one photo per side."});
photos[p.view]=await checkPhotoFile(files[0],p.label,p.field);}

const application=await createApplication(input,photos);
return ok({application},201);});
