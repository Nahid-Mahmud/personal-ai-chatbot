"use client";

import { DeleteConfirmationModal } from "@/components/context/DeleteConfirmationModal";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/redux/errors";
import { useDeleteNotebookMutation } from "@/redux/features/notebook/notebook.api";
import type { Notebook } from "@/types/notebook";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";
import { NotebookFormModal } from "./NotebookFormModal";

interface NotebookActionsProps {
  notebook: Notebook;
  onDeleted?: () => void;
}

/** Rename and delete buttons with their dialogs. */
export function NotebookActions({ notebook, onDeleted }: NotebookActionsProps) {
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteNotebook, { isLoading: isDeleting }] = useDeleteNotebookMutation();

  const handleDeleteClose = () => {
    setDeleteError(null);
    setIsDeleteOpen(false);
  };

  const handleDeleteConfirm = async () => {
    setDeleteError(null);
    try {
      await deleteNotebook(notebook.id).unwrap();
      toast.success("Notebook deleted.");
      setIsDeleteOpen(false);
      onDeleted?.();
    } catch (err) {
      setDeleteError(getErrorMessage(err, "Failed to delete notebook. Please try again."));
    }
  };

  return (
    <div className="flex shrink-0 items-center gap-1">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setIsRenameOpen(true)}
        className="h-8 w-8 cursor-pointer rounded-lg"
        title="Rename notebook"
        aria-label={`Rename ${notebook.title}`}
      >
        <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setIsDeleteOpen(true)}
        className="h-8 w-8 cursor-pointer rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        title="Delete notebook"
        aria-label={`Delete ${notebook.title}`}
      >
        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
      </Button>

      <NotebookFormModal
        isOpen={isRenameOpen}
        onClose={() => setIsRenameOpen(false)}
        notebook={notebook}
      />
      <DeleteConfirmationModal
        isOpen={isDeleteOpen}
        onClose={handleDeleteClose}
        onConfirm={handleDeleteConfirm}
        heading="Delete Notebook"
        title={notebook.title}
        isLoading={isDeleting}
        error={deleteError}
      />
    </div>
  );
}
