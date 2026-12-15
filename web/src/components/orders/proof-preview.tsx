import { useQuery } from "@tanstack/react-query";
import { ImageIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { getProofUrl } from "@/lib/orders-api";
import { isInlineProof } from "@/lib/proof";

/**
 * Aperçu d'une preuve de paiement.
 * - data URL compressée (mode sans Cloud Storage) : rendue directement ;
 * - ancien chemin Firebase Storage : URL signée chargée à la demande.
 */
export function ProofPreview({ path }: { path: string }) {
  const inline = isInlineProof(path);
  const query = useQuery({
    queryKey: ["proof", inline ? "inline" : path],
    queryFn: () => getProofUrl(path),
    staleTime: 10 * 60_000,
    enabled: !inline,
  });

  if (inline) {
    return (
      <a
        href={path}
        target="_blank"
        rel="noreferrer"
        className="block overflow-hidden rounded-lg border border-border"
      >
        <img
          src={path}
          alt="Preuve de paiement"
          className="max-h-64 w-full object-contain"
        />
      </a>
    );
  }

  if (query.isLoading) {
    return <Skeleton className="h-32 w-full" />;
  }
  if (query.isError || !query.data) {
    return (
      <p className="flex items-center gap-2 rounded-md bg-muted p-3 text-xs text-muted-foreground">
        <ImageIcon className="size-4" /> Preuve enregistrée (aperçu
        indisponible).
      </p>
    );
  }
  return (
    <a
      href={query.data}
      target="_blank"
      rel="noreferrer"
      className="block overflow-hidden rounded-lg border border-border"
    >
      <img
        src={query.data}
        alt="Preuve de paiement"
        className="max-h-64 w-full object-contain"
      />
    </a>
  );
}
