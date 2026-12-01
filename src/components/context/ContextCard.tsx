"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { removeContext, selectContext } from "@/redux/features/chatContextSlice";
import { RootState } from "@/redux/store";
import { ArrowUpRight, Copy, Edit, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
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
  const dispatch = useDispatch();
  const router = useRouter();
  const selectedContextId = useSelector((state: RootState) => state?.context?.selectedContext);

  const isBuiltIn = id === "1";
  const isActive = selectedContextId === id;

  const handleUseInChat = () => {
    dispatch(selectContext({ id }));
    router.push("/chat");
  };

  const handleDeleteConfirm = () => {
    dispatch(removeContext({ id }));
    toast.success("Context deleted successfully.");
  };

  const previewText = content?.length > 140 ? `${content.slice(0, 140)}...` : content;

  return (
    <Card className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card py-5 shadow-none transition-colors hover:border-foreground/20">
      <div>
        <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
          <CardTitle className="text-base font-medium leading-snug text-foreground">{title}</CardTitle>
          <div className="flex shrink-0 items-center gap-1.5">
            {isBuiltIn && (
              <Badge variant="secondary" className="rounded-md font-mono text-[11px]">
                Built-in
              </Badge>
            )}
            {isActive && (
              <Badge className="rounded-md bg-accent-brand/15 font-mono text-[11px] text-accent-brand hover:bg-accent-brand/15">
                Active
              </Badge>
            )}
          </div>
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

          {!isBuiltIn && (
            <>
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
            </>
          )}
        </div>
      </CardFooter>

      <EditContextModal
        contextId={id}
        isOpen={isEditContextModalOpen}
        onClose={() => setIsEditContextModalOpen(false)}
      />
      <DeleteConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        title={title}
      />
    </Card>
  );
};

export default ContextCard;
