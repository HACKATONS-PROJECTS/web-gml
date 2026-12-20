/* eslint-disable @next/next/no-img-element -- photos servies par l'API Django, dimensions inconnues */
import type { UserListItem } from "@/lib/api/types";
import { STATUT, deptColor, personInitials } from "@/lib/directory";

const SIZES = { sm: "size-10 text-sm", md: "size-14 text-lg", lg: "size-24 text-3xl" };

/** Photo du collaborateur, sinon ses initiales sur la teinte de son département ; pastille si absent. */
export default function PersonAvatar({ u, size = "md" }: { u: UserListItem; size?: keyof typeof SIZES }) {
  const color = deptColor(u.departements?.[0]);
  const away = STATUT[u.statut];
  return (
    <span className={`relative inline-grid shrink-0 place-items-center rounded-full font-display font-semibold ${SIZES[size]} ${color.avatar}`}>
      {u.photo_profil ? <img src={u.photo_profil} alt="" className="size-full rounded-full object-cover" /> : personInitials(u)}
      {away && <span title={away.label} className={`absolute bottom-0 right-0 size-3.5 rounded-full ring-2 ring-white ${away.dot}`} />}
    </span>
  );
}
