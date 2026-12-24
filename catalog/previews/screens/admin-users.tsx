"use client";

import { AdminUsers } from "@/components/screens/admin-users";
import { users } from "@/demo/screens/admin-users";

export default function AdminUsersPreview() {
  return <AdminUsers orgName="Meridian Works" seats={15} users={users} />;
}
