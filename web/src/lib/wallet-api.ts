import { collection, getDocs, query, where } from "firebase/firestore";
import { firebaseDb } from "@/lib/firebase";
import type { WalletTransaction } from "@/types/catalog";

export async function listWalletTransactions(
  userId: string,
): Promise<WalletTransaction[]> {
  if (!firebaseDb) return [];
  const snapshot = await getDocs(
    query(
      collection(firebaseDb, "walletTransactions"),
      where("userId", "==", userId),
    ),
  );
  return snapshot.docs
    .map((item) => {
      const data = item.data();
      return {
        id: item.id,
        type: (data.type as WalletTransaction["type"]) ?? "topup",
        amountAr: Number(data.amountAr ?? 0),
        balanceBeforeAr: Number(data.balanceBeforeAr ?? 0),
        balanceAfterAr: Number(data.balanceAfterAr ?? 0),
        label: String(data.label ?? ""),
        createdAt: Number(data.createdAt ?? 0),
      };
    })
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 50);
}
