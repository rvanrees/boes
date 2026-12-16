# Boes Architecten — broncode voor GitHub

Deze ZIP bevat de actuele Git-broncode van Boes Architecten, opgehaald op
16 december 2026. De broncode komt overeen met gepubliceerde websiteversie 138.
De website en de beheerinstellingen zijn voor deze export niet aangepast.

## Naar GitHub zetten

1. Pak de ZIP uit.
2. Open de map `boes-architecten`.
3. Maak in GitHub een lege repository aan.
4. Upload de bestanden en mappen uit `boes-architecten`, dus niet alleen de ZIP.
   Neem ook de verborgen configuratiebestanden `.gitignore`, `.npmrc` en de
   map `.openai` mee. Met Git worden deze automatisch meegenomen.
5. Commit de bestanden.

Met Git in de uitgepakte map, nadat je een lege repository hebt aangemaakt:

```bash
git init
git add .
git commit -m "Broncode Boes Architecten"
git branch -M main
git remote add origin https://github.com/JOUW-GEBRUIKERSNAAM/JOUW-REPOSITORY.git
git push -u origin main
```

Vervang de voorbeeld-URL door de URL van je eigen repository.
De bestaande Git-geschiedenis zit niet in deze ZIP; je begint een nieuwe historie.

## Wat zit erin?

- Alle 160 bestanden uit de broncoderepository, inclusief verborgen configuratie.
- Website, meubelpagina en beheeromgeving in `app/`, `lib/` en `components/`.
- Vormgeving, animaties en browserscripts in `public/`.
- De afbeeldingen die als bronbestanden in `public/assets/` staan.
- Databasecode en schema-migraties in `db/` en `drizzle/`.
- Code voor het contactformulier en de SMTP-koppeling.
- `package.json`, de vaste afhankelijkheden in `pnpm-lock.yaml`, buildconfiguratie,
  scripts, tests en bestaande licentiebestanden.
- `EXPORT-INFORMATIE.json` met de versie en het exacte Git-commitnummer.

Alle oorspronkelijke bronbestanden zijn ongewijzigd overgenomen. Alleen deze
uitleg en het exportoverzicht zijn toegevoegd aan de ZIP.

## Wat staat apart in de hosting?

Dit is een broncode-export. De actuele beheerinhoud en geüploade foto's worden
in de productieomgeving opgeslagen en zitten niet automatisch in de Git-broncode:

- Cloudflare D1: actuele gepubliceerde teksten, projecten, concepten,
  revisies, eigenaar en instellingen.
- Cloudflare R2: afbeeldingen die via de beheerpagina zijn geüpload
  en onder `/media/...` worden opgevraagd.
- Runtime-geheimen en e-mailinstellingen, waaronder `MAIL_ENCRYPTION_KEY`
  en het SMTP-wachtwoord.

`lib/initial-content.json` bevat de oorspronkelijke startinhoud; dit bestand
is geen export van de actuele inhoud uit de beheerpagina.
Voor een volledige verhuizing moeten de D1-inhoud en de R2-bestanden afzonderlijk
worden overgezet en de geheime instellingen opnieuw worden ingesteld.

Tijdelijke bestanden, geïnstalleerde `node_modules`, `.git`, productiegeheimen
en lokale buildbestanden zijn niet meegeleverd.

## Ontwikkeling en hosting

De website gebruikt TypeScript, React/Vinext en Cloudflare Workers met D1 en R2.
De packageconfiguratie vraagt Node.js 22.13 of nieuwer en pnpm 11.25.0.
Met die programma's beschikbaar kun je vanuit de projectmap gebruiken:

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Een build maak je met:

```bash
pnpm build
```

Voor een werkende lokale website moeten ook de lokale D1-database, migraties
en opslagbindings correct zijn ingericht. Zonder database-inrichting en data
is de broncode niet meteen een volledige kopie van de live website.

GitHub kan de broncode bewaren. Deze serverapplicatie draait niet rechtstreeks
als een statische GitHub Pages-site: de beheeromgeving, afbeeldingopslag en het
contactformulier hebben de bijbehorende servervoorzieningen nodig.

De huidige Sites-configuratie staat in `.openai/hosting.json` en `vite.config.ts`.
De namen `DB` en `BUCKET` zijn opslagbindings. Bij een andere hostingomgeving
moeten de deploymentconfiguratie en de bindings daarop worden aangesloten.

De beheeraanmelding vertrouwt identiteitsheaders van de ChatGPT Sites-dispatcher.
Bij verhuizing naar andere hosting moet deze authenticatie worden aangesloten
op een passende, vertrouwde aanmeldvoorziening; accepteer deze headers daar niet
rechtstreeks als onbeveiligde invoer van bezoekers.

Het contactformulier verstuurt via `/api/contact`; de SMTP-configuratie hoort bij
`/beheer/mail`. De opmerking in het oorspronkelijke `README.md` dat het formulier
nog geen berichten verstuurt, is verouderd. Dat README is voor brongetrouwheid
ongewijzigd opgenomen.
