import type {Service,Staff,Booking,Customer} from "@/types";
export const SERVICES:Service[]=[
{slug:"celebrity-vip-bouncers",icon:"⭐",name:"Celebrity & VIP Bouncers",text:"Close protection and crowd control for high-profile guests and appearances."},
{slug:"wedding-events",icon:"💍",name:"Wedding Events",text:"Complete wedding event management with trained, well-presented staff."},
{slug:"stage-decoration",icon:"🎭",name:"Stage Decoration",text:"Custom stage, entrance and backdrop designs for every occasion."},
{slug:"welcome-girls",icon:"💐",name:"Welcome Girls",text:"Courteous hosts to greet and guide your guests."},
{slug:"lady-bouncers",icon:"🛡️",name:"Lady Bouncers",text:"Female security staff for women-focused events and venues."},
{slug:"pso",icon:"🎖️",name:"PSO",text:"Personal security officers for individuals and families."}];
export const STAFF:Staff[]=[
{id:1,name:"Arjun K.",service:"Celebrity & VIP Bouncers",gender:"Male",height:182,weight:88,exp:6,spec:"Close protection",lang:"Tamil, English, Hindi",loc:"Salem",price:4500,model:"Consultancy"},
{id:2,name:"Vikram S.",service:"Celebrity & VIP Bouncers",gender:"Male",height:188,weight:96,exp:9,spec:"Crowd control",lang:"Tamil, English",loc:"Erode",price:5500,model:"Package"},
{id:3,name:"Priya R.",service:"Lady Bouncers",gender:"Female",height:170,weight:64,exp:4,spec:"Women-event security",lang:"Tamil, English",loc:"Salem",price:3500,model:"Package"},
{id:4,name:"Divya M.",service:"Welcome Girls",gender:"Female",height:165,weight:55,exp:3,spec:"Guest reception",lang:"Tamil, English, Telugu",loc:"Salem",price:2500,model:"Package"},
{id:5,name:"Karthik P.",service:"PSO",gender:"Male",height:178,weight:82,exp:8,spec:"Personal protection",lang:"Tamil, English",loc:"Namakkal",price:5000,model:"Consultancy"},
{id:6,name:"Sandhya L.",service:"Lady Bouncers",gender:"Female",height:172,weight:66,exp:5,spec:"VIP escort",lang:"Tamil, Kannada",loc:"Salem",price:3800,model:"Consultancy"},
{id:7,name:"Naveen T.",service:"Wedding Events",gender:"Male",height:180,weight:85,exp:5,spec:"Wedding security",lang:"Tamil, English",loc:"Salem",price:3000,model:"Package"},
{id:8,name:"Meena V.",service:"Welcome Girls",gender:"Female",height:163,weight:52,exp:2,spec:"Event hosting",lang:"Tamil, English",loc:"Attur",price:2200,model:"Package"}];
export const PACKAGES=[{name:"Silver",detail:"1 bouncer · up to 4 hours",price:"₹4,000"},{name:"Gold",detail:"3 bouncers · up to 6 hours",price:"₹12,000"},{name:"Platinum",detail:"6 staff + stage setup · full day",price:"₹35,000"}];
export const STATUSES=["Pending","Under Review","Quotation Shared","Confirmed","Staff Assigned","Completed","Cancelled"];
export const BOOKINGS:Booking[]=[
{id:"SB-1044",customer:"Mohan R.",service:"Wedding Events",date:"15 Jan 2027",status:"Under Review"},
{id:"SB-1042",customer:"Rahul M.",service:"Wedding Events",date:"12 Jan 2027",status:"Pending"},
{id:"SB-1041",customer:"Anitha C.",service:"Lady Bouncers",date:"09 Jan 2027",status:"Quotation Shared"},
{id:"SB-1039",customer:"Studio 9 Events",service:"Celebrity & VIP Bouncers",date:"03 Jan 2027",status:"Staff Assigned"},
{id:"SB-1036",customer:"Dr. Sathish",service:"PSO",date:"28 Dec 2026",status:"Confirmed"},
{id:"SB-1030",customer:"Hari & Co",service:"Stage Decoration",date:"20 Dec 2026",status:"Completed"},
{id:"SB-1028",customer:"Latha N.",service:"Welcome Girls",date:"18 Dec 2026",status:"Cancelled"}];
export const CUSTOMERS:Customer[]=[{name:"Rahul M.",phone:"98xxx 10001",enquiries:2,bookings:1},{name:"Anitha C.",phone:"98xxx 10002",enquiries:1,bookings:1},{name:"Studio 9 Events",phone:"98xxx 10003",enquiries:5,bookings:4}];
export const CONTACT={address:"Ammapet Colony, Mariyappanagar, Salem, Tamil Nadu – 636014",email:"rksalembouncers@gmail.com",phone:"+91 00000 00000"};
