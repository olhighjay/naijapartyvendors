"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import {
  markAdminNotificationsReadAction,
  markAllAdminNotificationsReadAction,
  markRatingsPageSeenAction,
} from "@/app/actions/notifications";
import type { AdminAttention } from "@/types/admin-attention";

type AdminAttentionContextValue = AdminAttention & {
  refresh: () => Promise<void>;
  markRead: (keys: string[]) => Promise<void>;
  markAllRead: () => Promise<void>;
};

const AdminAttentionContext = createContext<AdminAttentionContextValue | null>(
  null,
);

const EMPTY: AdminAttention = {
  unreadCount: 0,
  vendorsPendingReview: 0,
  supportAwaiting: 0,
  ratingsUnread: 0,
  items: [],
};

export function AdminAttentionProvider({
  initial,
  children,
}: {
  initial: AdminAttention;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [attention, setAttention] = useState(initial);
  const [seenInitial, setSeenInitial] = useState(initial);
  if (initial !== seenInitial) {
    setSeenInitial(initial);
    setAttention(initial);
  }

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/attention", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as AdminAttention;
      setAttention(data);
    } catch {
      // Keep the last known snapshot if polling fails.
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void refresh();
    }, 45_000);
    function onFocus() {
      void refresh();
    }
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  useEffect(() => {
    if (pathname !== "/admin/ratings") return;
    void markRatingsPageSeenAction()
      .then(setAttention)
      .catch(() => undefined);
  }, [pathname]);

  const markRead = useCallback(async (keys: string[]) => {
    setAttention((current) => {
      const keySet = new Set(keys);
      const items = current.items.map((item) =>
        keySet.has(item.key) ? { ...item, unread: false } : item,
      );
      return {
        ...current,
        items,
        unreadCount: items.filter((item) => item.unread).length,
      };
    });
    const next = await markAdminNotificationsReadAction(keys);
    setAttention(next);
  }, []);

  const markAllRead = useCallback(async () => {
    setAttention((current) => ({
      ...current,
      unreadCount: 0,
      items: current.items.map((item) => ({ ...item, unread: false })),
    }));
    const next = await markAllAdminNotificationsReadAction();
    setAttention(next);
  }, []);

  const value = useMemo(
    () => ({ ...attention, refresh, markRead, markAllRead }),
    [attention, refresh, markRead, markAllRead],
  );

  return (
    <AdminAttentionContext.Provider value={value}>
      {children}
    </AdminAttentionContext.Provider>
  );
}

export function useAdminAttention() {
  const value = useContext(AdminAttentionContext);
  if (!value) {
    return {
      ...EMPTY,
      refresh: async () => undefined,
      markRead: async () => undefined,
      markAllRead: async () => undefined,
    };
  }
  return value;
}
