export type AdminAttentionKind = "vendor" | "support" | "rating";

export type AdminAttentionItem = {
  key: string;
  kind: AdminAttentionKind;
  title: string;
  body: string;
  href: string;
  createdAt: string;
  unread: boolean;
};

export type AdminAttention = {
  unreadCount: number;
  vendorsPendingReview: number;
  supportAwaiting: number;
  ratingsUnread: number;
  items: AdminAttentionItem[];
};
