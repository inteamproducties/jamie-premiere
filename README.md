# Jamie · première-uitnodigingen

Persoonlijke gastpagina, privébeheer, Google Sheets en mailverzending via Google Apps Script. De vormgeving volgt jamiethemusical.be. 

## Online bekijken

- [Persoonlijke uitnodiging](https://inteamproducties.github.io/jamie-premiere/demo.html?demo=1)
- [Gastenbeheer proberen](https://inteamproducties.github.io/jamie-premiere/beheer-demo.html)
- [Broncode](https://github.com/inteamproducties/jamie-premiere)

De online voorbeelden gebruiken fictieve gegevens en versturen geen mails.

## Huidige status

De gastpagina en het beheer zijn als demo beschikbaar. De productieversie gebruikt een privé-Google Sheet met vijf tabbladen: Gasten, Evenementen, Instellingen, Mailwachtrij en Logboek.

Antwerpen: zaterdag 16 januari 2027, 20 uur, Arenberg. Bron: https://www.inteam-producties.be/jamie-full (6 december 2026). Gent blijft oningevuld totdat de juiste premièrevoorstelling gekozen is.

Google-autorisatie en werkboekinitialisatie zijn afgerond. Het privébeheer opent vanuit de Sheet en er is één tijdgebonden verwerkingstrigger geïnstalleerd. De accountlogin is geactiveerd en de webapp is gepubliceerd. Een live controle bevestigde dat een fout wachtwoord wordt geweigerd, de juiste login het beheer opent en uitloggen de sessie afsluit. Verzending staat standaard uit en evenementen zijn standaard gesloten. De repository bevat geen gastenlijsten, persoonlijke uitnodigingssleutels of aanmeldgegevens.

## Lokale voorbeelden

Start `python3 -m http.server 8765 --bind 127.0.0.1` vanuit de repositorymap.

- Gastpagina: http://127.0.0.1:8765/demo.html?demo=1
- Beheer: http://127.0.0.1:8765/beheer-demo.html

De demo's gebruiken alleen fictieve gegevens. Het beheer bewaart wijzigingen alleen in geheugen tot herladen. Er worden geen mails verstuurd en er is geen live koppeling tussen beide demo's. Het beheer opent vanuit de Google Sheet, of na accountconfiguratie via `beheer.html` en de aparte aanmeldpagina.

## Installatie vanuit het InTeam-account

1. Open jullie privéwerkboek, of maak een nieuwe Google Sheet in het InTeam-account. Kies **Extensies → Apps Script**.
2. Plaats de drie `.gs`-bestanden uit `apps-script/` in het project: Code.gs, AdminBackend.gs en AuthBackend.gs. Voeg twee HTML-bestanden toe met precies de namen **Index** en **Admin** en neem de bijbehorende HTML-bron over.
3. Toon in de projectinstellingen het manifest en neem `apps-script/appsscript.json` over. Dit vraagt toegang tot spreadsheets, externe HTTP-verzoeken, identiteit, de Sheet-interface en triggerbeheer. Er wordt geen Gmail-toegang gevraagd.
4. Voer **onOpen** uit vanuit de editor en autoriseer vanuit InTeam. Herlaad daarna de Sheet en kies **Jamie première → 1. Werkboek instellen / bijwerken** om `setup_` uit te voeren. De functie registreert dit werkboek en afzenderaccount en installeert één trigger voor `processMailQueue_` om de tien minuten. Bestaande tabbladen en instellingen blijven behouden. Een oude `sendConfirmations_`-trigger wordt vervangen.
5. Herlaad de Sheet en kies **Jamie première → Beheer openen**. De beveiligde beheersessie is maximaal één uur geldig. Open opnieuw wanneer die verlopen is.
6. Controleer bij Premières de datum/uur, locatie, adres, capaciteit en antwoorddeadline. De deadline wordt in Brusselse tijd ingevoerd. Capaciteit 0 betekent onbeperkt. Open de reservaties wanneer de gegevens klaar zijn. Het script weigert een capaciteit onder het aantal reeds bevestigde plaatsen.
7. Publiceer de Apps Script-webapp via **Implementeren → Nieuwe implementatie → Web-app**, uitvoeren als eigenaar en toegankelijk voor iedereen. De gastpagina vraagt geen Google-login. Publicatie moet apart worden goedgekeurd: dit maakt uitsluitend de uitnodigingsinterface bereikbaar; de Sheet blijft privé.
8. Kopieer de `/exec`-URL naar `config.js`. Gebruik in Instellingen → Publieke URL de uiteindelijke GitHub Pages- of website-URL zonder parameters. Zonder ingevulde URL gebruikt de generator de Apps Script-URL rechtstreeks.
9. Maak een eigen testgast aan. Controleer de persoonlijke pagina, mailvoorbeeld en afzender. Zet verzending pas aan als de testinhoud en ontvanger gecontroleerd zijn, selecteer die gast en zet één uitnodiging klaar. Gebruik Wachtrij nu verwerken vanuit InTeam of wacht op de trigger.
10. Controleer echt ontvangen mail, bevestigen, wijzigen, afmelden en een bevestigingsmail. Dit zijn nog vereiste live controles; de huidige tests gebruiken gemockte Google-services.

Wijzigingen aan Apps Script-bestanden vereisen een bijgewerkte webapp-implementatie voordat de publieke gastpagina de nieuwe code gebruikt.

## Dagelijks beheer

### Gasten

Voeg gasten individueel toe of importeer maximaal 500 rijen per keer. Vier kolommen, met optionele koprij: **Naam, E-mail, Evenement, Max plaatsen**. Plakken uit Sheets/Excel gebruikt tabs; CSV met komma of puntkomma wordt ook ondersteund, inclusief de Google CSV-parser voor aangehaalde velden. Evenementcodes zijn `antwerpen` en `gent`.

Elke gast krijgt meteen een unieke vaste link. Een e-mailadres mag eenmaal per evenement voorkomen. Een import met fouten voegt geen gastrecords toe. Het maximum is 1–20 plaatsen, inclusief de genodigde zelf.

Naam, e-mail en maximum zijn bewerkbaar; de persoonlijke sleutel blijft behouden. Het maximum mag niet onder de bevestigde reservatie komen. Annuleer eerst een wachtende mail voor je het bijbehorende e-mailadres wijzigt. De première van een bestaande gast wijzig je niet via de bewerkdialoog.

Zoek/filter op gast, première en antwoord. De CSV-export volgt de zichtbare gefilterde lijst en bevat naam, e-mail, evenement, antwoord, aantal en gezelschap. De export bevat geen uitnodigingssleutels en behandelt formuletekens als tekst.

Deactiveer een persoonlijke link om toegang in te trekken. Een bestaande reservatie blijft behouden en telt mee in de capaciteit. Activeren maakt dezelfde link weer bruikbaar. Iedereen met de link kan de uitnodiging bekijken en wijzigen; de link is een toegangssleutel, geen identiteitscontrole.

Bewerk de technische gastkolommen niet rechtstreeks tenzij je bewust een gecontroleerde correctie uitvoert. Bij handmatig toegevoegde rijen kies je daarna Links genereren in het Sheet-menu. Bestaande sleutels blijven behouden.

### Mails

Selecteer gasten en bekijk de persoonlijke uitnodiging vooraf. **Klaarzetten** schrijft naar Mailwachtrij. Als verzending aan staat, mag de trigger die mails effectief versturen. Het dialoogvenster vermeldt die actuele instelling.

- Uitnodigingen worden niet opnieuw klaargezet als ze al verstuurd of in behandeling zijn.
- Gasten die al antwoordden worden overgeslagen. Herinneringen vereisen een eerdere uitnodigingsverzending en minimaal 48 uur sinds de vorige verstuurde herinnering. Herinneringen worden bewust geselecteerd en klaargezet, niet automatisch aangemaakt.
- Een wachtende mail kan worden geannuleerd. De verzendroutine controleert vlak voor verzending opnieuw of de gast actief is, nog geen antwoord gaf en het evenement open is.
- Het dagquotum wordt bij Google opgevraagd; bij onvoldoende quota blijven jobs wachten. Bevestigingsmails krijgen voorrang. Verwerking gebeurt in beperkte batches.
- Het script registreert de verzendintentie voordat het de maildienst aanroept. Bij fout of onderbreking is er geen automatische herhaling. Controleer eerst of de mail toch geleverd is voordat je handmatig herstelt. Er is bewust geen knop om een onzekere verzending blind te herhalen.
- Verstuurd betekent aangeboden aan de maildienst. Bezorging, bounces en openen worden niet gemeten.
- Antwoord wijzigen vervangt de bestaande reservatie. Een identieke herhaalde bevestiging maakt geen nieuwe reservatie of bevestigingsmail. Een wijziging zet één bevestigingsmail klaar met de nieuwste gegevens.
- De verzendtrigger en handmatige verwerking werken alleen vanuit het account dat setup_ uitvoerde. Andere bevoegde Sheet-editors kunnen gasten beheren, maar verzenden niet vanuit hun eigen account.

De afzendernaam is InTeam Producties. Afzender en antwoordadres zijn vast `premiere@inteam-producties.be`. Mails worden via een aparte PHP-service op one.com aangeboden aan de maildienst. Google Apps Script verstuurt geen Gmail-mails en krijgt geen mailboxwachtwoord. De zichtbare verzendlimiet is een ingestelde lokale limiet over de afgelopen 24 uur, geen Google-quotum en geen garantie van one.com's limiet. De servicebestanden zijn geplaatst op one.com, maar de private configuratie en een werkend HTTPS-certificaat ontbreken nog; de verzending is nog niet operationeel.

## one.com-verzendservice

De website staat op Wix, de publieke tool op GitHub Pages en het beheer in Google. Het one.com-pakket heeft daarnaast PHP 8.5-webhosting (gecontroleerd op 6 december 2026). Alleen de mailservice komt op die hosting, via een apart subdomein. De bestaande Wix-records blijven behouden.

Installatie en beveiligingsconfiguratie: zie [mail-service/README.md](mail-service/README.md). De broncode bevat uitsluitend een lege voorbeeldconfiguratie. Er is nog geen DNS-subdomein, echte geheime sleutel of actieve endpoint aangemaakt. De echte PHP-mailaflevering, DNS-authenticatie en Apps Script-keten moeten nog getest worden.

## Beveiliging en gegevens

De publieke gastfuncties geven alleen de bij de sleutel horende uitnodiging terug. Het beheer gebruikt één dispatcher, `adminApi`, die een sessiesleutel uit het privé-Sheet-menu én dezelfde aangemelde Google-identiteit vereist. De sessie staat uitsluitend in de privé-beheerdialoog en verloopt na maximaal één uur. Anonieme verzoeken en een ander Google-account worden geweigerd. De overige beheerfuncties eindigen op `_` en zijn niet via google.script.run bereikbaar.

De Sheet is de toegangsgrens voor medewerkers. Deel hem alleen met bevoegde medewerkers; editors kunnen ook de gebonden scriptcode beheren. De `.gs`-bronnen bevatten geen gasten of aanmeldtokens. Logboek registreert beheeracties; Mailwachtrij bevat de technische uitnodigingssleutels en blijft privé.

Sleutels worden niet in de publieke repository opgeslagen. De gastpagina laadt bestaande publieke Wix-beelden/fonts met een no-referrerbeleid. Apps Script gebruikt ALLOWALL voor de vereiste iframe-integratie; andere websites kunnen die gastinterface ook insluiten. Alleen openen van een link schrijft niets weg. Een antwoord vereist een bewuste bevestiging.

## GitHub en iframe

Publiceer uitsluitend deze map als afzonderlijke repository, niet de bovenliggende Jamie-projectmap. Er staan geen gastgegevens in de bronnen. `index.html` geeft de persoonlijke sleutel door aan de in `config.js` ingestelde Apps Script-webapp. `beheer-demo.html` is alleen een fictieve demo en bevat geen live beheersessie.

Een websitepagina moet `uitnodiging` uit haar eigen URL doorgeven aan de iframe-URL. Een vaste iframe-URL zonder sleutel personaliseert niet automatisch. Voorbeeld met vervangbare waarden:

```html
<iframe title="Jouw Jamie-uitnodiging"
  src="https://JOUW-ACCOUNT.github.io/JOUW-REPO/?uitnodiging=PERSOONLIJKE-SLEUTEL"
  style="width:100%;height:1600px;border:0"
  referrerpolicy="no-referrer"></iframe>
```

De echte website-integratie moet nog worden uitgevoerd en op mobiel getest. De iframehoogte is voorlopig vast. De openbare GitHub-schil biedt geen beheerfuncties.

## Validatie

`node --test tests/reservations.test.cjs` test uitnodigingen, privégegevens, limieten, capaciteit, deadline, wijzigen/afmelden, formule-injectie, beheerautorisatie, import, wachtrij, quota, fouten, herinneringen en annuleren met gemockte Google-services. De demo is in de browser gecontroleerd op toevoegen, importfouten, mailvoorbeelden, klaarzetten en annuleren.

Geen tickets, stoelnummers of QR-check-in in deze versie. Live Google-autorisatie, verzendtrigger, mailaflevering en de volledige iframeketen zijn nog niet geverifieerd.

## Installatievoortgang 6 december 2026

Het nieuwe subdomein `premieremail.inteam-producties.be` verwijst bij Wix naar de one.com-webhosting. De door one.com voorgeschreven CNAME `_acme-challenge.inteam-producties.be` → `inteam-producties.be.acme.service.one.com` is toegevoegd voor certificaatverificatie bij externe nameservers. HTTPS was bij de laatste controle nog niet actief; one.com noemt tot 24 uur activatietijd. Er zijn geen bestaande website- of mailrecords gewijzigd.

Het private Google-werkboek en het gekoppelde scriptproject zijn geïnstalleerd en geautoriseerd; de verwerkingstrigger is aanwezig. De accountlogin is geactiveerd en de webapp is gepubliceerd. `AdminBackend.gs` heeft een andere basisnaam dan `Admin.html`, omdat de Google-editor gelijke bestandsnamen tussen script en HTML weigert. Verzending blijft uit.

## Beheerderslogin

Gasten gebruiken hun persoonlijke uitnodigingslink. Het beheer heeft daarnaast een aparte accountlogin via `beheer.html` (doorverwijzing naar de Apps Script-webapp met `?beheer=1`). De beheerpagina wordt niet als iframe aangeboden. De Google Sheet blijft privé; het bestaande beheer via het Sheet-menu blijft beschikbaar voor bevoegde Google-gebruikers.

De browser leidt een wachtwoordbewijs af met Web Crypto PBKDF2-HMAC-SHA256, 600.000 iteraties en een willekeurig zout. De server bewaart alleen de SHA-256-hash van dat bewijs in de private Script Property `ADMIN_LOGIN`. Het bewijs zelf is gevoelig, wordt alleen via Google HTTPS verzonden en komt niet in URL's of browseropslag. Het wachtwoord wordt niet opgeslagen. Sessies staan alleen in het browsergeheugen en de servercache, verlopen na één uur en worden bij uitloggen serverzijdig ingetrokken. Acht foute aanmeldpogingen blokkeren de accountlogin voor de rest van het lopende kwartier. Deze accountbrede blokkering blijft behouden wanneer de cache wordt leeggemaakt.

Maak de private configuratie op je eigen computer met `python3 scripts/create-admin-account.py /tmp/jamie-admin-account.json`. Het script vraagt gebruikersnaam en wachtwoord interactief; het wachtwoord wordt niet getoond of opgeslagen. Plaats uitsluitend de inhoud van het resulterende private bestand in de Script Property `ADMIN_LOGIN`. Zet deze configuratie, het wachtwoord en wachtwoordbewijzen nooit op GitHub. Verwijder daarna het tijdelijke bestand. Een gewijzigde of verwijderde accountconfiguratie maakt bestaande accountsessies ongeldig.

Authenticatie- en reservatietests: `node --test tests/*.test.cjs`. De tests controleren geweigerde toegang, foutpogingen, sessieverloop, accountwijzigingen, uitloggen en onafhankelijke vergelijking van de browserafleiding. De live aanmeld-/uitlogtest slaagde op 6 december 2026.

Beheerlink: https://inteamproducties.github.io/jamie-premiere/beheer.html

De publieke uitnodigings-URL in de Sheet is ingesteld op `https://inteamproducties.github.io/jamie-premiere/`. Gastgegevens, accountconfiguratie en echte wachtwoorden staan uitsluitend buiten deze repository. Versturen staat nog uit; de one.com-koppeling vereist nog private serverconfiguratie en een werkend HTTPS-certificaat.

## Beheer zonder Google-accountconflicten — actief sinds 7 december 2026

De bestaande Apps Script-beheerpagina kan in browsers met meerdere aangemelde Google-accounts een Google Drive-fout tonen. De nieuwe variant `beheer-standalone.html` houdt het hele beheerscherm op GitHub Pages. Een PHP-serverproxy op one.com maakt de verbinding met Google zonder browsercookies of Google-login van de beheerder. De bestaande accountlogin blijft gelden; meerdere mensen kunnen onafhankelijk tegelijk aanmelden en uitloggen. Sessies blijven per browser gescheiden. De vaste beheerlink `beheer.html` toont nu rechtstreeks het zelfstandige scherm en verwijst niet meer door naar Google.

De serverbestanden, private configuratie en Google-serverbrug zijn geïnstalleerd. Op 7 december 2026 is HTTPS met normale certificaatcontrole bereikbaar en gaf de volledige one.com→Google-route een geldig antwoord. `adminApiUrl` wijst naar de beveiligde beheerproxy. De mailverzending blijft uit.

Installatiestappen voor onderhoud of herinstallatie:

1. Werkend one.com HTTPS-certificaat en toegang tot de File Manager.
2. Plaats `admin.php` en `admin-proxy.php`, plus de bijgewerkte root `.htaccess`, in de servicemap. Controleer PHP cURL en de private mapbeveiliging.
3. Voeg in de private serverconfiguratie `admin_enabled`, `admin_origins`, `apps_script_url` en een nieuw willekeurig `admin_bridge_secret` toe volgens `config.example.php`. Het mailveld `enabled` mag uit blijven. Gebruik een apart geheim voor beheer en mail.
4. Voeg `BridgeBackend.gs` en het bijgewerkte beheertemplate toe aan het gekoppelde Google-project. Stel `ADMIN_BRIDGE_SECRET` in op hetzelfde private geheim en werk de bestaande webapp-implementatie bij. De Google Sheet blijft privé.
5. Test de serververbinding, verkeerde login, juiste login, afzonderlijke gelijktijdige sessies, uitloggen, lezen en een gecontroleerde beheerwijziging. Gebruik een gewone Safari-sessie met meerdere Google-accounts voor de eindcontrole.
6. Vul daarna de publieke HTTPS-URL van `admin.php` in bij `adminApiUrl` in `config.js`. Genereer de statische beheerpagina met `python3 scripts/build-standalone-admin.py`, plaats die op de vaste `beheer.html`-route en publiceer. Aanmeldgegevens, sessies en het servergeheim komen nooit in URL's of de publieke configuratie.

De server accepteert alleen vier expliciete operaties, ondertekent ieder Google-verzoek met HMAC en een korte geldigheid en volgt uitsluitend de eenmalige ContentService-doorverwijzing naar Google. Iedere beheeractie vereist daarnaast de bestaande accountsessie. CORS staat alleen de geconfigureerde eigen origin toe. Requests gebruiken geen cookies en worden bij een onzekere uitkomst niet automatisch herhaald.

Validatie: `node --test tests/*.test.cjs` en `php tests/admin-proxy.test.php`. Deze controles vervangen geen live HTTPS-/Apache-/Google-verbindingstest. De Google ContentService-redirect is beschreven op https://developers.google.com/apps-script/guides/content#redirects.

Activatie 7 december 2026: vaste beheerlink omgezet naar het zelfstandige scherm nadat HTTPS en de serverroute waren gecontroleerd. De aanmeldgegevens blijven buiten GitHub.
