import {CONTACT} from "@/data/mock";
export default function Footer(){return(<footer className="bg-ink-deep py-10 text-sm text-stone-400"><div className="mx-auto grid max-w-6xl gap-6 px-4 sm:grid-cols-3">
<div><h3 className="mb-2 text-brand">Salem Bouncers</h3>Professional bouncers and event management across Salem and Tamil Nadu.</div>
<div><h3 className="mb-2 text-brand">Visit</h3>{CONTACT.address}</div>
<div><h3 className="mb-2 text-brand">Reach us</h3>✉ {CONTACT.email}<br/>☎ {CONTACT.phone}<br/>Instagram · Google Reviews</div></div>
<p className="mx-auto mt-6 max-w-6xl px-4 text-xs">© Salem Bouncers · UI prototype with dummy data · Client, VIP and event photos are published only with permission.</p></footer>);}
