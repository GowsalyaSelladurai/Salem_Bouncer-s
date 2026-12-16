import { AdminAuthProvider } from "@/context/AdminAuthContext";
import type { AdminUserProfile } from "@/lib/api/auth-client";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

export default function AdminLayout({
  children,
  initialAdmin = null,
}: {
  children: React.ReactNode;
  initialAdmin?: AdminUserProfile | null;
}) {
  return (
    <AdminAuthProvider initialAdmin={initialAdmin}>
      <div className="md:flex">
        <Sidebar />
        <div className="min-w-0 flex-1">
          <Topbar />
          <main className="p-4 md:p-8">{children}</main>
        </div>
      </div>
    </AdminAuthProvider>
  );
}
