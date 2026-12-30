"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { getErrorMessage } from "@/redux/errors";
import { clearSelectedContext, selectContext, selectSelectedContext } from "@/redux/features/chatContextSlice";
import { useDeleteContextMutation } from "@/redux/features/context/context.api";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { ArrowUpRight, Copy, Edit, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "react-toastify";
import { DeleteConfirmationModal } from "./DeleteConfirmationModal";
import { EditContextModal } from "./EditContextModal";

interface ContextCardProps {
  id: string;
  title: string;
  content: string;
}

const ContextCard = ({ id, title, content }: ContextCardProps) => {
  const [isEditContextModalOpen, setIsEditContextModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const dispatch = useAppDispatch();
  const router = useRouter();
  const selectedContextId = useAppSelector(selectSelectedContext);
  const [deleteContext, { isLoading: isDeleting }] = useDeleteContextMutation();

  const isActive = selectedContextId === id;

  const handleUseInChat = () => {
    dispatch(selectContext({ id }));
    router.push("/chat");
  };

  const handleDeleteClose = () => {
    setDeleteError(null);
    setIsDeleteModalOpen(false);
  };

  const handleDeleteConfirm = async () => {
    setDeleteError(null);
    try {
      await deleteContext(id).unwrap();
      if (selectedContextId === id) {
        dispatch(clearSelectedContext());
      }
      toast.success("Context deleted successfully.");
      setIsDeleteModalOpen(false);
    } catch (err) {
      setDeleteError(getErrorMessage(err, "Failed to delete context. Please try again."));
    }
  };

  const previewText = content?.length > 140 ? `${content.slice(0, 140)}...` : content;

  return (
    <Card className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card py-5 shadow-none transition-colors hover:border-foreground/20">
      <div>
        <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
          <CardTitle className="text-base font-medium leading-snug text-foreground">{title}</CardTitle>
          {isActive && (
            <Badge className="shrink-0 rounded-md bg-accent-brand/15 font-mono text-[11px] text-accent-brand hover:bg-accent-brand/15">
              Active
            </Badge>
          )}
        </CardHeader>

        <CardContent>
          <p className="text-sm leading-relaxed text-muted-foreground">{previewText}</p>
        </CardContent>
      </div>

      <CardFooter className="flex items-center justify-between gap-2 border-t border-border pt-3">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleUseInChat}
          className="h-8 cursor-pointer rounded-lg text-xs font-medium active:scale-[0.98]"
        >
          <span>Use in Chat</span>
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </Button>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => {
              navigator.clipboard.writeText(content);
              toast.success(`Context copied to clipboard (${title}).`);
            }}
            className="h-8 w-8 cursor-pointer rounded-lg"
            title="Copy context"
            aria-label={`Copy ${title}`}
          >
            <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setIsEditContextModalOpen(true)}
            className="h-8 w-8 cursor-pointer rounded-lg"
            title="Edit context"
            aria-label={`Edit ${title}`}
          >
            <Edit className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setIsDeleteModalOpen(true)}
            className="h-8 w-8 cursor-pointer rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            title="Delete context"
            aria-label={`Delete ${title}`}
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Button>
        </div>
      </CardFooter>

      <EditContextModal
        context={{ id, title, content }}
        isOpen={isEditContextModalOpen}
        onClose={() => setIsEditContextModalOpen(false)}
      />
      <DeleteConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={handleDeleteClose}
        onConfirm={handleDeleteConfirm}
        title={title}
        isLoading={isDeleting}
        error={deleteError}
      />
    </Card>
  );
};

export default ContextCard;
