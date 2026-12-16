import { create } from "zustand";

export type DialogState = {
  visible: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm?: () => void | Promise<void>;
};

export type DialogOptions = Omit<DialogState, "visible">;

type DialogStore = DialogState & {
  show: (options: DialogOptions) => void;
  hide: () => void;
};

export const useDialogStore = create<DialogStore>((set) => ({
  visible: false,
  title: "",
  description: undefined,
  confirmLabel: "Confirmer",
  cancelLabel: "Annuler",
  destructive: false,
  onConfirm: undefined,
  show: (state) => set({ ...state, visible: true }),
  hide: () =>
    set({
      visible: false,
      title: "",
      description: undefined,
      confirmLabel: "Confirmer",
      cancelLabel: "Annuler",
      destructive: false,
      onConfirm: undefined,
    }),
}));
