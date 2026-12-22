"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import ChristmasCardArt from "./ChristmasCardArt";

// Encart « Joyeuses fêtes » : affiché jusqu'à la reprise, puis il disparaît
// tout seul (pas besoin de redéployer). Fermable, le choix est mémorisé.
const FIN_AFFICHAGE = new Date("2027-01-04T00:00:00+01:00");
const CLE_FERMETURE = "prodigelec-fetes-2026-ferme";

const sAbonner = () => () => {};
// Lu côté navigateur seulement : le serveur rend toujours « masqué », ce qui
// évite un écart d'hydratation (date et localStorage n'existent qu'au client).
const doitAfficher = () =>
  new Date() < FIN_AFFICHAGE && window.localStorage.getItem(CLE_FERMETURE) !== "1";

export default function HolidayNotice() {
  const aAfficher = useSyncExternalStore(sAbonner, doitAfficher, () => false);
  const [ferme, setFerme] = useState(false);

  if (!aAfficher || ferme) return null;

  const fermer = () => {
    window.localStorage.setItem(CLE_FERMETURE, "1");
    setFerme(true);
  };

  return (
    <aside
      role="status"
      aria-label="Carte de vœux et fermeture pour les fêtes"
      className="fixed z-[9998] left-4 right-4 bottom-28 lg:bottom-6 lg:left-6 lg:right-auto lg:max-w-sm overflow-hidden rounded-2xl border border-primary/50 bg-[#0b1a2a]/95 backdrop-blur-xl shadow-2xl text-foreground"
    >
      <div className="h-28 border-b border-primary/30">
        <ChristmasCardArt />
      </div>
      <div className="p-5">
        <p className="font-sora text-xl font-bold text-primary text-center">
          Joyeux Noël et belles fêtes !
        </p>
        <p className="mt-2 text-sm leading-relaxed text-white/85 text-center">
          PRODIGELEC vous souhaite de très belles fêtes de fin d&apos;année.
        </p>
        <p className="mt-3 border-t border-white/10 pt-3 text-sm leading-relaxed text-white/85">
          L&apos;entreprise est fermée du <strong>24 décembre au 3 janvier inclus</strong>.
          Reprise le <strong>lundi 4 janvier</strong> : vos demandes envoyées d&apos;ici là
          seront traitées dès notre retour.
        </p>
        <div className="mt-4 flex items-center gap-3">
          <Link
            href="/contact"
            className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-[#0b1a2a] hover:bg-primary-light transition-colors"
          >
            Laisser une demande
          </Link>
          <button
            type="button"
            onClick={fermer}
            className="rounded-xl px-4 py-2 text-sm font-semibold text-white/70 hover:text-white hover:bg-white/5 transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </aside>
  );
}
