import { NotebookWorkspace } from "@/components/notebook/NotebookWorkspace";

export default async function NotebookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <NotebookWorkspace key={id} notebookId={id} />;
}
