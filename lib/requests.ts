import type { Category, MinCondition, NeedType, RequestStatus } from "@/lib/contracts";

// One request as shown in "My requests" (GET /api/requests?userId=).
export interface MyRequest {
  id: string;
  category: Category;
  needType: NeedType;
  purpose: string;
  referredBy: string | null;
  areaName: string;
  minCondition: MinCondition;
  status: RequestStatus;
  createdAt: string;
  match: {
    id: string;
    listingTitle: string;
    giverName: string;
  } | null;
}