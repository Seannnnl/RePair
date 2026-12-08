"use client";

import { useState } from "react";
import { MyRequests } from "@/components/my-requests";
import { RequestForm } from "@/components/request-form";
import { useCurrentUser } from "@/lib/current-user";

/** The Requests tab: new request form, then the user's own requests. */
export function RequestsView() {
  const { user } = useCurrentUser();
  const [refreshKey, setRefreshKey] = useState(0);
  if (!user) return null;

  return (
    <div className="space-y-8">
      <RequestForm onCreated={() => setRefreshKey((k) => k + 1)} />
      <MyRequests userId={user.id} refreshKey={refreshKey} />
    </div>
  );
}