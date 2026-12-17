"use client";
import Dropdown from "@/components/shared/Dropdown";
export default function Topbar(){return(<div className="flex items-center justify-between border-b bg-white px-4 py-3 md:px-8"><p className="text-sm text-stone-500">Salem Bouncers · Admin Portal</p>
<div className="flex items-center gap-3"><Dropdown label="🔔 3" items={[{label:"New enquiry SB-1044",href:"/admin/bookings"},{label:"Quotation viewed SB-1041",href:"/admin/bookings"},{label:"Staff clash resolved",href:"/admin/availability"}]}/>
<Dropdown label="👤 Admin" items={[{label:"Dashboard",href:"/admin/dashboard"},{label:"Commission settings",href:"/admin/finance"},{label:"Logout",href:"/admin/login"}]}/></div></div>);}
