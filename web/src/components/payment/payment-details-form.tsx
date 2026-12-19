import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Copy, ImagePlus, Phone, ShieldCheck, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useStoreSettings } from "@/hooks/use-store-settings";
import { getEnabledPaymentOperators, getOperator, type OperatorId } from "@/lib/payment";
import { cn } from "@/lib/utils";

export interface PaymentFormValues {
  operator: OperatorId;
  senderName: string;
  senderPhone: string;
  transactionRef: string;
}

interface PaymentDetailsFormProps {
  values: PaymentFormValues;
  onChange: (values: PaymentFormValues) => void;
  proofFile: File | null;
  onProofChange: (file: File | null) => void;
  disabled?: boolean;
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      aria-label={`Copier ${value}`}
    >
      {copied ? (
        <Check className="size-3.5 text-instagram-green" />
      ) : (
        <Copy className="size-3.5" />
      )}
    </button>
  );
}

export function PaymentDetailsForm({
  values,
  onChange,
  proofFile,
  onProofChange,
  disabled = false,
}: PaymentDetailsFormProps) {
  const { t } = useTranslation();
  const settings = useStoreSettings();
  const operators = useMemo(() => getEnabledPaymentOperators(settings), [settings]);
  const operator = getOperator(values.operator, settings) ?? operators[0];
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!operators.length) return;
    if (!operators.some((item) => item.id === values.operator)) {
      onChange({ ...values, operator: operators[0].id });
    }
  }, [operators, onChange, values]);

  useEffect(() => {
    if (!proofFile) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(proofFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [proofFile]);

  const set = <K extends keyof PaymentFormValues>(
    key: K,
    value: PaymentFormValues[K],
  ) => onChange({ ...values, [key]: value });

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-semibold">Opérateur de paiement</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {operators.map((item) => {
            const active = item.id === values.operator;
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => set("operator", item.id)}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-lg border p-2.5 text-center transition-all focus-ring",
                  active
                    ? "border-instagram-rose bg-brand-soft ring-2 ring-instagram-rose/20"
                    : "border-border bg-card hover:border-instagram-rose/40",
                  disabled && "opacity-60",
                )}
                aria-pressed={active}
              >
                <img
                  src={item.image}
                  alt=""
                  className="size-8 object-contain"
                />
                <span className="text-[11px] font-semibold leading-tight">
                  {item.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {operator ? (
        <div className="rounded-lg border border-instagram-green/30 bg-instagram-green/5 p-3 text-sm">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-instagram-green">
            <ShieldCheck className="size-3.5" /> Numéro de paiement
          </p>
          <p className="mt-1 flex items-center gap-1.5 font-mono text-base font-bold">
            <Phone className="size-4" /> {operator.number}
            <CopyButton value={operator.number.replace(/\s/g, "")} />
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Au nom de {operator.holder}. Envoyez le montant exact puis
            renseignez la référence ci-dessous.
          </p>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Nom de l'expéditeur
          <Input
            value={values.senderName}
            onChange={(event) => set("senderName", event.target.value)}
            placeholder="Nom sur le compte mobile money"
            required
            disabled={disabled}
            className="mt-1"
          />
        </label>
        <label className="block text-sm font-medium">
          Téléphone expéditeur
          <Input
            type="tel"
            inputMode="tel"
            value={values.senderPhone}
            onChange={(event) => set("senderPhone", event.target.value)}
            placeholder="03x xx xxx xx"
            required
            disabled={disabled}
            className="mt-1"
          />
        </label>
      </div>

      <label className="block text-sm font-medium">
        Référence de la transaction
        <Input
          value={values.transactionRef}
          onChange={(event) => set("transactionRef", event.target.value)}
          placeholder="Ex : 1234567890"
          required
          disabled={disabled}
          className="mt-1 font-mono"
        />
      </label>

      <div>
        <p className="text-sm font-medium">
          Preuve de paiement{" "}
          <span className="text-xs font-normal text-muted-foreground">
            (capture SMS, JPG/PNG, 5 Mo max)
          </span>
        </p>
        {proofFile && preview ? (
          <div className="mt-2 flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-2">
            <img
              src={preview}
              alt="Aperçu de la preuve"
              className="size-14 rounded-md object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">{proofFile.name}</p>
              <p className="text-[11px] text-muted-foreground">
                {(proofFile.size / 1024).toFixed(0)} Ko
              </p>
            </div>
            <button
              type="button"
              onClick={() => onProofChange(null)}
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Retirer la preuve"
            >
              <X className="size-4" />
            </button>
          </div>
        ) : (
          <label className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 px-4 py-5 text-sm text-muted-foreground transition-colors hover:border-instagram-rose/50 hover:text-foreground">
            <ImagePlus className="size-5" />
            Ajouter une capture
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              disabled={disabled}
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                onProofChange(file);
              }}
            />
          </label>
        )}
      </div>

      <p className="flex items-start gap-1.5 rounded-md bg-muted px-3 py-2 text-[11px] text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-instagram-green" />
        {t("game.checkoutSoon")} Votre commande est vérifiée manuellement par
        l'équipe entre 08h et 22h.
      </p>
    </div>
  );
}
