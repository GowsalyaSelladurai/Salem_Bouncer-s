export interface Service{slug:string;icon:string;name:string;text:string}
export interface Staff{id:number;name:string;service:string;gender:string;height:number;weight:number;exp:number;spec:string;lang:string;loc:string;price:number;model:string}
export interface Booking{id:string;customer:string;service:string;date:string;status:string}
export interface Customer{name:string;phone:string;enquiries:number;bookings:number}
