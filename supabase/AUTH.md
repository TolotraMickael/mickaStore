# Authentification Supabase

Documente le branchement Supabase Auth **optionnel** du prototype. Le module de
paiement est traité séparément dans `supabase/PAYMENTS.md`.

## Câblage

- `index.html`, `checkout.html` et `admin.html` chargent `js/core/config.js` puis
  `js/core/SupabaseClient.js` avant `js/core/Model.js`.
- `AuthModel.isBackendEnabled()` ne vaut `true` que si `supabaseUrl` et
  `supabaseAnonKey` sont renseignés dans `config.js`.
- Backend actif : connexion, inscription, session, déconnexion et Google
  délèguent à `MickaBackend`. Backend absent : fallback `localStorage`.
- L'administration est **réservée à Supabase** : `AdminAuthModel.login()`
  passe par `MickaBackend.signInWithPassword()` puis exige
  `profiles.role === "admin"`. Sans Supabase configuré, la connexion admin
  échoue avec un message explicite. L'ancien compte local
  `admin@mickastore.mg` / `admin123` est purgé au démarrage par
  `AuthModel.init()` et n'est plus utilisable. Les sessions admin vivent en
  mémoire et durent 60 minutes.

## Cycle de session

1. `app.js` initialise les modèles puis attend en parallèle
   `AuthModel.hydrateBackendSession()` et
   `GameModel.hydrateBackendCatalog()`.
2. Si un utilisateur est présent, `UserModel.hydrateBackendPlayerProfiles()`
   charge ses UID/pseudos, puis l'interface est rendue.
3. `checkout.html` attend l'hydratation avant de vérifier l'utilisateur et
   affiche le panneau bloqué si la session est absente.
4. `login()` / `register()` mettent à jour `AuthModel.currentUser` et
   `mickastore_current_user`.
5. `AuthController` recharge ensuite les profils joueur Supabase et rafraîchit
   l'en-tête/le profil.
6. `logout()` appelle `MickaBackend.signOut()` si le backend est actif, puis
   efface la session locale.

## Session publique (non connectée)

- Supabase joignable sans session : `hydrateBackendSession()` renvoie `null`,
  efface `mickastore_current_user`, la SPA ouvre la modale d'authentification et
  le checkout reste bloqué. L'admin exige une session Supabase avec
  `profiles.role === "admin"`.
- Supabase configuré mais injoignable pendant l'hydratation : avertissement en
  console, `backendActive = false`, session locale conservée et interface
  rendue avec les données locales.
- Supabase non configuré : inscription/connexion locales, aucune requête
  réseau.
- Erreur de connexion/inscription avec un backend configuré : message français
  remonté à l'utilisateur, sans bascule silencieuse vers un compte local.
- Google :
  - backend actif et fournisseur activé : redirection OAuth Supabase ;
  - backend actif et fournisseur désactivé : message explicite ;
  - backend absent : saisie simulée de l'email/nom et création locale ;
  - backend configuré mais endpoint de configuration illisible : erreur
    remontée, pas de simulation.

## Limites et cas aux limites

- Pas de test E2E versionné : les tests Node chargent `Model.js` dans une VM
  sans DOM ni SDK Supabase. Le parcours réel a été validé manuellement le
  2026-10-31 (voir `Vérifications`), mais aucune suite navigateur n'est
  exécutée automatiquement.
- Les comptes locaux ne sont ni migrés ni synchronisés vers `profiles`. Si
  Supabase est joignable sans session, la session locale courante est effacée.
- L'administration ne fonctionne pas sans Supabase : il n'existe plus de repli
  admin local.
- Le SDK Supabase persiste sa propre session dans une clé interne du
  `localStorage` en plus des clés applicatives listées dans `AGENTS.md`.
- `AuthModel.deleteAccount()` ne supprime que l'utilisateur local ; aucune
  suppression `auth.users` n'est effectuée.
- Pas de réinitialisation de mot de passe. L'inscription avec confirmation
  email affiche un message et exige une validation manuelle.
- Une erreur de lecture de `profiles` dégrade le nom/solde/rôle vers les
  métadonnées ou les valeurs par défaut, mais ne bloque pas la connexion.
- `onAuthStateChange()` existe dans `MickaBackend` mais n'est pas abonné par
  l'application : un changement de session dans un autre onglet nécessite un
  rechargement.
- Google OAuth exige le fournisseur activé et l'URL de redirection autorisée
  dans le tableau de bord Supabase.
- Le contrôle du rôle admin côté client ne remplace pas les règles RLS ; les
  RPC et les Edge Functions restent la référence d'autorisation côté serveur.
- Les migrations ne sont pas exécutées par l'application.

## Vérifications

Validation réelle effectuée le 2026-10-31 sur le projet Supabase configuré :
session publique anonyme, refus d'identifiants invalides, connexion réussie,
lecture du profil, lecture/écriture de `player_profiles`, hydratation après
reconnexion, déconnexion et retour à la session publique. La ligne de test
`player_profiles` a été supprimée après vérification.

```bash
node --test tests/auth-model.test.js tests/game-model.test.js tests/user-model.test.js
node --test tests/admin-model.test.js
node --test tests/payment-provider.test.js
find js tests -name '*.js' -exec sh -c 'node --check "$1" || exit 1' _ {} \;
```
