"use client";
import { useRef } from "react";
import { ImagePlus, Star, Trash2 } from "lucide-react";
import { Button, Card, useToast } from "@/components/materiel/ui";
import { getErrorMessage, type Equipement } from "@/lib/materiel/api";
import { useRemoveEquipementImage, useSetMainEquipementImage, useUploadEquipementImages } from "@/lib/materiel/queries";
import { tr } from "@/lib/i18n-core";

const MAX_MB = 5;

/** Gestion de la galerie d'un équipement (gestionnaires) : ajout multiple, image principale, suppression. */
export function EquipementImagesCard({ e }: { e: Equipement }) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadEquipementImages();
  const remove = useRemoveEquipementImage();
  const setMain = useSetMainEquipementImage();
  const busy = upload.isPending || remove.isPending || setMain.isPending;
  const images = e.images ?? [];

  const onPick = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (input.current) input.current.value = "";
    if (!files.length) return;
    const bad = files.find((f) => !f.type.startsWith("image/") || f.size > MAX_MB * 1024 * 1024);
    if (bad) {
      toast.error(tr("materiel.image_refusee", "Image refusée"), tr("materiel.x_doit_etre_une_image_de_x_mo_maximum", { name: bad.name, MAX_MB }, "« {name} » doit être une image de {MAX_MB} Mo maximum."));
      return;
    }
    upload.mutate(
      { id: e.id_equipement, files },
      { onSuccess: () => toast.success(files.length > 1 ? tr("materiel.images_ajoutees", "Images ajoutées") : tr("materiel.image_ajoutee", "Image ajoutée")), onError: (err) => toast.error(tr("materiel.ajout_impossible", "Ajout impossible"), getErrorMessage(err)) },
    );
  };

  return (
    <Card
      title={tr("materiel.images", "Images")}
      actions={
        <>
          <input ref={input} type="file" accept="image/*" multiple hidden onChange={(ev) => onPick(ev.target.files)} />
          <Button size="sm" variant="secondary" icon={<ImagePlus size={15} aria-hidden />} loading={upload.isPending} disabled={busy} onClick={() => input.current?.click()}>
            {tr("materiel.ajouter", "Ajouter")}</Button>
        </>
      }
    >
      {images.length === 0 ? (
        <p className="text-sm text-fg-muted">{tr("materiel.aucune_image_dans_la_galerie_ajoutez", "Aucune image dans la galerie. Ajoutez des photos pour aider à reconnaître le matériel.")}</p>
      ) : (
        <ul className="grid grid-cols-3 gap-2">
          {images.map((img) => (
            <li key={img.id_image} className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-surface-2">
              {img.image_url && (
                // eslint-disable-next-line @next/next/no-img-element -- médias Django servis hors next/image
                <img src={img.image_url} alt={img.legende || e.nom} className="size-full object-cover" />
              )}
              <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-ink/80 to-transparent p-1.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                <button
                  type="button"
                  disabled={busy}
                  aria-label={tr("materiel.definir_comme_image_principale", "Définir comme image principale")}
                  title={tr("materiel.definir_comme_image_principale", "Définir comme image principale")}
                  onClick={() =>
                    setMain.mutate(
                      { id: e.id_equipement, imageId: img.id_image },
                      { onSuccess: () => toast.success(tr("materiel.image_principale_mise_a_jour", "Image principale mise à jour")), onError: (err) => toast.error(tr("materiel.action_impossible", "Action impossible"), getErrorMessage(err)) },
                    )
                  }
                  className="grid size-7 place-items-center rounded-md bg-white/90 text-fg hover:bg-white disabled:opacity-50"
                >
                  <Star size={14} aria-hidden />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  aria-label={tr("materiel.supprimer_l_image", "Supprimer l’image")}
                  title={tr("materiel.supprimer_l_image", "Supprimer l’image")}
                  onClick={() =>
                    remove.mutate(
                      { id: e.id_equipement, imageId: img.id_image },
                      { onSuccess: () => toast.success(tr("materiel.image_supprimee", "Image supprimée")), onError: (err) => toast.error(tr("materiel.suppression_impossible", "Suppression impossible"), getErrorMessage(err)) },
                    )
                  }
                  className="grid size-7 place-items-center rounded-md bg-white/90 text-danger hover:bg-white disabled:opacity-50"
                >
                  <Trash2 size={14} aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
