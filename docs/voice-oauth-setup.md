# Voice OAuth2: Setup mit CloudTIX-Bot-Datenbank

## Discord Developer Portal
Anwendung des CloudTIX-Bots öffnen, unter OAuth2 → Redirects diese URI exakt hinzufügen:

https://cloudtix-voice-dashboard.vercel.app/api/auth?op=callback

Der Login verwendet ausschließlich `identify`. Keine Bot-Einladung und keine zusätzlichen Discord-Berechtigungen sind nötig.

## Vercel: cloudtix-voice-dashboard
Serverseitige Environment Variables (Production):

- VOICE_DISCORD_CLIENT_ID: Application ID der Discord-Anwendung
- VOICE_DISCORD_CLIENT_SECRET: OAuth2 Client Secret derselben Anwendung (nicht der Bot-Token)
- VOICE_PUBLIC_ORIGIN: https://cloudtix-voice-dashboard.vercel.app

Die bestehenden Variablen VOICE_OWNER_ID, VOICE_GUILD_ID, CLOUDTIX_API_KEY, CLOUDTIX_ACTOR_SECRET, CLOUDTIX_API_ORIGIN und die TLS-Konfiguration unverändert lassen. Keine Secrets in Git oder im Browser hinterlegen.

## Bot
Backend-Branch: `Fufi1925/Claudtix:feature/voice-oauth-storage`.

Das Backend benötigt den neuen Endpoint `POST /api/v1/personal-voice/{guild_id}/auth-store`. Er akzeptiert ausschließlich die bereits vorhandene, signierte Owner-BFF-Verbindung. Der Bot speichert Sessions, kurzlebige QR-/OAuth-Vorgänge und Whitelist in `DATA_DIR/db/voice_dashboard/access.db` (bei aktivem verwalteten PostgreSQL als eigene Datenbank-Abbildung). Kein Redis, kein weiterer Datenbankserver und keine neuen Bot-Umgebungsvariablen nötig.

Die vorhandene `PERSONAL_VOICE_OWNER_ID` muss der bestehenden `VOICE_OWNER_ID` entsprechen; die bereits vorhandene Owner- und Guild-Konfiguration bleibt bestehen. QR- und OAuth-Einträge verfallen nach fünf Minuten, Sessions nach sieben Tagen. Ein Widerruf entfernt auch die Sessions dieses Nutzers. Rechte werden bei jedem API-Aufruf erneut gelesen.

## Aktivierung
1. Neues Bot-Backend installieren und neu starten.
2. Redirect URI in Discord hinterlegen und die Vercel-Variablen setzen.
3. Voice-Frontend deployen.
4. Owner-Login, Whitelist, Widerruf, abgelaufenen QR-Code und nicht freigegebenen Nutzer testen.

Nicht produktiv schalten, bevor Bot-Endpunkt und OAuth-Konfiguration bereitstehen.
