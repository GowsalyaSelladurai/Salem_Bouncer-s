
export interface Service {
  slug: string;
  icon: string;
  name: string;
  text: string;
}

export interface Staff {
  id: number;
  name: string;
  image: string;
  service: string;
  gender: string;
  height: number;
  weight: number;
  exp: number;
  spec: string;
  lang: string;
  loc: string;
  price: number;
  model: string;
  hired?: boolean;
  mobile?: string;
  email?: string;
}

export interface Booking {
  id: string;
  customer: string;
  service: string;
  date: string;
  status: string;
}

export interface Customer {
  name: string;
  phone: string;
  enquiries: number;
  bookings: number;
}

export interface Application {
  id: string;
  fullName: string;
  gender: "Male" | "Female";
  mobile: string;
  email: string;
  age: number;
  address: string;
  category: string;
  experience: string;
  expYears: number;
  height: number;
  weight: number;
  details: string;
  date: string;
  status: "Pending" | "Accepted" | "Rejected";
}
