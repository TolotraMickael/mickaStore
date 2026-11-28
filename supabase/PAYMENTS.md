# Paiements Mobile Money

Ce document décrit le module de paiement automatisé **préparé mais non branché aux pages**.
Le mode production retenu est la validation manuelle : `submit_account_payment`
enregistre la preuve, puis `admin_validate_transaction` et
`admin_reject_transaction` statuent côté serveur. Les pages n'utilisent ni
`payment_intents` ni les Edge Functions.

## Architecture

```text
Frontend PaymentService
  -> payment-create (JWT utilisateur)
       -> adaptateur fournisseur (mock / mvola / orange / airtel)
       -> RPC create_payment_intent (service_role)
            -> public.payment_intents

payment-simulate (sandbox uniquement, JWT utilisateur)
  -> RPC update_payment_intent_status (service_role)

Webhook fournisseur réel (sans JWT, HMAC x-micka-signature)
  -> adaptateur.verifyWebhook / parseWebhook
  -> RPC update_payment_intent_status (service_role)
```

Le navigateur ne reçoit que la clé `anon`. `SUPABASE_SERVICE_ROLE_KEY` reste
dans les Edge Functions.

## Statuts

```text
pending -> submitted -> approved
   |          |
   +----------+--> rejected
   +----------+--> failed
```

`approved`, `rejected` et `failed` sont terminaux. Les transitions sont
contrôlées côté frontend, côté Edge et en PostgreSQL.

Chaque tentative est enregistrée dans `public.payment_intents` avec son
`provider`, `provider_ref`, `environment`, `created_by`, ses transactions et son
payload brut. La clé d'idempotence et la référence fournisseur sont uniques.

## Migrations

Appliquer dans l'ordre :

1. `supabase/migrations/0001_init.sql`
2. `supabase/migrations/0002_seed.sql`
3. `supabase/migrations/0003_payment_attempts.sql`
4. `supabase/migrations/0004_security_hardening.sql`
5. `supabase/migrations/0005_manual_payment_hardening.sql`
6. `supabase/migrations/0006_proof_storage.sql`
7. `supabase/migrations/0007_reservation_cron.sql`

Avec la CLI :

```bash
supabase db push
```

Ou coller les fichiers dans l'éditeur SQL Supabase. `0003` convertit les anciens
statuts (`processing`, `succeeded`, `cancelled`, `expired`) avant d'ajouter la
nouvelle contrainte. Elle ajoute aussi l'unicité des références SMS par opérateur.
`0005` durcit le flux manuel : contrôle d'expiration de la réservation,
notification admin/SMS à la soumission, rejet verrouillé et traçabilité serveur
du dévoilement des identifiants. `0006` crée le bucket privé `account-proofs` et
ses policies RLS (chemin `<buyer_id>/<group_id>/<account_id>.jpg`). `0007`
planifie l'expiration des réservations chaque minute si `pg_cron` est disponible.

## Configuration frontend

Copier `js/core/config.example.js` vers `js/core/config.js` (fichier ignoré par
Git), puis renseigner uniquement les valeurs publiques :

```js
window.MICKASTORE_CONFIG = {
  supabaseUrl: "https://VOTRE-PROJET.supabase.co",
  supabaseAnonKey: "VOTRE_CLE_ANON_PUBLIQUE",
  paymentProvider: "manual",
  paymentSandbox: false,
  requireBackend: true,
};
```

En production, `paymentSandbox` reste `false` et `requireBackend: true` empêche
la fusion avec d'éventuelles transactions `localStorage` obsolètes. Le
développement local sans backend peut garder `requireBackend: false`.

Charger les scripts dans cet ordre lors du branchement futur :

```html
<script defer src="js/core/config.js"></script>
<script defer src="js/core/SupabaseClient.js"></script>
<script defer src="js/core/PaymentProvider.js"></script>
```

`payment-create` exige une session Supabase Auth réelle. L'authentification
simulée actuelle de MickaStore ne fournit pas de JWT Supabase : le branchement
des pages devra d'abord relier `AuthModel` à Supabase Auth, ou rester en mode
mock local.

## Variables d'environnement Edge

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `SUPABASE_URL` | injecté par Supabase | URL du projet |
| `SUPABASE_ANON_KEY` | injecté par Supabase | vérification du JWT utilisateur |
| `SUPABASE_SERVICE_ROLE_KEY` | injecté par Supabase | accès serveur contrôlé |
| `PAYMENT_SANDBOX` | `false` | `true` autorise uniquement le mock et le simulateur |
| `PAYMENT_ALLOWED_ORIGIN` | `*` | origine CORS autorisée, à restreindre en production |
| `PAYMENT_WEBHOOK_SECRET` | absent | secret HMAC SHA-256 du webhook |
| `MVOLA_ENABLED` | `false` | active l'adaptateur MVola |
| `ORANGE_ENABLED` | `false` | active l'adaptateur Orange Money |
| `AIRTEL_ENABLED` | `false` | active l'adaptateur Airtel Money |

Le mock est refusé en production par le frontend, les Edge Functions **et** la
RPC PostgreSQL. Ne jamais définir `PAYMENT_SANDBOX=true` en production.

## Déploiement des Edge Functions

```bash
supabase secrets set \
  PAYMENT_SANDBOX=true \
  PAYMENT_ALLOWED_ORIGIN=http://localhost:8000 \
  PAYMENT_WEBHOOK_SECRET=un-secret-long-et-aleatoire

supabase functions deploy payment-create
supabase functions deploy payment-simulate
supabase functions deploy payment-webhook --no-verify-jwt
```

`payment-create` et `payment-simulate` vérifient eux-mêmes le JWT utilisateur.
`payment-webhook` est déployé sans JWT mais exige une signature HMAC
`x-micka-signature` calculée sur le corps brut.

## Adaptateurs réels

`mvola.ts`, `orange.ts` et `airtel.ts` exposent le contrat commun mais restent
**inactifs** :

- `createPayment()` échoue tant que `*_ENABLED` n'est pas `true` ;
- `verifyWebhook()` renvoie `false`, donc le webhook répond `501` ;
- les appels HTTP et secrets propres à chaque opérateur restent à implémenter.

Ne pas activer un fournisseur réel avant d'avoir implémenté et testé son
adaptateur, ses credentials, sa vérification de signature et ses règles de
réconciliation.

## Utilisation (module uniquement)

```js
const intent = await PaymentService.createIntent({
  transactionIds: ["TRX-1"],
  amountAr: 10000,
  currency: "MGA",
  operator: "Yas",
  phone: "034 00 000 00",
});

await PaymentService.simulate(intent.id, "approve");
```

Sans backend Supabase configuré, seul `PaymentService` + mock local fonctionne.
Avec un backend, les tentatives sont écrites dans `payment_intents`.

## Vérifications effectuées

Dernière vérification : 2026-11-28.

```bash
node --test tests/payment-provider.test.js
# 10/10 tests passés

node --test tests/auth-model.test.js tests/game-model.test.js tests/user-model.test.js tests/admin-model.test.js tests/payment-provider.test.js
# 46/46 tests passés

npx --yes deno test --allow-env supabase/functions/_shared/payment_test.ts
# 7/7 tests passés

npx --yes deno check \
  supabase/functions/payment-create/index.ts \
  supabase/functions/payment-simulate/index.ts \
  supabase/functions/payment-webhook/index.ts \
  supabase/functions/_shared/payment_test.ts
# OK

find js tests -name '*.js' -exec sh -c 'node --check "$1" || exit 1' _ {} \;
# OK
```

Un smoke test PostgreSQL a été exécuté avec PGlite sur les sept migrations
(avec un shim `auth.users` / `auth.uid()` / `auth.role()` et sans l'extension
`pgcrypto`, indisponible dans PGlite) : **12/12 vérifications passées**, plus un
smoke test du flux manuel (soumission, validation, rejet, notifications et SMS).
Il couvre la création `pending`, l'idempotence, le double paiement, le mock en
production, la réutilisation de référence, les transitions, les permissions
`service_role` et l'unicité des références SMS.

Les migrations `0001` à `0007` sont appliquées au projet Supabase réel.

## Limites connues

- Production : validation manuelle via `submit_account_payment` et les RPC admin, avec notifications, SMS et audit écrits par `0005`.
- En mode `requireBackend: true`, les comptes, transactions, notifications,
  commandes top-up, solde, audit, SMS et preuves de paiement sont lus depuis
  Supabase. Les preuves sont envoyées dans le bucket privé `account-proofs` puis
  affichées via des URL signées ; le mode local garde les `data:` base64.
- Le rechargement du portefeuille n'est pas automatisé : en production le solde
  doit être crédité par l'administrateur. Le faux rechargement local est
  désactivé quand `requireBackend: true`.
- L'expiration des réservations est appelée par le client et, si `pg_cron` est
  disponible, par un cron serveur toutes les minutes.
- Aucune page n'est branchée au module `payment_intents`.
- Les trois opérateurs réels sont des squelettes inactifs.
- Le webhook réel dépend de `verifyWebhook()` encore non implémenté.
- Les montants et transactions sont vérifiés côté serveur, mais le lien entre
  `payment_intents` et le cycle de vie des commandes reste à intégrer.
