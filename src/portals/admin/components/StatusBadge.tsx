const C:Record<string,string>={Pending:"bg-yellow-100 text-yellow-800",Confirmed:"bg-green-100 text-green-800",Completed:"bg-green-100 text-green-800",Cancelled:"bg-red-100 text-red-800"};
export default function StatusBadge({status}:{status:string}){return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${C[status]||"bg-stone-200 text-stone-700"}`}>{status}</span>;}
