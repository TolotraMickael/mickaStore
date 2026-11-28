// @ts-nocheck

// Copier ce fichier vers `js/core/config.js` puis renseigner les valeurs.
// La clé `publishable` (ou `anon`) est publique : elle doit être protégée par les règles RLS.
// Ne jamais mettre la clé `service_role` dans ce fichier.
window.MICKASTORE_CONFIG = {
  supabaseUrl: "https://VOTRE-PROJET.supabase.co",
  supabaseAnonKey: "VOTRE_CLE_ANON_PUBLIQUE",
  paymentProvider: "manual",
  paymentSandbox: false,
  requireBackend: false,
  whatsappPhone: "",
};
