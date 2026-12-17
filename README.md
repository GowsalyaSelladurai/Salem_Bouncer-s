# Salem Bouncers – Website UI (Next.js + Tailwind CSS + TypeScript)

Frontend UI only. Mock data is used throughout: no backend, database, API or authentication logic.

## Run
```
npm install
npm run dev        # http://localhost:3000  (redirects to /customer)
npm run build && npm start
```

## Structure
```
src/
├─ app/                         Next.js routes (thin files that re-export portal pages)
│  ├─ layout.tsx, page.tsx      Root layout; "/" redirects to /customer
│  ├─ customer/                 Customer routes  → /customer, /services, /team, /booking, /gallery, /about, /contact
│  └─ admin/                    Admin routes     → /admin/login and (panel)/ dashboard, bookings, staff,
│                               availability, services, customers, finance, reports
├─ portals/
│  ├─ customer/{components,pages,layouts}
│  └─ admin/{components,pages,layouts}
├─ components/shared/           Modal, Tabs, Dropdown (used by both portals)
├─ data/mock.ts                 Dummy data
├─ types/  utils/  styles/      Shared types, helpers, global Tailwind styles
```
Customer URLs are prefixed with `/customer`, admin URLs with `/admin`.
Admin demo login: click "Sign in" (no authentication is implemented).
