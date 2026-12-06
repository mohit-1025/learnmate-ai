import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/analytics";
import { ProfileForm } from "@/components/profile-form";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const profile = user.profile;
  if (!profile) redirect("/onboarding");

  const dashboard = await getDashboardData(user);

  return (
    <ProfileForm
      initial={{
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        educationLevel: profile.educationLevel,
        branch: profile.branch,
        knowledgeLevel: profile.knowledgeLevel,
        explanationStyle: profile.explanationStyle,
        learningGoals: profile.learningGoals,
      }}
      stats={{
        learningMinutes: dashboard.stats.learningMinutes,
        completedTopics: dashboard.stats.completedTopics,
        totalTopics: dashboard.stats.totalTopics,
        streakDays: dashboard.stats.streakDays,
      }}
      thresholds={dashboard.thresholds}
    />
  );
}
