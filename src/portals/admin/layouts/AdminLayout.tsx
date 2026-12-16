"use client";

import { useState } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen((previous) => !previous);
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#E5E5E5]">
      {/* SIDEBAR - BLACK */}
      <Sidebar
        open={sidebarOpen}
        onToggle={toggleSidebar}
      />

      {/* ADMIN DASHBOARD */}
      <div
        className={`min-h-screen min-w-0 bg-[#E5E5E5] transition-all duration-500 ease-in-out ${
          sidebarOpen
            ? "md:ml-[310px] md:w-[calc(100%-310px)]"
            : "ml-0 w-full"
        }`}
      >
        {/* TOPBAR - BLACK */}
        <Topbar />

        {/* MAIN CONTENT - GREY */}
        <main className="min-h-screen bg-[#E5E5E5] p-4 pt-20 sm:p-6 sm:pt-20 md:p-8 md:pt-8">
          {children}
        </main>
      </div>
    </div>
  );
}
