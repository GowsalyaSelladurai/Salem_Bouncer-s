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
│  ├─ customer/                 Customer routes  → /customer, /applications, /services, /team, /booking, /gallery, /about, /contact
│  └─ admin/                    Admin routes     → /admin/login and (panel)/ dashboard, bookings, staff,
│                               hire, availability, services, customers, finance, reports
├─ portals/
│  ├─ customer/{components,pages,layouts}
│  └─ admin/{components,pages,layouts}
├─ components/shared/           Modal, Tabs, Dropdown (used by both portals)
├─ context/ApplicationsContext.tsx  Frontend state: Applications → Hire → Staff workflow (localStorage, no backend)
├─ data/mock.ts                 Dummy data
├─ types/  utils/  styles/      Shared types, helpers, global Tailwind styles
```
Customer URLs are prefixed with `/customer`, admin URLs with `/admin`.
Admin demo login: click "Sign in" (no authentication is implemented).

## Applications → Hire → Staff workflow (frontend only)
1. Customer submits the form at `/customer/applications` → application is saved as **Pending**.
2. Admin sees it at `/admin/hire` (search, status tabs, gender filter, View / Hire / Reject).
3. **Hire** → status **Accepted** and the applicant appears in `/admin/staff` (tagged "New hire"). Duplicates are blocked.
4. **Reject** (with confirmation) → status **Rejected**; never added to Staff.
State lives in React context and is persisted in the browser's localStorage, so it survives reloads and syncs across tabs.
