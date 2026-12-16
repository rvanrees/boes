# Boes Architecten

Website van [Boes Architecten](https://www.boesarchitecten.nl): een architectuurportfolio met een meubelpagina, een contactformulier en een eigen beheeromgeving op `/beheer`.

De site is gebouwd met ChatGPT Sites en draait op Cloudflare Workers (React/Vinext, D1-database, R2-opslag).

## Projectstructuur

| Map / bestand | Inhoud |
| --- | --- |
| `app/` | Routes: publieke site (`route.ts`), meubels, voorbeeldweergave, beheer, API, media, sitemap en robots.txt |
| `lib/` | CMS-logica, rendering van de site (`site-template.html`, `render.ts`), SEO, mail/SMTP en de startinhoud |
| `components/ui/` | De UI-componenten die de beheeromgeving gebruikt (shadcn/ui) |
| `public/` | Stylesheet, browserscripts, favicon en de vaste afbeeldingen in `assets/` |
| `db/`, `drizzle/` | Databaseschema en migraties (Drizzle ORM, Cloudflare D1) |
| `tests/` | Tests voor CMS, mail, SEO en leesbare HTML |
| `build/`, `scripts/`, `.openai/` | Build- en hostingconfiguratie van ChatGPT Sites |
| `vendor/` | Meegeleverde shadcn-Tailwind-stijlen |

## Ontwikkelen

Vereist Node.js 22.13 of nieuwer en pnpm 11.25.0 (bijvoorbeeld via `corepack`).

```bash
pnpm install --frozen-lockfile
pnpm dev          # ontwikkelserver op http://localhost:5173
pnpm build        # productiebuild
pnpm typecheck    # TypeScript-controle
pnpm lint         # ESLint
pnpm test         # CMS-, mail- en SEO-tests (SQLite-testdatabase, geen productiedata)
```

Voor een volledig werkende lokale site moeten ook de lokale D1-database (migraties uit `drizzle/`) en de opslagbindings zijn ingericht. Migraties zijn na publicatie onveranderlijk: maak voor schemawijzigingen een nieuwe migratie met `pnpm db:generate`.

## Inhoud beheren

Log op `/beheer` in met het ChatGPT-account van de eigenaar. Projecten, teksten, startfoto's, het portret en het favicon zijn daar aanpasbaar.

- **Concept opslaan** bewaart wijzigingen in D1.
- **Voorbeeld** (`/voorbeeld`) toont het opgeslagen concept, alleen voor de eigenaar.
- **Publiceren** vervangt de gepubliceerde inhoud in één keer.
- Gelijktijdige bewerkingen worden met een revisiecontrole tegen overschrijven beschermd.
- **Website zichtbaar voor klanten** schakelt direct een onderhoudspagina (HTTP 503) in of uit; beheer en voorbeeld blijven bereikbaar.
- Het contactformulier verstuurt via `/api/contact`; de SMTP-instellingen staan onder `/beheer/mail`.

## Wat niet in deze repository staat

De actuele inhoud en geheimen staan in de hostingomgeving, niet in Git:

- **Cloudflare D1** (`DB`): gepubliceerde teksten, projecten, concepten, revisies en instellingen.
- **Cloudflare R2** (`BUCKET`): foto's die via het beheer zijn geüpload (opgevraagd via `/media/...`).
- **Runtime-geheimen**: onder andere `MAIL_ENCRYPTION_KEY` en het SMTP-wachtwoord.

`lib/initial-content.json` is alleen de oorspronkelijke startinhoud, geen kopie van de live inhoud.

## Hosting en verhuizen

De hostingconfiguratie staat in `.openai/hosting.json` en `vite.config.ts`. Dit is een serverapplicatie; GitHub Pages of andere statische hosting volstaat niet.

Bij verhuizing naar andere hosting:

1. Zet de D1-inhoud en de R2-bestanden afzonderlijk over en stel de geheimen opnieuw in.
2. Sluit de bindings `DB` en `BUCKET` aan op de nieuwe omgeving.
3. Vervang de aanmelding in `app/chatgpt-auth.ts`: die vertrouwt de identiteitsheaders van de ChatGPT Sites-dispatcher. Accepteer die headers elders **nooit** rechtstreeks, want dan kan iedere bezoeker zich als eigenaar voordoen.

## Herkomst

Geëxporteerd uit ChatGPT Sites op 16 december 2026 (websiteversie 138, bron-commit `4aba5e9`). De eerste commit in deze repository is de ongewijzigde export.
