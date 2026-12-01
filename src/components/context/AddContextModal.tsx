"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { addContext } from "@/redux/features/chatContextSlice";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";

interface AddContextModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AddContextModal({ isOpen, onClose }: AddContextModalProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);

  const dispatch = useDispatch();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      setError("Title is required.");
      return;
    }

    if (!content.trim()) {
      setError("Context content is required.");
      return;
    }

    dispatch(addContext({ title: title.trim(), content: content.trim() }));
    toast.success("Context added successfully!");

    resetForm();
    onClose();
  };

  const resetForm = () => {
    setTitle("");
    setContent("");
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="rounded-xl border-border bg-card sm:max-w-[520px]">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">Add New Context</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-1">
            {error && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="add-title">Title</Label>
              <Input
                id="add-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., TypeScript API Reviewer"
                className="w-full rounded-lg"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="add-content">System Instructions</Label>
              <Textarea
                id="add-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Describe the role, constraints, and response style..."
                className="min-h-[150px] max-h-[300px] w-full rounded-lg"
              />
              <p className="text-xs text-muted-foreground">
                Prepended as a system message when this context is selected.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={handleClose} className="cursor-pointer rounded-lg">
              Cancel
            </Button>
            <Button
              type="submit"
              className="cursor-pointer rounded-lg bg-accent-brand text-accent-brand-foreground hover:opacity-90"
            >
              Add Context
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
