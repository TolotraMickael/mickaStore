/**
 * Preuves de paiement sans Cloud Storage.
 *
 * Firebase Storage exige désormais le forfait Blaze. En attendant, la capture
 * est redimensionnée dans le navigateur puis encodée en data URL et stockée
 * dans le document `orders/{id}` (lisible uniquement par le propriétaire et un
 * admin grâce aux règles Firestore).
 *
 * Contraintes :
 * - document Firestore limité à 1 Mio : on vise ~500 Ko encodés ;
 * - les captures d'écran mobile money sont souvent > 2 Mo d'origine.
 */

export const MAX_PROOF_SOURCE_BYTES = 5 * 1024 * 1024;
export const MAX_PROOF_DATA_LENGTH = 650_000;

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_DIMENSION = 1100;

export function validateProofFile(file: File): void {
  if (file.size > MAX_PROOF_SOURCE_BYTES) {
    throw new Error("La preuve dépasse 5 Mo.");
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Format accepté : JPG, PNG ou WebP.");
  }
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image illisible."));
    };
    image.src = url;
  });
}

/**
 * Réduit la capture (dimension max 1100 px) puis baisse la qualité JPEG
 * jusqu'à tenir sous la limite du document Firestore.
 */
export async function compressProof(
  file: File,
): Promise<{ dataUrl: string; bytes: number }> {
  validateProofFile(file);

  const image = await loadImage(file);
  const scale = Math.min(
    1,
    MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Compression d'image indisponible.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  for (const quality of [0.82, 0.7, 0.6, 0.5, 0.42, 0.35]) {
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    if (dataUrl.length <= MAX_PROOF_DATA_LENGTH) {
      return { dataUrl, bytes: Math.round((dataUrl.length * 3) / 4) };
    }
  }

  throw new Error(
    "Capture trop lourde : recadrez l'image sur la transaction puis réessayez.",
  );
}

/** Une preuve est soit un data URL, soit un ancien chemin Firebase Storage. */
export function isInlineProof(value: string): boolean {
  return value.startsWith("data:image/");
}
