import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Images, Search, UploadCloud } from "lucide-react";
import { AdminSaveButton } from "@/components/admin/admin-ui";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type MediaCategory = "games" | "giftcards";

interface MediaFile {
  id: string;
  name: string;
  path: string;
  size: string;
  initials: string;
  category: MediaCategory;
  src?: string;
}

const MEDIA_FILES: MediaFile[] = [
  {
    id: "freefire",
    name: "freefire.webp",
    path: "/images/games/freefire.webp",
    size: "48 Ko",
    initials: "FF",
    category: "games",
    src: "/images/games/freefire.webp",
  },
  {
    id: "mlbb",
    name: "mlbb.webp",
    path: "/images/games/mlbb.webp",
    size: "52 Ko",
    initials: "ML",
    category: "games",
    src: "/images/games/mlbb.webp",
  },
  {
    id: "pubg",
    name: "pubg.webp",
    path: "/images/games/pubg.webp",
    size: "45 Ko",
    initials: "PU",
    category: "games",
    src: "/images/games/pubg.webp",
  },
  {
    id: "bloodstrike",
    name: "bloodstrike.webp",
    path: "/images/games/bloodstrike.webp",
    size: "41 Ko",
    initials: "BS",
    category: "games",
    src: "/images/games/bloodstrike.webp",
  },
  {
    id: "arenabreakout",
    name: "arenabreakout.webp",
    path: "/images/games/arenabreakout.webp",
    size: "39 Ko",
    initials: "AB",
    category: "games",
    src: "/images/games/arenabreakout.webp",
  },
  {
    id: "farlight84",
    name: "farlight84.webp",
    path: "/images/games/farlight84.webp",
    size: "44 Ko",
    initials: "F8",
    category: "games",
    src: "/images/games/farlight84.webp",
  },
  {
    id: "genshin",
    name: "genshin.webp",
    path: "/images/games/genshin.webp",
    size: "50 Ko",
    initials: "GI",
    category: "games",
    src: "/images/games/genshin.webp",
  },
  {
    id: "hsr",
    name: "hsr.webp",
    path: "/images/games/hsr.webp",
    size: "47 Ko",
    initials: "HS",
    category: "games",
    src: "/images/games/hsr.webp",
  },
  {
    id: "googleplay",
    name: "googleplay.webp",
    path: "/images/games/googleplay.webp",
    size: "24 Ko",
    initials: "GP",
    category: "giftcards",
  },
  {
    id: "appstore",
    name: "appstore.webp",
    path: "/images/games/appstore.webp",
    size: "22 Ko",
    initials: "AS",
    category: "giftcards",
  },
  {
    id: "steam",
    name: "steam.webp",
    path: "/images/games/steam.webp",
    size: "28 Ko",
    initials: "ST",
    category: "giftcards",
  },
  {
    id: "playstation",
    name: "playstation.webp",
    path: "/images/games/playstation.webp",
    size: "26 Ko",
    initials: "PS",
    category: "giftcards",
  },
];

const FILTERS: { id: "all" | MediaCategory; label: string; count: number }[] = [
  { id: "all", label: "Toutes", count: MEDIA_FILES.length },
  {
    id: "games",
    label: "Jeux",
    count: MEDIA_FILES.filter((file) => file.category === "games").length,
  },
  {
    id: "giftcards",
    label: "Cartes cadeaux",
    count: MEDIA_FILES.filter((file) => file.category === "giftcards").length,
  },
];

function MediaCard({
  file,
  selected,
  onSelect,
}: {
  file: MediaFile;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "overflow-hidden rounded-xl border bg-[var(--admin-surface-alt)] text-left transition-all",
        selected
          ? "admin-glow border-[var(--brand-rose)]"
          : "border-[var(--admin-border)] hover:border-[var(--brand-rose)]/40",
      )}
    >
      <div className="relative aspect-square w-full overflow-hidden bg-[var(--admin-bg)]">
        {file.src ? (
          <img src={file.src} alt="" className="size-full object-cover" />
        ) : (
          <span className="grid size-full place-items-center bg-brand-soft text-2xl font-black text-[var(--admin-text-muted)]">
            {file.initials}
          </span>
        )}
        {selected ? (
          <span className="admin-gradient absolute right-2 top-2 grid size-6 place-items-center rounded-full text-[var(--brand-on-solid)] shadow-lg">
            <Check className="size-3.5" />
          </span>
        ) : null}
      </div>
      <div className="px-2.5 py-2">
        <p className="truncate font-mono text-[11px] text-[var(--admin-text-secondary)]">{file.name}</p>
        <p className="text-[10px] text-[var(--admin-text-muted)]">{file.size}</p>
      </div>
    </button>
  );
}

export function MediaGalleryDialog({
  open,
  onOpenChange,
  selectedPath,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedPath: string;
  onSelect: (path: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | MediaCategory>("all");
  const [selected, setSelected] = useState(selectedPath);
  const [upload, setUpload] = useState<{
    name: string;
    path: string;
    url: string;
    size: string;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (open) setSelected(selectedPath);
  }, [open, selectedPath]);

  useEffect(
    () => () => {
      if (upload?.url) URL.revokeObjectURL(upload.url);
    },
    [upload],
  );

  const files = useMemo(() => {
    const term = search.trim().toLowerCase();
    const base = upload
      ? [
          {
            id: "upload",
            name: upload.name,
            path: upload.path,
            size: upload.size,
            initials: "UP",
            category: "games" as const,
            src: upload.url,
          },
          ...MEDIA_FILES,
        ]
      : MEDIA_FILES;
    return base.filter((file) => {
      const byFilter = filter === "all" || file.category === filter;
      const bySearch =
        !term ||
        file.name.toLowerCase().includes(term) ||
        file.path.toLowerCase().includes(term);
      return byFilter && bySearch;
    });
  }, [filter, search, upload]);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith("image/")) {
      setUploadError("Choisissez un fichier image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setUploadError("L'image ne doit pas dépasser 2 Mo.");
      return;
    }
    setUpload((current) => {
      if (current) URL.revokeObjectURL(current.url);
      const safeName = file.name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9._-]/g, "-")
        .toLowerCase();
      return {
        name: safeName,
        path: `/images/games/${safeName}`,
        url: URL.createObjectURL(file),
        size: `${Math.max(1, Math.round(file.size / 1024))} Ko`,
      };
    });
  };

  const confirm = () => {
    if (!selected) return;
    onSelect(selected);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-4xl overflow-y-auto border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 text-[var(--admin-text)] sm:p-6">
        <div className="flex items-start gap-3 pr-8">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-[var(--brand-rose)]/20 bg-[var(--brand-rose)]/10 text-[var(--brand-rose)]">
            <Images className="size-5" />
          </span>
          <div className="min-w-0">
            <DialogTitle className="text-lg font-extrabold text-[var(--admin-text)]">
              Galerie médias
            </DialogTitle>
            <DialogDescription className="mt-1 text-xs text-[var(--admin-text-muted)]">
              Sélectionnez une image existante (/images/games/) ou importez un
              nouveau fichier.
            </DialogDescription>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--admin-text-faint)]" />
            <input
              className="admin-input pl-9"
              placeholder="Rechercher un fichier (ex: freefire, mlbb)..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:pb-0">
            {FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={cn(
                  "admin-chip shrink-0",
                  filter === item.id ? "admin-chip-active" : "",
                )}
              >
                {item.label} ({item.count})
              </button>
            ))}
          </div>
        </div>

        <label
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            handleFiles(event.dataTransfer.files);
          }}
          className="mt-4 flex cursor-pointer flex-wrap items-center gap-2 rounded-xl border border-dashed border-[var(--admin-border-strong)] bg-[var(--admin-bg)] px-4 py-3 text-xs text-[var(--admin-text-muted)] transition-colors hover:border-[var(--brand-rose)]/40"
        >
          <UploadCloud className="size-5 shrink-0 text-[var(--brand-rose)]" />
          <span>Glissez-déposez une image ici ou</span>
          <span className="font-bold text-[var(--brand-rose)]">parcourez vos fichiers</span>
          <span className="ml-auto rounded-full border border-[var(--admin-border)] px-2 py-0.5 text-[10px] text-[var(--admin-text-muted)]">
            WEBP, PNG, JPG • Max 2 Mo
          </span>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => handleFiles(event.target.files)}
          />
        </label>
        {uploadError ? (
          <p className="mt-2 text-[11px] font-semibold text-red-400">{uploadError}</p>
        ) : null}

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {files.map((file) => (
            <MediaCard
              key={file.id}
              file={file}
              selected={selected === file.path}
              onSelect={() => setSelected(file.path)}
            />
          ))}
        </div>
        {files.length === 0 ? (
          <p className="py-8 text-center text-xs text-[var(--admin-text-muted)]">Aucun fichier trouvé.</p>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--admin-border)] pt-4">
          <div className="flex min-w-0 items-center gap-2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-bg)] px-3 py-2">
            <Images className="size-4 shrink-0 text-[var(--brand-rose)]" />
            <span className="truncate font-mono text-[11px] text-[var(--admin-text-secondary)]">
              {selected || "Aucune image sélectionnée"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-10 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] px-4 text-sm font-semibold text-[var(--admin-text-muted)] transition-colors hover:text-[var(--admin-text)]"
            >
              Annuler
            </button>
            <AdminSaveButton
              label="Utiliser cette image"
              icon={<Check className="size-4" />}
              onClick={confirm}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
