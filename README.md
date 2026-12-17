# halkvakt-admin

Adminsidorna för Halkvakt, på https://admin.halkvakt.se (GitHub Pages).

Repot är publikt. Här ligger bara sidor och kod. Nycklar, lösenord och interna anteckningar får aldrig checkas in.
Nyckeln i `assets/admin.js` är Supabases publika nyckel och är avsedd att synas.

## Hur det hänger ihop

- Sidorna är statiska: `index.html` (inloggning och Översikten), `prioriteringar.html` (Projektkartan, teamets tavla), `claude.html` (Claude-kopplingen och godkännandet), `statistik.html`, `olyckor.html`, `social.html`, `social-inlagg.html`, `social-tips.html`, `social-trender.html`, `social-mallar.html`, `prioriteringar.html`, `anvandare.html`.
- Inloggningen är Supabase Auth med e-post och lösenord.
- All data hämtas genom edge-funktionen `admin` i Halkvakts Supabase-projekt. Den frågar Auth vem som är inloggad och läser
  användarens menyval ur tabellen `admin_behorighet`. Ett menyval som saknas ger 403 på delens data, så en dold meny är också
  stängd data.
- Tabellerna `admin_behorighet` och `admin_start` är låsta dubbelt (RLS utan policy och REVOKE). Bara funktionen når dem.
- Det första kontot skapas en gång med en engångslänk (`/#start=…`). Fler konton läggs till på sidan Användare.

## server/

`server/admin/index.ts` är funktionens källa och `server/128_admin.sql` är migrationen, som de kördes 20/11 2026. Från Halkvakt PR #1719 bor funktionen i `supabase/functions/admin/` där och deployas med deploy-knappen; kopian här är en spegel.
De hör hemma i Axelstar/Halkvakt (`supabase/functions/admin/` och `sql/`) tillsammans med beslutet i DECISIONS, och flyttas dit.
En ändrad fil här är inte en deploy.

## Läget

- Fas 1 (klar): inloggning, användare, statistik.
- Fas 2: sociala medier. `social-inlagg.html` visar de senaste inläggen (ur postat.json och inlagg/ i Halkvakt-repot) med förhandsvisning per kanal, och dagslägets utkast som kan ändras eller slängas före passet (delen `social` i funktionen, tabellen `social_utkast` i Halkvakt sql/131, DECISIONS #918, Halkvakt PR #1719: Bengts ja 20/11, väntar på att slås ihop och driftsättas). `social-mallar.html` visar bildmallarna (länkade till designytan *Halkvakt live – bildmallar* i Claude Design) och textmallarna, som går att ändra när Halkvakt PR #1722 (FÖRSLAG DECISIONS #919, sql/132, delen `textmallar`) är i drift; tills dess visas standardtexterna. Från 9/12 (Halkvakt DECISIONS #1082, Bengts och Axels ja, sql/168): `social-tips.html` är de egna inläggen, tips och nyheter om appen, som Claude föreslår och en människa ändrar och godkänner (delen `tips`, takten och klockslaget i samma del), och `social-mallar.html` visar en ruta per bild med bilden, orden i bilden (delen `bildtexter`, ritade i webbläsaren med Halkvakts `marknadsforing/bildmall.mjs` och svepmallen via `assets/social.js`) och texten ur det senaste riktiga inlägget av samma sort. `social-trender.html` (Halkvakt DECISIONS #1083, Bengts och Axels ja 9/12, sql/169) visar de bevakade Instagramkontona om trafik och säkerhet med en Följ-länk till Instagram, deras inlägg som går bättre än kontots vanliga (delen `trender`, läst en gång om dygnet av `trender.yml`), och Halkvakts tips som tagit inspiration av dem. Textmallarna ur PR #1722 visas inte längre: PR:en stängdes 29/11 utan beslut och grenen visade gamla texter. `social.html` visar reglerna som de står i posta.mjs (läst 20/11, Halkvakt 176bc07), utan att kunna ändra dem. Kvar: reglerna i databasen, utkast, publicering, konkurrenternas inlägg.
- Olyckor (Halkvakt DECISIONS #936, Bengt 21/11): olycksfacit som eget menyval, ur delen `olyckor` i admin-funktionen. Svarar delen inte visas exempeldata med en gul lapp (också med `?exempel=1`).
- Uppföljning (Halkvakt DECISIONS #990, Bengt och Axel 28/11): `kvalitet.html` under Olyckor är månadsuppföljningen. Sex frågor om det Halkvakt vill uppnå, var och en med sitt mått, och den relativa risken för Halkvakt bredvid Trafikverkets väglag ensamt och snöflingan, för säsongen och per månad. Kvalitetstavlans betyg, täckning, träffsäkerhet och veckor (DECISIONS #973) visas inte längre. Sidan läser `?del=olyckor&vy=kvalitet` och klarar både det gamla och det nya svaret.
- Prioriteringar: tom sida tills innehållet är bestämt.
- App (Halkvakt DECISIONS #1081, 9/12): `app.html` under FÖRARE samlar iPhone och Android — nedladdningar (Apples försäljningsrapport
  och Google Plays installationsrapport), aktiva telefoner och varningar per dygn, och introduktionen steg för steg och valen per
  introversion. Läser `?del=app&fran=&till=` (admin_app() i Halkvakt sql/167, PR #2166). `?exempel=1` visar påhittade tal.
  Från 17/12 (Halkvakt DECISIONS #1153, sql/204): automatiska och manuella starter, varningarna per fara och snittet per telefon.
- Förslag utbyggnad (Halkvakt DECISIONS #1029, Bengt 3/12): utredningar och förslag om hur Halkvakt kan byggas ut, som eget menyval. `utbyggnad.html` lägger in ett dokument från en Markdown-fil (rubriken är filens första rad med `# `) och visar det. Bilderna följer med i texten som `data:`-adresser; `assets/md.js` visar bara inbakade jpeg, png och webp, aldrig en adress. Delen `utbyggnad` i admin-funktionen sparar dokumenten i `admin_dokument` med `utb-` först i namnet, så de syns aldrig under Mallar, och tar texter upp till 3 000 000 tecken.
- Releaser (Halkvakt DECISIONS #1126, Malin 11/12 och 14/12): `releaser.html` under TEAMET visar förslag på releaser och det som
  har släppts per plattform (iPhone, Android, webben), med version, datum, kort överblick och länkar till artefakten och Claudes
  beskrivningssida. Läser och skriver delen `releaser` (Halkvakt sql/187) under menyvalet `prioriteringar`. Svarar delen inte visas de
  fem släpp som STATUS.md bokför, utan att något går att ändra.
  Varje release har en klickbar beskrivning i en PRD:s form (en ny release får mallen ifylld) och kommentarer från de inloggade så
  länge den är ett förslag (Malin 14/12). Den första är kommunnotiserna i 0.4.4.
  Markerar man ett ord eller en rad i beskrivningen kommenterar man just den (understruken i texten), och en kommentar kan stängas
  och öppnas igen (Halkvakt DECISIONS #1129, sql/188). Releasen länkar sina skärmar i Claude Design.
  En release kan ha delar (Malin 17/12): en punkt i beskrivningen som börjar med en länk till en annan release,
  `- [Rubrik](/releaser#id)`, visar den under releasen i listan i stället för som en egen. Delen länkar tillbaka.
  `policy/` bär integritetspolicyn vid 0.4.4 och den nya för 0.4.5 med ändringarna i rött. Den som gäller bor i halkvakt-karta.
- Den nya panelen och Claude-kopplingen (Halkvakt DECISIONS #1060, Axel 5/12): menyn är en sidomeny grupperad efter jobb
  (`assets/meny.css`, laddad av alla sidor, också statistik.html och olyckor.html som har egna stilar). Startsidan är Översikten ur delen
  `oversikt`, Projektkartan är teamets tavla ur delen `kort` (menyvalet `prioriteringar`), och `claude.html` är både sidan Claude och
  godkännandet som Claude skickar personen till när kopplingen läggs in. `.well-known/oauth-authorization-server` är inloggningens
  metadata, samma som `supabase/functions/admin-mcp/oauth-authorization-server.json` i Halkvakt-repot (provet där jämför dem).
