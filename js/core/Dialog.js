// @ts-nocheck

export const MickaDialog = {
  _resolve: null,
  _bound: false,
  _hasInput: false,
  _inputRequired: false,
  _validator: null,
  _prevOverflow: "",

  ensure() {
    if (this._bound) return true;
    const dialog = document.getElementById("micka-dialog");
    if (!dialog) return false;
    this._bound = true;
    document
      .getElementById("micka-dialog-overlay")
      ?.addEventListener("click", () => this._cancel());
    document
      .getElementById("micka-dialog-cancel")
      ?.addEventListener("click", () => this._cancel());
    document
      .getElementById("micka-dialog-confirm")
      ?.addEventListener("click", () => this._submit());
    document
      .getElementById("micka-dialog-input")
      ?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          this._submit();
        }
      });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this._resolve) this._cancel();
    });
    return true;
  },

  open(options = {}) {
    if (!this.ensure()) {
      if (options.input) {
        const fallback = window.prompt(
          options.message || options.title || "",
          options.value || "",
        );
        return Promise.resolve(
          fallback === null ? null : String(fallback).trim(),
        );
      }
      return Promise.resolve(
        window.confirm(options.message || options.title || ""),
      );
    }

    if (this._resolve) this._finish(this._hasInput ? null : false);

    const {
      title = "Confirmation",
      message = "",
      input = false,
      inputType = "text",
      value = "",
      placeholder = "",
      confirmText = "Confirmer",
      cancelText = "Annuler",
      required = false,
      validate = null,
      danger = false,
    } = options;

    this._hasInput = Boolean(input);
    this._inputRequired = Boolean(required);
    this._validator = typeof validate === "function" ? validate : null;

    const dialog = document.getElementById("micka-dialog");
    const titleEl = document.getElementById("micka-dialog-title");
    const messageEl = document.getElementById("micka-dialog-message");
    const inputEl = document.getElementById("micka-dialog-input");
    const errorEl = document.getElementById("micka-dialog-error");
    const confirmBtn = document.getElementById("micka-dialog-confirm");
    const cancelBtn = document.getElementById("micka-dialog-cancel");

    if (titleEl) titleEl.textContent = title;
    if (messageEl) {
      messageEl.textContent = message;
      messageEl.classList.toggle("hidden", !message);
    }
    if (inputEl) {
      inputEl.type = inputType;
      inputEl.value = value;
      inputEl.placeholder = placeholder;
      inputEl.setAttribute(
        "inputmode",
        inputType === "number" ? "decimal" : "text",
      );
      inputEl.classList.toggle("hidden", !input);
    }
    errorEl?.classList.add("hidden");
    if (confirmBtn) {
      confirmBtn.textContent = confirmText;
      confirmBtn.className = danger
        ? "flex-1 py-2.5 rounded-xl bg-instagram-red text-white text-sm font-bold hover:bg-red-600 transition-colors"
        : "flex-1 py-2.5 rounded-xl bg-instagram-blue text-white text-sm font-bold hover:bg-blue-600 transition-colors";
    }
    if (cancelBtn) cancelBtn.textContent = cancelText;

    this._prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.classList.remove("hidden");
    dialog?.classList.add("flex");

    setTimeout(() => {
      if (input && inputEl) {
        inputEl.focus();
        inputEl.select();
      } else {
        confirmBtn?.focus();
      }
    }, 30);

    return new Promise((resolve) => {
      this._resolve = resolve;
    });
  },

  confirm(options = {}) {
    return this.open({ ...options, input: false }).then(
      (value) => value === true,
    );
  },

  prompt(options = {}) {
    return this.open({ ...options, input: true });
  },

  _showError(message) {
    const errorEl = document.getElementById("micka-dialog-error");
    const inputEl = document.getElementById("micka-dialog-input");
    if (!errorEl) return;
    errorEl.textContent = message;
    errorEl.classList.remove("hidden");
    inputEl?.focus();
  },

  _submit() {
    if (!this._resolve) return;
    const inputEl = document.getElementById("micka-dialog-input");
    const value = this._hasInput ? String(inputEl?.value || "").trim() : true;
    if (this._hasInput && this._inputRequired && !value) {
      this._showError("Ce champ est obligatoire.");
      return;
    }
    if (this._hasInput && this._validator) {
      const error = this._validator(value);
      if (error) {
        this._showError(error);
        return;
      }
    }
    this._finish(value);
  },

  _cancel() {
    if (!this._resolve) return;
    this._finish(this._hasInput ? null : false);
  },

  _finish(value) {
    const resolve = this._resolve;
    this._resolve = null;
    const dialog = document.getElementById("micka-dialog");
    dialog?.classList.add("hidden");
    dialog?.classList.remove("flex");
    document.body.style.overflow = this._prevOverflow;
    if (resolve) resolve(value);
  },
};

globalThis.MickaDialog = MickaDialog;
