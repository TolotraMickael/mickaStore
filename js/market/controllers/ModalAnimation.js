// @ts-nocheck

export class ModalAnimation {
  static open(modal) {
    if (!modal) return;
    modal.classList.remove("hidden");
    const panel = modal.querySelector(".animate-modal-in");
    const overlay = modal.querySelector(".animate-modal-overlay");
    [panel, overlay].forEach((el) => {
      if (!el) return;
      const cls = el === panel ? "animate-modal-in" : "animate-modal-overlay";
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
    });
  }
}

globalThis.ModalAnimation = ModalAnimation;
