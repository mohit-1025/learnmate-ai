import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getMySubjectsData } from "@/lib/user-subjects";
import { isAiConfigured } from "@/lib/ai/client";
import { isWebResearchConfigured } from "@/lib/web/olostep";
import { MySubjectsView } from "@/components/my-subjects-view";

export default async function SubjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const sp = await searchParams;

  return (
    <MySubjectsView
      subjects={await getMySubjectsData(user.id)}
      selectedSlug={sp.subject ?? null}
      aiConfigured={isAiConfigured()}
      webConfigured={isWebResearchConfigured()}
    />
  );
}
