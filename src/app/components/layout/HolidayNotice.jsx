"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import ChristmasCardArt from "./ChristmasCardArt";

// Carte de Noël : présente sur le site jusqu'au 3 janvier inclus, puis elle
// disparaît toute seule (pas besoin de redéployer). « Réduire » ne la retire
// pas : elle devient un petit bandeau des dates de fermeture, qui rouvre la
// carte d'un toucher. Le choix ne vaut que pour la visite en cours.
const FIN_AFFICHAGE = new Date("2027-01-04T00:00:00+01:00");
const CLE_REDUIT = "prodigelec-fetes-2026-reduit";

const sAbonner = () => () => {};
// Lu côté navigateur seulement : le serveur rend toujours « masqué », ce qui
// évite un écart d'hydratation (date et sessionStorage n'existent qu'au client).
const etatInitial = () => {
  if (new Date() >= FIN_AFFICHAGE) return "masque";
  return window.sessionStorage.getItem(CLE_REDUIT) === "1" ? "reduit" : "ouvert";
};

export default function HolidayNotice() {
  const etatNavigateur = useSyncExternalStore(sAbonner, etatInitial, () => "masque");
  const [choix, setChoix] = useState(null);
  const etat = choix ?? etatNavigateur;

  if (etat === "masque") return null;

  const changer = (nouvel) => {
    window.sessionStorage.setItem(CLE_REDUIT, nouvel === "reduit" ? "1" : "0");
    setChoix(nouvel);
  };

  if (etat === "reduit") {
    return (
      <button
        type="button"
        onClick={() => changer("ouvert")}
        aria-label="Afficher la carte de vœux et les dates de fermeture"
        className="fixed z-[9998] left-4 bottom-28 lg:bottom-6 lg:left-6 rounded-full border border-primary/50 bg-[#0b1a2a]/95 backdrop-blur-xl shadow-2xl px-4 py-2 text-left text-xs text-white/85 hover:border-primary transition-colors"
      >
        <span className="font-bold text-primary">Joyeuses fêtes</span>
        {" · "}fermé du 24/12 au 3/01, reprise le 4
      </button>
    );
  }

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
            onClick={() => changer("reduit")}
            className="rounded-xl px-4 py-2 text-sm font-semibold text-white/70 hover:text-white hover:bg-white/5 transition-colors"
          >
            Réduire
          </button>
        </div>
      </div>
    </aside>
  );
}
