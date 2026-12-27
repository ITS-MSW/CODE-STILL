"use client";

import { BookingsCalendar } from "@/components/screens/bookings-calendar";
import { bookingsCalendar } from "@/demo/screens/bookings-calendar";

export default function BookingsCalendarPreview() {
  return <BookingsCalendar {...bookingsCalendar} className="h-svh w-full rounded-none border-0" />;
}
