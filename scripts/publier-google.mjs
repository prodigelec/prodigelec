// Publie les réalisations du site sur la fiche Google Business Profile.
//
// Même principe que publier-facebook.mjs : la source est
// src/app/data/realisations.js, et les réalisations déjà publiées sont
// mémorisées dans scripts/google-publies.json pour qu'aucune ne parte deux fois.
// Pour chaque réalisation : un post « Nouveautés » (texte, photo principale,
// bouton « En savoir plus » vers la fiche du site), puis toutes ses photos
// ajoutées à la fiche, catégorie « Au travail ».
//
// Usage (depuis la racine du repo) :
//   npm run google -- --auth             autorisation unique, affiche GOOGLE_REFRESH_TOKEN
//   npm run google -- --lister           affiche les identifiants de compte et de fiche
//   npm run google -- --dry-run          aperçu de ce qui serait publié, sans rien envoyer
//   npm run google                       publie la plus ancienne réalisation pas encore publiée
//   npm run google -- --max 3            en publie jusqu'à 3
//   npm run google -- --slug <slug>      publie une réalisation précise
//   npm run google -- --init             marque toutes les réalisations actuelles comme
//                                        déjà publiées (pour ne publier ensuite que les nouvelles)
//
// Variables à définir dans .env.local (jamais commité) :
//   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET   identifiants OAuth « application de bureau »
//   GOOGLE_REFRESH_TOKEN                     obtenu avec --auth
//   GBP_ACCOUNT_ID, GBP_LOCATION_ID          obtenus avec --lister (chiffres seuls)
//
// Google télécharge les photos depuis leur adresse sur prodigelec.fr : une
// réalisation ne peut donc partir qu'une fois en ligne (fusionnée dans main).

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { realisations } from "../src/app/data/realisations.js"
import { autoriser, jetonAcces } from "./google-auth.mjs"

const ICI = path.dirname(fileURLToPath(import.meta.url))
const FICHIER_ETAT = path.join(ICI, "google-publies.json")
const SITE = "https://www.prodigelec.fr"
const API_V4 = "https://mybusiness.googleapis.com/v4"
const LONGUEUR_MAX = 1500

const args = process.argv.slice(2)
const option = (nom) => args.includes(nom)
const valeur = (nom) => { const i = args.indexOf(nom); return i >= 0 ? args[i + 1] : undefined }
const DRY_RUN = option("--dry-run")
const MAX = Number(valeur("--max") ?? 1)
const SLUG = valeur("--slug")

// ── État ─────────────────────────────────────────────────────────────────────

const lireEtat = () => (fs.existsSync(FICHIER_ETAT) ? JSON.parse(fs.readFileSync(FICHIER_ETAT, "utf8")) : {})
const ecrireEtat = (etat) => fs.writeFileSync(FICHIER_ETAT, JSON.stringify(etat, null, 2) + "\n")

// ── Texte du post ────────────────────────────────────────────────────────────

/**
 * Google refuse les posts avec un numéro de téléphone et limite le texte à
 * 1 500 caractères. Comme sur Facebook : aucun prix, et un visuel généré par
 * IA reste présenté comme une illustration.
 */
function texteDuPost(r) {
  const tout = `${r.titre} ${r.description}`
  if (/\d[\d\s.,]*\s?(€|euros?)\b/i.test(tout)) {
    throw new Error(`« ${r.slug} » contient un prix : retirez-le du site avant de publier.`)
  }
  if (/(?:\+33|0)[1-9](?:[\s.-]?\d{2}){4}/.test(tout)) {
    throw new Error(`« ${r.slug} » contient un numéro de téléphone, refusé par Google.`)
  }
  const lignes = [r.titre, "", r.description, "", `Intervention à ${r.ville} (${r.departementCode}).`]
  if (/^illustration/i.test(r.imageAlt ?? "")) lignes.push("Image d'illustration.")
  const texte = lignes.join("\n")
  if (texte.length > LONGUEUR_MAX) {
    throw new Error(`« ${r.slug} » fait ${texte.length} caractères, Google en accepte ${LONGUEUR_MAX}.`)
  }
  return texte
}

const photosDe = (r) => [{ src: r.image, alt: r.imageAlt }, ...(r.photos ?? []).map((p) => ({ src: p.src, alt: p.legende ?? p.alt }))]

async function verifierEnLigne(src) {
  const reponse = await fetch(`${SITE}${src}`, { method: "HEAD" })
  if (!reponse.ok || !reponse.headers.get("content-type")?.startsWith("image/")) {
    throw new Error(`photo pas encore en ligne (${SITE}${src}) : fusionnez d'abord la réalisation dans main.`)
  }
}

// ── Appels à l'API ───────────────────────────────────────────────────────────

async function appel(url, jeton, corps) {
  const reponse = await fetch(url, {
    method: corps ? "POST" : "GET",
    headers: { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" },
    body: corps ? JSON.stringify(corps) : undefined,
  })
  const donnees = await reponse.json().catch(() => ({}))
  if (!reponse.ok) throw new Error(`Google a refusé la requête : ${donnees.error?.message ?? reponse.status}`)
  return donnees
}

async function lister() {
  const jeton = await jetonAcces()
  const { accounts = [] } = await appel("https://mybusinessaccountmanagement.googleapis.com/v1/accounts", jeton)
  for (const compte of accounts) {
    console.log(`\nCompte « ${compte.accountName} » → GBP_ACCOUNT_ID=${compte.name.split("/")[1]}`)
    const { locations = [] } = await appel(
      `https://mybusinessbusinessinformation.googleapis.com/v1/${compte.name}/locations?readMask=name,title`,
      jeton,
    )
    for (const fiche of locations) console.log(`  Fiche « ${fiche.title} » → GBP_LOCATION_ID=${fiche.name.split("/")[1]}`)
  }
}

const baseFiche = () => `${API_V4}/accounts/${process.env.GBP_ACCOUNT_ID}/locations/${process.env.GBP_LOCATION_ID}`

async function publierPost(r, jeton) {
  const post = await appel(`${baseFiche()}/localPosts`, jeton, {
    languageCode: "fr-FR",
    topicType: "STANDARD",
    summary: texteDuPost(r),
    callToAction: { actionType: "LEARN_MORE", url: `${SITE}/realisations/${r.slug}` },
    media: [{ mediaFormat: "PHOTO", sourceUrl: `${SITE}${r.image}` }],
  })
  return post.name
}

async function ajouterPhoto(photo, jeton) {
  await appel(`${baseFiche()}/media`, jeton, {
    mediaFormat: "PHOTO",
    locationAssociation: { category: "AT_WORK" },
    sourceUrl: `${SITE}${photo.src}`,
    description: photo.alt,
  })
}

// ── Programme ────────────────────────────────────────────────────────────────

if (option("--auth")) { await autoriser(); process.exit(0) }
if (option("--lister")) { await lister(); process.exit(0) }

const etat = lireEtat()

if (option("--init")) {
  const date = new Date().toISOString()
  for (const r of realisations) etat[r.slug] ??= { publieLe: date, postId: null, init: true }
  if (DRY_RUN) console.log(`[aperçu] ${realisations.length} réalisations seraient marquées comme déjà publiées.`)
  else { ecrireEtat(etat); console.log(`${realisations.length} réalisations marquées comme déjà publiées.`) }
  process.exit(0)
}

const candidates = SLUG
  ? realisations.filter((r) => r.slug === SLUG)
  : [...realisations].filter((r) => !etat[r.slug]).sort((a, b) => a.date.localeCompare(b.date)).slice(0, MAX)

if (SLUG && candidates.length === 0) { console.error(`Aucune réalisation « ${SLUG} ».`); process.exit(1) }
if (candidates.length === 0) { console.log("Rien à publier : toutes les réalisations sont déjà sur la fiche Google."); process.exit(0) }
if (!DRY_RUN && (!process.env.GBP_ACCOUNT_ID || !process.env.GBP_LOCATION_ID)) {
  console.error("GBP_ACCOUNT_ID et GBP_LOCATION_ID doivent être définis dans .env.local (voir --lister).")
  process.exit(1)
}

const jeton = DRY_RUN ? null : await jetonAcces()
let erreurs = 0
for (const r of candidates) {
  try {
    const texte = texteDuPost(r)
    for (const photo of photosDe(r)) await verifierEnLigne(photo.src)
    if (DRY_RUN) {
      console.log(`\n───── [aperçu] ${r.slug}  —  ${photosDe(r).length} photo(s), lien ${SITE}/realisations/${r.slug}\n${texte}`)
      continue
    }
    // L'état est enregistré dès le post créé : une photo refusée ensuite ne
    // doit pas provoquer un second post au prochain lancement.
    const postId = await publierPost(r, jeton)
    etat[r.slug] = { publieLe: new Date().toISOString(), postId, photos: [] }
    ecrireEtat(etat)
    console.log(`Publié : ${r.slug} (${postId})`)
    for (const photo of photosDe(r)) {
      try {
        await ajouterPhoto(photo, jeton)
        etat[r.slug].photos.push(photo.src)
        ecrireEtat(etat)
      } catch (e) {
        erreurs++
        console.error(`  Photo non ajoutée (${photo.src}) : ${e.message}`)
      }
    }
  } catch (e) {
    erreurs++
    console.error(`Échec pour ${r.slug} : ${e.message}`)
  }
}
process.exit(erreurs ? 1 : 0)
