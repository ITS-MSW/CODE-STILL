"use client";

import { NotificationCenter } from "@/components/blocks/notification-center";

export default function NotificationCenterPreview() {
  return (
    <NotificationCenter
      notifications={[
        { at: "2 min ago", day: "Today", id: "n1", mention: true, text: "mentioned you in #riverside: can you check booth 2?", who: "Lena Fischer" },
        { at: "40 min ago", day: "Today", id: "n2", text: "booked the Library for Dec 28 at 10:00", who: "Bosphorus Systems" },
        { at: "1 hour ago", day: "Today", id: "n3", text: "paid invoice MW-2351, €6,000", who: "Lotus Commerce" },
        { at: "Yesterday", day: "Earlier", id: "n4", mention: true, read: true, text: "assigned you OPS-482, side door reader", who: "Karim Haddad" },
        { at: "Dec 22", day: "Earlier", id: "n5", read: true, text: "signed for 4 private office seats", who: "Saffron Foods" },
      ]}
    />
  );
}
