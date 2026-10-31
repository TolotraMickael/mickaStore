# Paiements Mobile Money

Ce document décrit le module de paiement **préparé mais non branché aux pages**.
Le storefront, `checkout.html` et `admin.html` continuent d'utiliser le flux
`localStorage` et la validation manuelle.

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

Avec la CLI :

```bash
supabase db push
```

Ou coller les fichiers dans l'éditeur SQL Supabase. `0003` convertit les anciens
statuts (`processing`, `succeeded`, `cancelled`, `expired`) avant d'ajouter la
nouvelle contrainte. Elle ajoute aussi l'unicité des références SMS par opérateur.

## Configuration frontend

Copier `Script/config.example.js` vers `Script/config.js` (fichier ignoré par
Git), puis renseigner uniquement les valeurs publiques :

```js
window.MICKASTORE_CONFIG = {
  supabaseUrl: "https://VOTRE-PROJET.supabase.co",
  supabaseAnonKey: "VOTRE_CLE_ANON_PUBLIQUE",
  paymentProvider: "mock",
  paymentSandbox: true,
};
```

Charger les scripts dans cet ordre lors du branchement futur :

```html
<script defer src="Script/config.js"></script>
<script defer src="Script/SupabaseClient.js"></script>
<script defer src="Script/PaymentProvider.js"></script>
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

Dernière vérification : 2026-10-31.

```bash
node --test tests/payment-provider.test.js
# 10/10 tests passés

npx --yes deno test --allow-env supabase/functions/_shared/payment_test.ts
# 7/7 tests passés

npx --yes deno check \
  supabase/functions/payment-create/index.ts \
  supabase/functions/payment-simulate/index.ts \
  supabase/functions/payment-webhook/index.ts \
  supabase/functions/_shared/payment_test.ts
# OK

for f in Script/*.js components/*.js tests/*.js; do node --check "$f" || exit 1; done
# OK
```

Un smoke test PostgreSQL a été exécuté avec PGlite sur les trois migrations
(avec un shim `auth.users` / `auth.uid()` / `auth.role()` et sans l'extension
`pgcrypto`, indisponible dans PGlite) : **12/12 vérifications passées**.
Il couvre la création `pending`, l'idempotence, le double paiement, le mock en
production, la réutilisation de référence, les transitions, les permissions
`service_role` et l'unicité des références SMS.

Les migrations n'ont pas encore été appliquées à un projet Supabase réel.

## Limites connues

- Aucune page n'est branchée au module.
- Les trois opérateurs réels sont des squelettes inactifs.
- Le webhook réel dépend de `verifyWebhook()` encore non implémenté.
- Une approbation de paiement ne passe pas encore les transactions à un statut
  payé : la validation métier reste celle de l'admin/localStorage.
- Les montants et transactions sont vérifiés côté serveur, mais le lien entre
  `payment_intents` et le cycle de vie des commandes reste à intégrer.
