# Voice OAuth / Owner access
This branch replaces the shared password with Discord OAuth2 (identify only). Do not promote it to production until all dependencies are configured and the actual owner has completed a test login.

## Configuration
Keep existing VOICE_OWNER_ID, VOICE_GUILD_ID, CLOUDTIX_API_KEY, CLOUDTIX_ACTOR_SECRET, CLOUDTIX_API_ORIGIN, BACKEND_TLS_CA_CERT. The existing VOICE_OWNER_ID is the sole Owner; the browser cannot grant owner status.
Set these new server-only Vercel variables:
- VOICE_DISCORD_CLIENT_ID
- VOICE_DISCORD_CLIENT_SECRET
- VOICE_REDIS_REST_URL (HTTPS Redis REST endpoint, e.g. Upstash)
- VOICE_REDIS_REST_TOKEN (server-only)
- VOICE_PUBLIC_ORIGIN (canonical HTTPS voice dashboard origin, without a path)

In the Discord Developer Portal OAuth2 settings register the exact redirect URI:
https://cloudtix-voice-dashboard.vercel.app/api/auth?op=callback
For a test deployment use its own stable origin, separately registered callback and isolated Redis namespace/store. Never reuse live pairing/session data for tests.
The OAuth application can be the existing CloudTIX application if the owner chooses and registers the redirect. Secrets must be configured in Vercel, not committed to GitHub. No Discord passwords or access tokens are stored. QR login opens a first-party device-confirmation page; the phone must enter the matching code and explicitly authorize its own device before the requesting browser gets a session. The QR expires after five minutes. Same-device OAuth is available too.
Whitelist entries and sessions are persisted in Redis. All voice API actions are checked against the current whitelist and permissions before the owner-bound service bridge is called. Removing a user denies their subsequent API requests. The existing bot-side owner assertion remains a service identity; delegated users never obtain that credential.
The member search calls the existing CloudTIX moderation member-search endpoint for VOICE_GUILD_ID; it is not a global Discord user search. Verify this endpoint against the configured live backend before promoting.
The overview and voice tabs share the permitted voice snapshot; enabling overview permits its live member/channel data. Separate toggles control audio status and durations. Soundboard and action permissions require voice access; playback requires soundboard access. No global Discord role is changed by the whitelist.
## Verification
Run npm install and npm test. Then test owner login, approved and denied users, expiry and replay, direct API 403, revoke during a session, and all permission combinations with the configured service. Until these live checks pass, keep the current production deployment active.
