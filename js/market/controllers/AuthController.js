// @ts-nocheck

export class AuthController {
  static init() {
    const gate = document.getElementById("auth-gate");
    if (AuthModel.currentUser) {
      gate?.classList.add("hidden");
      document.body.style.overflow = "";
    } else {
      ModalAnimation.open(gate);
      document.body.style.overflow = "hidden";
    }

    const overlay = document.getElementById("auth-modal-overlay");
    const closeBtn = document.getElementById("btn-close-auth");
    const close = () => {
      gate?.classList.add("hidden");
      document.body.style.overflow = "";
    };
    overlay?.addEventListener("click", close);
    closeBtn?.addEventListener("click", close);

    const errorBox = document.getElementById("auth-error");
    const errorMessage = document.getElementById("auth-error-message");
    const showAuthError = (message) => {
      if (!errorBox || !errorMessage) return;
      errorMessage.textContent = message;
      errorBox.classList.remove("hidden");
      errorBox.classList.add("flex");
    };
    const hideAuthError = () => {
      errorBox?.classList.add("hidden");
      errorBox?.classList.remove("flex");
    };
    const setFieldError = (el, message) => {
      if (!el) return;
      el.textContent = message;
      el.classList.remove("hidden");
      el.parentElement?.querySelector("input")?.classList.add("input-invalid");
    };
    const clearFieldError = (el) => {
      if (!el) return;
      el.classList.add("hidden");
      el.parentElement
        ?.querySelector("input")
        ?.classList.remove("input-invalid");
    };

    document.querySelectorAll("#auth-gate input").forEach((input) => {
      input.addEventListener("input", () => {
        hideAuthError();
        input.classList.remove("input-invalid");
        clearFieldError(input.parentElement?.querySelector("p[id$='-error']"));
      });
    });

    const bindPasswordToggle = (inputId, buttonId) => {
      const input = document.getElementById(inputId);
      const button = document.getElementById(buttonId);
      if (!input || !button) return;
      button.addEventListener("click", () => {
        const reveal = input.type === "password";
        input.type = reveal ? "text" : "password";
        button.setAttribute("aria-pressed", reveal ? "true" : "false");
        button.setAttribute(
          "aria-label",
          reveal ? "Masquer le mot de passe" : "Afficher le mot de passe",
        );
        button.innerHTML = `<i data-lucide="${reveal ? "eye-off" : "eye"}" class="w-4 h-4"></i>`;
        try {
          lucide.createIcons();
        } catch (e) {}
      });
    };
    bindPasswordToggle("login-password", "toggle-login-password");
    bindPasswordToggle("register-password", "toggle-register-password");

    const setAuthButtonLoading = (button, loading) => {
      if (!button) return;
      const spinner = button.querySelector("[data-auth-spinner]");
      const label = button.querySelector("[data-auth-label]");
      button.disabled = loading;
      button.setAttribute("aria-busy", loading ? "true" : "false");
      spinner?.classList.toggle("hidden", !loading);
      if (!label) return;
      if (loading) {
        label.dataset.idleLabel = label.textContent;
        label.textContent = label.dataset.loadingLabel || "Chargement…";
      } else if (label.dataset.idleLabel) {
        label.textContent = label.dataset.idleLabel;
      }
    };

    document.querySelectorAll(".auth-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        hideAuthError();
        document.querySelectorAll(".auth-tab").forEach((t) => {
          t.classList.remove(
            "active",
            "bg-white",
            "dark:bg-neutral-950",
            "text-instagram-text",
            "dark:text-neutral-100",
            "shadow-sm",
          );
          t.classList.add(
            "text-instagram-textSecondary",
            "dark:text-neutral-400",
          );
        });
        tab.classList.add(
          "active",
          "bg-white",
          "dark:bg-neutral-950",
          "text-instagram-text",
          "dark:text-neutral-100",
          "shadow-sm",
        );
        tab.classList.remove(
          "text-instagram-textSecondary",
          "dark:text-neutral-400",
        );
        if (tab.dataset.tab === "login") {
          const loginDiv = document.getElementById("auth-login");
          const regDiv = document.getElementById("auth-register");
          regDiv?.classList.add("hidden");
          loginDiv?.classList.remove("hidden");
          loginDiv?.classList.remove("animate-fade-in");
          void loginDiv?.offsetWidth;
          loginDiv?.classList.add("animate-fade-in");
        } else {
          const loginDiv = document.getElementById("auth-login");
          const regDiv = document.getElementById("auth-register");
          loginDiv?.classList.add("hidden");
          regDiv?.classList.remove("hidden");
          regDiv?.classList.remove("animate-fade-in");
          void regDiv?.offsetWidth;
          regDiv?.classList.add("animate-fade-in");
        }
      });
    });

    document.querySelectorAll(".auth-tab.active").forEach((t) => {
      t.classList.add(
        "bg-white",
        "dark:bg-neutral-950",
        "text-instagram-text",
        "dark:text-neutral-100",
        "shadow-sm",
      );
      t.classList.remove(
        "text-instagram-textSecondary",
        "dark:text-neutral-400",
      );
    });
    document.querySelectorAll(".auth-tab:not(.active)").forEach((t) => {
      t.classList.add("text-instagram-textSecondary", "dark:text-neutral-400");
    });

    document.getElementById("btn-login")?.addEventListener("click", async () => {
      const email = document.getElementById("login-email").value.trim();
      const password = document.getElementById("login-password").value;
      const emailErr = document.getElementById("login-email-error");
      const passErr = document.getElementById("login-password-error");
      hideAuthError();
      let hasError = false;
      if (!email) {
        setFieldError(emailErr, "Veuillez saisir votre adresse email.");
        hasError = true;
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError(emailErr, "Adresse email invalide.");
        hasError = true;
      } else {
        clearFieldError(emailErr);
      }
      if (!password) {
        setFieldError(passErr, "Veuillez saisir votre mot de passe.");
        hasError = true;
      } else {
        clearFieldError(passErr);
      }
      if (hasError) return;
      const loginButton = document.getElementById("btn-login");
      setAuthButtonLoading(loginButton, true);
      try {
        await AuthModel.login({ email, password });
        hideAuthError();
        document.getElementById("auth-gate")?.classList.add("hidden");
        document.body.style.overflow = "";
        UserModel.applyUser(AuthModel.currentUser);
        await UserModel.hydrateBackendPlayerProfiles();
        HeaderView.render();
        ProfilView.render();
        ToastView.show("Connexion réussie");
      } catch (e) {
        const message =
          e.message || "Connexion impossible. Vérifiez vos informations.";
        if (message.toLowerCase().includes("incorrect")) {
          if (AuthModel.isBackendEnabled()) {
            setFieldError(passErr, "Email ou mot de passe incorrect.");
          } else {
            const userExists = AuthModel.users.some(
              (u) => u.email === email.toLowerCase(),
            );
            if (userExists) {
              setFieldError(passErr, "Mot de passe incorrect.");
            } else {
              setFieldError(emailErr, "Aucun compte ne correspond à cet email.");
            }
          }
        } else {
          showAuthError(message);
        }
      } finally {
        setAuthButtonLoading(loginButton, false);
      }
    });

    document.getElementById("btn-register")?.addEventListener("click", async () => {
      const name = document.getElementById("register-name").value.trim();
      const email = document.getElementById("register-email").value.trim();
      const password = document.getElementById("register-password").value;
      const nameErr = document.getElementById("register-name-error");
      const emailErr = document.getElementById("register-email-error");
      const passErr = document.getElementById("register-password-error");
      hideAuthError();
      let hasError = false;
      if (!name) {
        setFieldError(nameErr, "Veuillez saisir votre nom complet.");
        hasError = true;
      } else {
        clearFieldError(nameErr);
      }
      if (!email) {
        setFieldError(emailErr, "Veuillez saisir votre adresse email.");
        hasError = true;
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError(emailErr, "Adresse email invalide.");
        hasError = true;
      } else {
        clearFieldError(emailErr);
      }
      if (!password) {
        setFieldError(passErr, "Veuillez saisir votre mot de passe.");
        hasError = true;
      } else {
        clearFieldError(passErr);
      }
      if (hasError) return;
      const registerButton = document.getElementById("btn-register");
      setAuthButtonLoading(registerButton, true);
      try {
        await AuthModel.register({ name, email, password, provider: "local" });
        hideAuthError();
        document.getElementById("auth-gate")?.classList.add("hidden");
        document.body.style.overflow = "";
        UserModel.applyUser(AuthModel.currentUser);
        await UserModel.hydrateBackendPlayerProfiles();
        HeaderView.render();
        ProfilView.render();
        ToastView.show("Compte créé avec succès");
      } catch (e) {
        const message =
          e.message || "Inscription impossible. Vérifiez vos informations.";
        if (message.toLowerCase().includes("déjà utilisé")) {
          setFieldError(emailErr, message);
        } else {
          showAuthError(message);
        }
      } finally {
        setAuthButtonLoading(registerButton, false);
      }
    });

    document
      .getElementById("btn-google-login")
      ?.addEventListener("click", async () => {
        hideAuthError();
        try {
          const user = await AuthModel.loginWithGoogle();
          if (user) {
            hideAuthError();
            document.getElementById("auth-gate")?.classList.add("hidden");
            document.body.style.overflow = "";
            UserModel.applyUser(user);
            await UserModel.hydrateBackendPlayerProfiles();
            HeaderView.render();
            ProfilView.render();
            ToastView.show("Connexion Google réussie");
          }
        } catch (e) {
          showAuthError(e.message || "Connexion Google impossible. Réessayez.");
        }
      });
  }
}

globalThis.AuthController = AuthController;
