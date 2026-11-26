# Vetrina jeans: GitHub + Vercel + Supabase

## 1. Configurazione
I nomi delle tabelle (items, item_photos, sales) sono già impostati. In `api/config.js` puoi cambiare
gli stati da mostrare (di default solo `pronto`). Nelle variabili di Vercel imposterai il nome del bucket delle foto.

## 2. Manda il codice su GitHub
Crea un repository vuoto su github.com, poi nella cartella:

    git init
    git add .
    git commit -m "Vetrina jeans"
    git branch -M main
    git remote add origin https://github.com/TUONOME/vetrina-jeans.git
    git push -u origin main

Per scaricare sul tuo PC modifiche fatte altrove: `git pull`.

## 3. Pubblica su Vercel (gratis)
1. vercel.com → Add New → Project → importa il repository.
2. Prima di Deploy apri *Environment Variables* e aggiungi:
   - `SUPABASE_URL` (Supabase → Project Settings → API)
   - `SUPABASE_KEY` (la `service_role`, vedi sotto)
   - `SUPABASE_BUCKET` (nome del bucket delle foto in Storage)
   - `SUPABASE_BUCKET_PUBLIC` (`true` se il bucket è pubblico, altrimenti `false`)
   - `BUSINESS_ID` (facoltativo: id della tua attività, se ne hai più di una)
3. Deploy. Ad ogni `git push` Vercel ripubblica da solo.

## Chiave Supabase
- Le tue tabelle sono probabilmente protette da RLS (collegate a `user_id`): con la chiave `anon` non si vedrebbe nulla.
- Usa quindi la `service_role`: bypassa RLS. Resta nascosta su Vercel, ma NON metterla mai nel codice o su GitHub.

## Come funziona la sparizione dei venduti
La vetrina legge solo dal database e non cancella nulla. Mostra solo gli articoli con stato `pronto` e nasconde quelli presenti nella tabella `sales`. Quando nell'altro sito segni un articolo
come venduto, al ricaricamento (entro circa 30-60 secondi) non compare più qui.

Provare in locale con i dati di esempio: apri `index.html` (senza API mostra `prodotti.js`).
