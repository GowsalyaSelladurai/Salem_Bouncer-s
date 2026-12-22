"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, RefreshCw } from "lucide-react";
import Dropdown from "@/components/shared/Dropdown";
import { api, ApiRequestError } from "@/lib/api/client";
import { useAdminAuth } from "@/context/AdminAuthContext";

interface TopbarProps {
  onMenuToggle: () => void;
}

interface AdminNotificationItem {
  id: string;
  type: "ENQUIRY_CREATED" | "BOOKING_CREATED" | "APPLICATION_CREATED";
  title: string;
  message: string;
  href: string;
  referenceNumber: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

interface NotificationsPayload {
  notifications: AdminNotificationItem[];
  unreadCount: number;
}

const POLL_MS = 30_000;

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 60_000) return "Just now";
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function Topbar({ onMenuToggle }: TopbarProps) {
  const router = useRouter();
  const { admin, logout, loggingOut } = useAdminAuth();

  const isSuperAdmin = admin?.role === "SUPER_ADMIN";

  const displayName = isSuperAdmin
    ? "Super Admin"
    : admin?.name?.trim() || "Admin";

  const avatar = isSuperAdmin
    ? "S"
    : displayName.charAt(0).toUpperCase();

  const profileItems = [
    ...(isSuperAdmin
      ? [
        {
          label: "Manage Admins",
          href: "/admin/admins",
        },
      ]
      : []),
    {
      label: "Dashboard",
      href: "/admin/dashboard",
    },
    {
      label: "Commission settings",
      href: "/admin/finance",
    },
    {
      label: "Logout",
      onClick: async () => {
        if (loggingOut) return;
        await logout();
      },
    },
  ];
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const inFlightRef = useRef<Promise<void> | null>(null);
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    statusTimerRef.current = setTimeout(() => {
      setStatusMessage(null);
    }, 3000);
  }, []);

  const loadNotifications = useCallback(async (signal?: AbortSignal, isManual = false) => {
    if (inFlightRef.current) return inFlightRef.current;

    if (isManual) {
      setRefreshing(true);
      setStatusMessage(null);
    }

    const run = (async () => {
      try {
        const data = await api<NotificationsPayload>("/api/admin/notifications?limit=15", {
          signal,
        });
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
        setError(null);
        if (isManual) {
          showStatus("Notifications refreshed.");
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (err instanceof ApiRequestError && err.status === 401) return;
        setError(err instanceof Error ? err.message : "Unable to load notifications.");
      } finally {
        setLoading(false);
        setRefreshing(false);
        inFlightRef.current = null;
      }
    })();

    inFlightRef.current = run;
    return run;
  }, [showStatus]);

  useEffect(() => {
    const controller = new AbortController();
    void loadNotifications(controller.signal);

    const timer = setInterval(() => {
      void loadNotifications(controller.signal);
    }, POLL_MS);

    const onFocus = () => {
      void loadNotifications(controller.signal);
    };
    window.addEventListener("focus", onFocus);

    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    };
  }, [loadNotifications]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleNotificationClick = async (item: AdminNotificationItem) => {
    setOpen(false);

    if (!item.isRead) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      try {
        const res = await api<{ unreadCount: number }>("/api/admin/notifications", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "markRead", id: item.id }),
        });
        setUnreadCount(res.unreadCount);
      } catch {
        // Refresh on next poll if marking read fails transiently.
      }
    }

    router.push(item.href);
  };

  const handleMarkAllRead = async () => {
    if (markingAll || refreshing || unreadCount === 0) return;
    setMarkingAll(true);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await api<{ updatedCount: number; unreadCount: number }>("/api/admin/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "markAllRead" }),
      });
      const nowIso = new Date().toISOString();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true, readAt: n.readAt ?? nowIso })));
      setUnreadCount(res.unreadCount);
      showStatus("All notifications marked as read.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update notifications.");
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <header className="relative z-40 flex h-16 min-h-16 items-center justify-between overflow-visible border-b border-[#E9A12A]/30 bg-[#75602F] px-4 shadow-[0_8px_35px_rgba(0,0,0,0.25)]">

      {/* Background glow */}
      <div className="pointer-events-none absolute left-1/4 top-0 h-full w-64 bg-[#F3C66D]/[0.08] blur-[70px]" />

      {/* CLICKABLE HEADER LOGO */}
      <button
        type="button"
        onClick={onMenuToggle}
        aria-label="Open or close admin sidebar"
        title="Open / Close Menu"
        className="relative flex items-center gap-2 rounded-xl text-left transition-all duration-300 hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3C66D]"
      >
        <div className="relative flex h-[48px] w-[48px] shrink-0 items-center justify-center">
          <Image
            src="/videos/images/salem-bouncers-logo.png"
            alt="Salem Bouncers Logo"
            width={200}
            height={200}
            priority
            className="h-full w-full scale-[1.8] object-contain drop-shadow-[0_0_12px_rgba(243,198,109,0.35)]"
          />
        </div>

        <div>
          <h1 className="font-header text-sm font-semibold tracking-tight text-white md:text-base">
            Salem <span className="text-[#E6B325]">Bouncers</span>
          </h1>

          <div className="mt-0.5 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E9A12A] shadow-[0_0_8px_#E9A12A]" />

            <p className="text-[9px] font-semibold uppercase tracking-[2.5px] text-white/40">
              Admin Control Center
            </p>
          </div>
        </div>
      </button>

      {/* RIGHT SIDE ACTIONS */}
      <div className="relative flex items-center gap-2 md:gap-3">

        {/* NOTIFICATIONS */}
        <div
          ref={bellRef}
          className="relative rounded-lg border border-[#F3C66D]/40 bg-[#263B3C]/20 p-0.5 transition-all duration-300 hover:border-[#F3C66D] hover:bg-[#263B3C]/30"
        >
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
            className="flex items-center gap-2 rounded-lg border bg-white px-3 py-1.5 text-sm text-[#111111]"
          >
            <Bell className="h-4 w-4 text-[#8B6508]" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#E6B325] px-1.5 py-0.5 text-xs font-bold leading-none text-[#111111]">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
            <span aria-hidden="true">▾</span>
          </button>

          {open && (
            <div
              role="menu"
              className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-[#E6B325]/40 bg-white text-[#111111] shadow-xl sm:w-96"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-[#111111] px-3.5 py-2.5 text-white">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#E6B325]">
                    Notifications
                  </span>
                  <span className="rounded-full bg-[#292929] px-2 py-0.5 text-[11px] font-medium text-[#F3C66D]">
                    {unreadCount} unread
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={refreshing || loading}
                    onClick={() => void loadNotifications(undefined, true)}
                    aria-label="Refresh notifications"
                    title="Refresh notifications"
                    className="inline-flex items-center gap-1 rounded border border-[#E6B325]/30 px-2 py-1 text-xs font-medium text-[#F3C66D] transition-colors hover:border-[#E6B325] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
                    <span>{refreshing ? "Refreshing…" : "Refresh"}</span>
                  </button>

                  <button
                    type="button"
                    disabled={markingAll || refreshing || unreadCount === 0}
                    onClick={() => void handleMarkAllRead()}
                    aria-label="Mark all notifications as read"
                    className="inline-flex items-center gap-1 rounded border border-[#E6B325]/30 px-2 py-1 text-xs font-medium text-[#F3C66D] transition-colors hover:border-[#E6B325] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    <span>{markingAll ? "Updating…" : "Mark all as read"}</span>
                  </button>
                </div>
              </div>

              {statusMessage && !error && (
                <p className="border-b border-stone-200 bg-[#FFF9E6] px-3.5 py-1.5 text-[11px] font-medium text-[#8B6508]">
                  {statusMessage}
                </p>
              )}

              <div className="max-h-80 overflow-y-auto divide-y divide-stone-100">
                {loading ? (
                  <p className="px-4 py-6 text-center text-xs text-stone-500">
                    Loading notifications…
                  </p>
                ) : error ? (
                  <div className="px-4 py-4 text-center">
                    <p className="text-xs text-red-600">{error}</p>
                    <button
                      type="button"
                      onClick={() => void loadNotifications(undefined, true)}
                      className="mt-2 text-xs font-semibold text-[#8B6508] underline"
                    >
                      Retry
                    </button>
                  </div>
                ) : notifications.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-stone-500">
                    No notifications yet.
                  </p>
                ) : (
                  notifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      onClick={() => void handleNotificationClick(item)}
                      className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-stone-100 ${item.isRead ? "bg-white" : "bg-[#FFF9E6]"
                        }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.isRead ? "bg-stone-300" : "bg-[#E6B325]"
                          }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p
                            className={`truncate text-xs ${item.isRead ? "font-medium text-stone-700" : "font-semibold text-[#111111]"
                              }`}
                          >
                            {item.title}
                          </p>
                          <span className="shrink-0 text-[10px] text-stone-400">
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs text-stone-600">
                          {item.message}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* LOGGED-IN ADMIN PROFILE */}
        <div className="flex items-center gap-2 rounded-lg border border-[#F3C66D]/40 bg-[#263B3C]/20 p-0.5 transition-all duration-300 hover:border-[#F3C66D]">

          <div className="hidden h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#E6B325] to-[#8B6508] text-lg font-bold text-black shadow-[0_0_15px_rgba(212,160,23,0.2)] sm:flex">
            {avatar}
          </div>

          <Dropdown
            label={
              isSuperAdmin
                ? "👑 Super Admin"
                : `👤 ${displayName}`
            }
            items={profileItems}
          />
        </div>
      </div>

      {/* Bottom gold highlight */}
      <div className="pointer-events-none absolute bottom-0 left-0 h-[1px] w-full bg-gradient-to-r from-transparent via-[#F3C66D]/80 to-transparent" />
    </header>
  );
}