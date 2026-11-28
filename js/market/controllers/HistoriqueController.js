// @ts-nocheck

export class HistoriqueController {
  static init() {
    document.querySelectorAll(".filter-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document
          .querySelectorAll(".filter-tab")
          .forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        HistoriqueView.render(tab.dataset.filter);
        HeaderView.updateHistoryBadge();
      });
    });

    const historyList = document.getElementById("history-list");
    if (historyList) {
      historyList.addEventListener("click", async (e) => {
        const copyBtn = e.target.closest(".copy-order-btn");
        if (copyBtn) {
          try {
            await navigator.clipboard.writeText(copyBtn.dataset.text);
            ToastView.show("Commande copiée");
          } catch (err) {
            ToastView.show("Copie impossible");
          }
          return;
        }
        const copyUid = e.target.closest(".copy-uid-btn");
        if (copyUid) {
          try {
            await navigator.clipboard.writeText(copyUid.dataset.text);
            ToastView.show("UID copié");
          } catch (err) {
            ToastView.show("Copie impossible");
          }
          return;
        }
        const reveal = e.target.closest(".tx-reveal-btn");
        if (reveal) {
          const target = document.getElementById(reveal.dataset.target);
          if (!target) return;
          const opening = target.classList.contains("hidden");
          target.classList.toggle("hidden");
          reveal.innerHTML = opening
            ? '<i data-lucide="eye-off" class="w-3.5 h-3.5"></i> Masquer mes accès secrets'
            : '<i data-lucide="key-round" class="w-3.5 h-3.5"></i> Afficher mes accès secrets';
          try {
            lucide.createIcons();
          } catch (err) {}
          return;
        }
        const copySecret = e.target.closest(".tx-copy-btn");
        if (copySecret) {
          try {
            await navigator.clipboard.writeText(
              decodeURIComponent(copySecret.dataset.copy || ""),
            );
            ToastView.show("Copié");
          } catch (err) {
            ToastView.show("Copie impossible");
          }
          return;
        }
        const copyAll = e.target.closest(".tx-copy-all-btn");
        if (copyAll) {
          const account = AccountStoreModel.find(copyAll.dataset.accountId);
          if (!account) return;
          const text = [
            "MickaStore — Accès " + account.game_type + " : " + account.title,
            "Méthode : " + account.login_method,
            "Email : " + account.account_email,
            "Mot de passe : " + account.account_password,
            account.recovery_email
              ? "Email de récupération : " + account.recovery_email
              : "",
            account.backup_email
              ? "Email de secours : " + account.backup_email
              : "",
          ]
            .filter(Boolean)
            .join("\n");
          try {
            await navigator.clipboard.writeText(text);
            ToastView.show("Accès copiés");
          } catch (err) {
            ToastView.show("Copie impossible");
          }
          return;
        }
      });
    }
  }
}

globalThis.HistoriqueController = HistoriqueController;
