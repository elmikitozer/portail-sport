// Prépare les polices avant la construction. Elles ne sont pas dans le dépôt : leur licence n'autorise pas forcément à les redistribuer.
// Hello Ketta vient de la variable HELLO_KETTA (base64) ou du dossier police/, General Sans de Fontshare, son éditeur. Sans elles, le site prend une police de secours.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const verifie = (b, sha) => { if (createHash('sha1').update(b).digest('hex') !== sha) throw new Error('fichier inattendu'); return b }
const morceaux = [1, 2, 3, 4, 5, 6].map((i) => `police/ketta-${i}.txt`)
const ketta = () => {
  const t = process.env.HELLO_KETTA || (morceaux.every(existsSync) && morceaux.map((f) => readFileSync(f, 'utf8')).join(''))
  if (!t) throw new Error('fichier absent')
  return verifie(Buffer.from(t, 'base64'), 'a5952de6b6eba1a62b547999177ad288bb8dc7da')
}
const general = async () => {
  const r = await fetch('https://cdn.fontshare.com/wf/LHQJ5KSAL7VGAEIDSTEXCCOIUKFLT2I6/GW57XUEG4ZBVMLZZTQZTGYPROITRRQ5W/JA3IZUEMJ2J6WWT2OQVJOAWDXO3YL4YG.woff2')
  return verifie(Buffer.from(await r.arrayBuffer()), '7b5937ef1917752f50e38312592f91f80f5d8ac4')
}
let css = ''
for (const [nom, fichier, prend, reglages] of [
  ['General Sans', 'general-sans.woff2', general, 'font-weight: 200 700;'],
  ['Hello Ketta', 'hello-ketta.woff2', ketta, 'size-adjust: 145%;'],
]) try {
  if (!existsSync('src/' + fichier)) writeFileSync('src/' + fichier, await prend())
  css += `@font-face { font-family: "${nom}"; src: url("./${fichier}") format("woff2"); font-display: swap; ${reglages} }\n`
  console.log(nom, ': prête')
} catch (e) { console.warn(`${nom} : ${e.message}, police de secours.`) }
writeFileSync('src/polices.css', css)
