# Boes Architecten

Architectuurportfolio met een beveiligde beheeromgeving op `/beheer`.

## Inhoud beheren

Log in met het ChatGPT-account van de eigenaar. Projecten, tekstvelden, startfoto’s en het portret zijn aanpasbaar. Concept opslaan bewaart wijzigingen in D1. Voorbeeld toont uitsluitend het opgeslagen concept aan de eigenaar. Publiceren vervangt de gepubliceerde inhoud atomair. Foto’s staan in R2; ongepubliceerde foto’s vereisen eigenaarsauthenticatie.

## Beveiliging

De Sites-dispatcher levert de vertrouwde identiteitsheaders. De eerste aanmelding mag alleen van het geverifieerde eigenaarsaccount komen; vervolgens autoriseert het beheer op de vaste gebruikers-ID van deze Site. De bootstrap-allowlist staat alleen in servercode. Iedere beheeraanvraag controleert autorisatie. Schrijfaanvragen controleren ook Origin. Gelijktijdige edits gebruiken een revisiecontrole om overschrijven te voorkomen.

## Ontwikkeling

Volg de Sites build- en publicatieworkflow. `node scripts/test-cms.mjs` controleert de echte routehandlers met een SQLite-testdatabase en nagebootste dispatcherheaders/opslag. `node node_modules/typescript/bin/tsc --noEmit` controleert types. Deze tests maken geen productiegegevens aan. Migraties staan in `drizzle/` en zijn na publicatie onveranderlijk.

De contactpagina gebruikt een e-maillink. Het contactformulier verstuurt nog geen berichten.

## Tijdelijk sluiten

De schakelaar Website zichtbaar voor klanten werkt direct en onafhankelijk van conceptpublicatie. Uit toont een onderhoudspagina (HTTP 503) en schermt geüploade foto’s af. Beheer en conceptvoorbeeld blijven beschikbaar voor de eigenaar. De instelling wordt opgeslagen in cms_availability en begint op uit. De platformtoegang moet openbaar blijven om deze schakelaar te kunnen gebruiken.
