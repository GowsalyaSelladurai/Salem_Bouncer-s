import {SERVICES,PACKAGES} from "@/data/mock";
export default function ServicesAdmin(){return(<><h1 className="mb-5 text-3xl">Service Categories & Packages</h1><div className="grid gap-6 lg:grid-cols-2">
<div className="card"><h3 className="mb-2">Categories</h3>{SERVICES.map(s=>(<div key={s.slug} className="flex items-center justify-between border-t py-2 text-sm"><span>{s.icon} {s.name}</span><button className="btn-o btn-sm">Edit</button></div>))}</div>
<div className="card"><h3 className="mb-2">Packages (dummy)</h3>{PACKAGES.map(p=>(<div key={p.name} className="flex items-center justify-between border-t py-2 text-sm"><span><b>{p.name}</b> · {p.detail}</span><span className="font-bold">{p.price}</span></div>))}<button className="btn btn-sm mt-3">+ Add package</button></div></div></>);}
