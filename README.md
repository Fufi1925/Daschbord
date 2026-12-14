# CloudTIX Personal Voice Dashboard

Eigenständiges, **schwarz/graues Tablet-Dashboard** für genau einen Discord-Server. Keine zweite Bot-Instanz und kein Discord-User-Token. Touch-Bedienung: Mitglied lange drücken und in einen anderen Voice-Kanal ziehen. Alternativ per Tippen verschieben, serverseitig stummschalten, entstummen oder aus dem Talk entfernen.

## Status und Architektur

- \`index.html\`, \`styles.css\`, \`app.js\`: Touch-Oberfläche, Kanalübersicht und regelmäßige Aktualisierung (4 Sekunden).
- \`api/auth.js\`: Login mit langem Kennwort, signiertem HttpOnly/Secure/SameSite-Cookie; **kein** Kennwort im Repository.
- \`api/voice.js\`: autorisierter BFF-Proxy mit festem Guild-Scope, niemals Discord-Token im Browser.
- \`bot-integration/personal_voice.py\`: neue isolierte CloudTIX-Route. **Noch nicht in den produktiven Bot eingebaut.** Das Dashboard zeigt bis zur Einrichtung ausdrücklich einen Verbindungsfehler an, statt erfundene Live-Daten.
- Es gibt keine geräteübergreifende individuelle Lautstärkesteuerung. Mute ist *serverseitig*.

## Vercel-Konfiguration

Alle Werte in **Vercel → Project → Settings → Environment Variables**, verschlüsselt, setzen. Niemals private Werte hier ins öffentliche GitHub schreiben:

| Variable | Zweck |
| --- | --- |
| \`DASHBOARD_PASSWORD\` | selbst gewählte starke Passphrase (mindestens 20 Zeichen) |
| \`DASHBOARD_SESSION_SECRET\` | einmalig zufällig generierter Secret-Wert (mindestens 32 Zeichen) |
| \`VOICE_GUILD_ID\` | exakt ein zulässiger Discord-Server |
| \`VOICE_OWNER_ID\` | Discord-Benutzer-ID des allein berechtigten Nutzers |
| \`CLOUDTIX_API_ORIGIN\` | HTTPS-Origin der bereits laufenden Bot-API, ohne Pfad |
| \`CLOUDTIX_API_KEY\` | vorhandener API-Schlüssel des CloudTIX-Backends |
| \`CLOUDTIX_ACTOR_SECRET\` | bestehender \`INTERNAL_ACTOR_SECRET\` des CloudTIX-Backends |

Bei fehlenden Secrets ist der Zugang geschlossen; API-Aktionen antworten mit 401/503. Schütze Kennwort-Login zusätzlich durch Vercel-WAF/Rate-Limits gegen Online-Raten. Nach Deploy der Umgebungsvariablen ein neues Deployment auslösen.

## Bot-Integration (getrennt testen!)

1. **Vorher geprüfte Backup-/Wiederherstellungsstrategie** des laufenden Bots kontrollieren; nicht einfach neu starten. Backup-Status lässt sich **nicht** aus dem GitHub-Code allein beweisen.
2. Im bestehenden CloudTIX-Repo einen Test-Branch anlegen. \`bot-integration/personal_voice.py\` nach \`bot/api/routes/personal_voice.py\` kopieren.
3. In \`bot/api/server.py\` bei den anderen Routen ergänzen: \`from api.routes import personal_voice\` und \`api_app.include_router(personal_voice.router, prefix="/personal-voice", tags=["Personal Voice"])\`.
4. Im **Bot** \`PERSONAL_VOICE_GUILD_ID\` und \`PERSONAL_VOICE_OWNER_ID\` setzen; müssen den Vercel-Werten entsprechen.
5. Tests: Unberechtigte Benutzer/andere Guild-IDs = 403/404, fehlende Berechtigungen = 403, Move/Mute/Disconnect jeweils auf einem Test-Talk. Die bestehende Middleware fordert den CloudTIX-API-Schlüssel sowie signierte Actor-Claims.
6. Erst nach geprüftem Test und Backup die Änderung ausrollen. Die alte CloudTIX-Instanz bleibt erhalten.

## Sicherheit und Grenzen

- Repository darf öffentlich sein, wenn **keinerlei** Secrets committed werden. Tokens niemals im Browser, in localStorage oder im Frontend speichern.
- Wer das Dashboard-Passwort kennt, hat Moderationsmacht auf diesem einen Server. Kennwort nicht teilen, bei Verdacht ändern.
- Passwörter sind nicht durch einen persistenten globalen Rate-Limiter geschützt; Betreiber muss vor echter Nutzung WAF/Rate-Limits aktivieren.
- Nutzer, die offline sind, können nicht zwangsweise in Talks verschoben werden. Moderationsrechte des Bots gelten immer.
- Für ein verwaltetes Schulgerät die Freigabe der Geräteverwaltung beachten.

## Infynix (aktueller Host, kein Railway)

Die CloudTIX-Produktionsdokumentation `docs/infynix-vercel-website.md` im bestehenden CloudTIX-Repository beschreibt die Infynix-/Vercel-Trennung. Als damals konfigurierte API ist dort `https://server.infynix.de:40254/api/v1` dokumentiert; **vor Setzen der Umgebung live prüfen, ob Host/Port unverändert sind**. Für dieses Dashboard wäre `CLOUDTIX_API_ORIGIN=https://server.infynix.de:40254` (ohne /api/v1). Bei privatem TLS-Zertifikat ist `BACKEND_TLS_CA_CERT` erforderlich. Die Verbindung prüft Zertifikat, Gültigkeit, DNS-Host und vollständige TLS-Verifizierung. Niemals `NODE_TLS_REJECT_UNAUTHORIZED=0` setzen.

CloudTIX und der separate Infynix-Status-/Backupserver werden durch diese Website **nicht** gestartet, neu deployed oder verändert. Ein konfiguriertes Volume bedeutet nicht, dass ein echtes Backup geprüft wurde.
