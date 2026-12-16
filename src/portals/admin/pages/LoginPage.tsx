import Link from "next/link";
export default function Login(){return(<main className="grid min-h-screen place-items-center bg-ink-soft px-4"><div className="card w-full max-w-sm"><h1 className="text-2xl">Admin <span className="text-brand-dark">Login</span></h1>
<label className="label">Username</label><input defaultValue="admin" className="input"/><label className="label">Password</label><input type="password" defaultValue="demo1234" className="input"/>
<Link href="/admin/dashboard" className="btn mt-5 block">Sign in</Link><p className="mt-3 text-xs text-stone-500">Demo screen only. Secure authentication will be added in development.</p></div></main>);}
