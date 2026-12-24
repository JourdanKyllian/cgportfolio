import { ProjectEditorClient } from "@/components/admin/ProjectEditorClient";

interface EditProjectPageProps {
  readonly params: Promise<{ readonly id: string }>;
}

export default async function EditProjectPage({ params }: EditProjectPageProps) {
  const { id } = await params;
  return <ProjectEditorClient projectId={id} />;
}
