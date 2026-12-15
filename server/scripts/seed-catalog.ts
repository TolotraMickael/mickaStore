/**
 * Remplit Firestore avec le catalogue MickaStore (jeux, cartes cadeaux, produits).
 *
 * Prérequis :
 *   1. Créer un compte de service Firebase (Console > Paramètres > Comptes de service)
 *      et télécharger la clé JSON.
 *   2. export GOOGLE_APPLICATION_CREDENTIALS=/chemin/vers/service-account.json
 *   3. npm run seed
 *
 * Le script est idempotent : les documents sont créés ou mis à jour.
 */
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import {
  GAMES,
  GIFTCARDS,
  PRODUCTS,
  GIFT_CARD_PRODUCTS,
} from "../../web/src/data/catalog";

const projectId = process.env.FIREBASE_PROJECT_ID;

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS && !process.env.FIREBASE_SERVICE_ACCOUNT) {
  console.error(
    "Définissez GOOGLE_APPLICATION_CREDENTIALS (clé de compte de service) avant de lancer le seed.",
  );
  process.exit(1);
}

const app = initializeApp(
  process.env.FIREBASE_SERVICE_ACCOUNT
    ? {
        credential: cert(
          JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT) as Record<
            string,
            string
          >,
        ),
        ...(projectId ? { projectId } : {}),
      }
    : projectId
      ? { projectId }
      : {},
);

const db = getFirestore(app);

async function main() {
  const batch = db.batch();

  for (const game of [...GAMES, ...GIFTCARDS]) {
    batch.set(db.collection("games").doc(game.id), game, { merge: true });
  }

  for (const product of [...PRODUCTS, ...GIFT_CARD_PRODUCTS]) {
    batch.set(db.collection("products").doc(product.id), product, {
      merge: true,
    });
  }

  await batch.commit();
  console.log(
    `Catalogue importé : ${GAMES.length + GIFTCARDS.length} jeux/cartes, ${
      PRODUCTS.length + GIFT_CARD_PRODUCTS.length
    } produits.`,
  );
}

main().catch((error) => {
  console.error("Échec du seed :", error);
  process.exit(1);
});
