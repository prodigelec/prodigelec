// Connexion à l'API Google Business Profile (OAuth 2.0, application de bureau).
//
// Autorisation initiale : `npm run google -- --auth` ouvre une adresse de
// connexion Google ; une fois l'accès accordé, le jeton de rafraîchissement
// s'affiche et se colle dans .env.local (GOOGLE_REFRESH_TOKEN). Ensuite,
// chaque lancement échange ce jeton contre un accès temporaire, sans
// reconnexion.

import http from "node:http"

const SCOPE = "https://www.googleapis.com/auth/business.manage"
const PORT = 53682
const REDIRECT = `http://127.0.0.1:${PORT}`

function identifiants() {
  const { GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET: secret } = process.env
  if (!id || !secret) {
    throw new Error("GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET doivent être définis dans .env.local.")
  }
  return { id, secret }
}

async function echangerJeton(params) {
  const reponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  })
  const donnees = await reponse.json()
  if (!reponse.ok) throw new Error(`Google a refusé l'authentification : ${donnees.error_description ?? donnees.error}`)
  return donnees
}

/** Jeton d'accès valable une heure, obtenu à partir du jeton de rafraîchissement. */
export async function jetonAcces() {
  const { id, secret } = identifiants()
  if (!process.env.GOOGLE_REFRESH_TOKEN) {
    throw new Error("GOOGLE_REFRESH_TOKEN manquant : lancez d'abord `npm run google -- --auth`.")
  }
  const { access_token } = await echangerJeton({
    client_id: id,
    client_secret: secret,
    refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
    grant_type: "refresh_token",
  })
  return access_token
}

/** Autorisation unique : attend le retour de Google sur un petit serveur local. */
export async function autoriser() {
  const { id, secret } = identifiants()
  const url = "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
    client_id: id,
    redirect_uri: REDIRECT,
    response_type: "code",
    scope: SCOPE,
    access_type: "offline",
    prompt: "consent",
  })
  console.log(`Ouvrez cette adresse dans votre navigateur et connectez-vous avec le compte qui gère la fiche :\n\n${url}\n`)

  const code = await new Promise((resolve, reject) => {
    const serveur = http.createServer((req, res) => {
      const params = new URL(req.url, REDIRECT).searchParams
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
      res.end("<p>C'est bon, vous pouvez fermer cet onglet et revenir au terminal.</p>")
      serveur.close()
      if (params.get("code")) resolve(params.get("code"))
      else reject(new Error(`Autorisation refusée : ${params.get("error") ?? "inconnue"}`))
    })
    serveur.listen(PORT, "127.0.0.1")
  })

  const { refresh_token } = await echangerJeton({
    client_id: id,
    client_secret: secret,
    code,
    redirect_uri: REDIRECT,
    grant_type: "authorization_code",
  })
  console.log(`Ajoutez cette ligne dans .env.local :\n\nGOOGLE_REFRESH_TOKEN=${refresh_token}\n`)
}
