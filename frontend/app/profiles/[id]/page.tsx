"use client";

import { useParams } from "next/navigation";
import { ProfileDetailView } from "@/components/profile-detail-view";

export default function ProfileDetailPage() {
  const params = useParams<{ id: string }>();

  return <ProfileDetailView profileId={params.id} />;
}
