import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

/**
 * Preuves de paiement côté mobile : la capture est redimensionnée puis encodée
 * en data URL (JPEG) et stockée dans `proofs/{orderId}` — même approche que le
 * web, sans Cloud Storage.
 */
export const MAX_PROOF_DATA_LENGTH = 650_000;

export async function compressProof(uri: string): Promise<string> {
  const context = ImageManipulator.manipulate(uri, {
    maxWidth: 1300,
    maxHeight: 1300,
  });
  const image = await context.renderAsync();

  for (const compress of [0.7, 0.6, 0.5, 0.4, 0.32]) {
    const result = await image.saveAsync({
      format: SaveFormat.JPEG,
      compress,
      base64: true,
    });
    if (result.base64) {
      const dataUrl = `data:image/jpeg;base64,${result.base64}`;
      if (dataUrl.length <= MAX_PROOF_DATA_LENGTH) {
        return dataUrl;
      }
    }
  }

  throw new Error(
    "Capture trop lourde : recadrez l'image sur la transaction puis réessayez.",
  );
}
