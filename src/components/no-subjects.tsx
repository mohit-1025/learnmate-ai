import Link from "next/link";
import { BookOpenCheck, Plus } from "lucide-react";
import { EmptyState } from "@/components/ui";

export function NoSubjectsNotice({
  feature,
  description,
}: {
  feature: string;
  description?: string;
}) {
  return (
    <EmptyState
      icon={<BookOpenCheck size={22} />}
      title={`Add a subject to use the ${feature}`}
      description={
        description ??
        "LearnMate only builds tutors, assessments, quizzes, roadmaps and analytics for the subjects in your My Subjects list. Add one — almost anything can be learned."
      }
      action={
        <Link href="/subjects" className="btn-primary btn-sm">
          <Plus size={14} /> Go to My Subjects
        </Link>
      }
    />
  );
}
