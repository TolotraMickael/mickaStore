// @ts-nocheck

export class UIDModal {
  static currentGameId = null;
  static init() {
    const modal = document.getElementById("uid-modal");
    const overlay = document.getElementById("uid-modal-overlay");
    const closeBtn = document.getElementById("btn-close-uid");
    const saveBtn = document.getElementById("btn-save-uid");
    const input = document.getElementById("uid-input");

    const close = () => {
      modal?.classList.add("hidden");
    };

    overlay?.addEventListener("click", close);
    closeBtn?.addEventListener("click", close);

    saveBtn?.addEventListener("click", () => {
      if (!this.currentGameId) return;
      const uid = input?.value || "";
      UserModel.setGameId(this.currentGameId, uid);
      ProfilView.render();
      HeaderView.render();
      close();
      ToastView.show("UID enregistré");
    });

    input?.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        saveBtn?.click();
      }
    });
  }
  static open(gameId) {
    this.currentGameId = gameId;
    const modal = document.getElementById("uid-modal");
    const game = GameModel.games.find((g) => g.id === gameId);
    const gameEl = document.getElementById("uid-modal-game");
    const input = document.getElementById("uid-input");
    if (gameEl) gameEl.textContent = game?.name || gameId;
    if (input) {
      input.value = UserModel.getGameId(gameId) || "";
      setTimeout(() => input.focus(), 150);
    }
    ModalAnimation.open(modal);
  }
}

globalThis.UIDModal = UIDModal;
