const ETATS = new Set(['ok', 'defaut', 'pas-teste', ''])
const ID = /^[a-z0-9-]{1,60}$/

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
})

function autorise(request, env) {
  const code = request.headers.get('X-Code-Testeur') || ''
  return Boolean(env.RECETTE_CODE) && code.trim().toLowerCase() === env.RECETTE_CODE
}

async function lireFiche(env, id) {
  return (await env.RETOURS.get('fiche:' + id, 'json')) || { etat: '', commentaires: [] }
}

export async function onRequestGet({ request, env }) {
  if (!autorise(request, env)) return json({ erreur: 'code' }, 401)
  const fiches = {}
  let cursor
  do {
    const page = await env.RETOURS.list({ prefix: 'fiche:', cursor })
    for (const cle of page.keys) fiches[cle.name.slice(6)] = await env.RETOURS.get(cle.name, 'json')
    cursor = page.list_complete ? undefined : page.cursor
  } while (cursor)
  return json({ fiches })
}

export async function onRequestPost({ request, env }) {
  if (!autorise(request, env)) return json({ erreur: 'code' }, 401)
  let corps
  try { corps = await request.json() } catch { return json({ erreur: 'corps' }, 400) }
  const { fiche, action } = corps || {}
  if (!ID.test(fiche || '')) return json({ erreur: 'fiche' }, 400)
  const donnees = await lireFiche(env, fiche)
  const maintenant = new Date().toISOString()
  if (action === 'etat') {
    if (!ETATS.has(corps.etat)) return json({ erreur: 'etat' }, 400)
    donnees.etat = corps.etat
    donnees.etatLe = maintenant
  } else if (action === 'commenter') {
    const texte = String(corps.texte || '').trim().slice(0, 4000)
    const auteur = String(corps.auteur || '').trim().slice(0, 40) || 'Anonyme'
    if (!texte) return json({ erreur: 'texte' }, 400)
    if (donnees.commentaires.length >= 200) return json({ erreur: 'plein' }, 400)
    donnees.commentaires.push({ id: crypto.randomUUID(), auteur, texte, le: maintenant })
  } else if (action === 'supprimer') {
    donnees.commentaires = donnees.commentaires.filter(c => c.id !== corps.id)
  } else {
    return json({ erreur: 'action' }, 400)
  }
  await env.RETOURS.put('fiche:' + fiche, JSON.stringify(donnees))
  return json({ fiche: donnees })
}
