import { AlertTriangle, HelpCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
};

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  destructive = false,
  loading = false,
  onConfirm,
}: ConfirmDialogProps) {
  const Icon = destructive ? AlertTriangle : HelpCircle;

  return (
    <Dialog open={open} onOpenChange={(value) => (loading ? null : onOpenChange(value))}>
      <DialogContent className="max-w-sm text-center">
        <div
          className={cn(
            "mx-auto grid size-12 place-items-center rounded-full",
            destructive
              ? "bg-destructive/10 text-destructive"
              : "bg-instagram-rose/10 text-instagram-rose",
          )}
        >
          <Icon className="size-6" />
        </div>
        <DialogTitle className="mt-4">{title}</DialogTitle>
        {description ? (
          <DialogDescription className="mt-2 leading-relaxed">
            {description}
          </DialogDescription>
        ) : null}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            onClick={() => void onConfirm()}
            disabled={loading}
          >
            {loading ? <Loader2 className="animate-spin" /> : null}
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
