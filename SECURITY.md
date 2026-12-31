# Security Policy & Privacy Posture

## Supported Versions

Security patches and rule audits are actively maintained on the current release branch:

| Version | Status | Notes |
| :--- | :---: | :--- |
| `0.2.x` (`main`) | ✅ Supported | Active Next.js 16 + Firebase Firestore + Gemini SDK architecture |
| `< 0.2.0` (Legacy) | ❌ Unsupported | Legacy Supabase / OpenClaw prototypes are retired and removed |

---

## Reporting a Vulnerability

If you discover a security vulnerability, privacy flaw, or Firestore rule bypass in **QuranPulse**, please report it responsibly rather than opening a public issue:

1. **Email / Contact:** Send a detailed report to the repository maintainer with the subject `[SECURITY] QuranPulse — <short summary>`.
2. **What to Include:**
   - Affected route, component, or Firestore collection path.
   - Minimal reproduction steps or proof-of-concept payload.
   - Estimated impact (e.g., cross-user data access, secret exposure, denial-of-service).
3. **Response Targets:**
   - Acknowledgement within **48 hours**.
   - Triage and remediation plan within **7 days** for high/critical issues.

---

## Privacy & PDPA 2024 Compliance Posture

QuranPulse is engineered to uphold Malaysia's **Personal Data Protection Act (PDPA 2024)** principles by design:

- **Zero Ads & Zero Third-Party Tracking:** No advertising SDKs, no behavioral analytics pixels, and no cross-site tracking cookies.
- **Local-First by Default:** Reading history, Khatam progress, Tasbih sessions, Tadabbur reflections, and Mod Uzur/Haid state stay strictly on the user's device (`localStorage`) unless the user explicitly enables Google Sign-In cloud backup.
- **Zero-Cloud Edge AI Option:** On-device transcript polishing, local knowledge search, and Iqra rubric scoring run with `0 bytes` uploaded to external servers.
- **Stateless AI Inference:** All server-side Gemini Interactions API calls explicitly pass `store: false` so user questions and audio recordings are not persisted server-side by QuranPulse.

---

## Defense-in-Depth Architecture

### 1. Cloud Firestore Security (`firestore.rules`)
- **Default-Deny Catch-All:** All unmatched paths are explicitly denied (`allow read, write: if false`).
- **Verified Owner Isolation:** Every read and write requires `request.auth != null && request.auth.token.email_verified == true && request.auth.uid == userId`. Root `/users` listing is permanently blocked.
- **Schema Synchronization:** All 7 entities (`UserProfile`, `journal`, `children`, `prayerLogs`, `ibadahChecklists`, `wakafPledges`, `iqraRecords`) enforce exact field whitelisting (`hasAll` + `hasOnly`), immutable `ownerId`/`createdAt`, server timestamps (`request.time`), strict bounds, and parent-existence checks (`parentUserExists`).
- **Audit Trail:** See [`security_spec.md`](./security_spec.md) for the formal invariant matrix and 17 mandatory rejection payloads.

> [!CAUTION]
> **Before Public Deployment:** Always review and audit [`firestore.rules`](./firestore.rules) against your Firebase project's production access requirements before sharing the application broadly.

### 2. Server-Side Secrets & API Hardening
- **No Client-Exposed AI Keys:** `GEMINI_API_KEY` is read strictly on the server inside `server.ts` and `src/app/api/*`; never placed in `NEXT_PUBLIC_*` variables or client bundles.
- **Per-IP Rate Limiting:** All AI endpoints enforce sliding-window IP throttling (`20–30 req/min` per IP via `src/lib/rate-limit.ts`).
- **Strict Payload Bounds:** Text inputs (`<= 1000–1024` chars), audio uploads (`<= 12 MB`), and multimodal attachments (`<= 9 MB`, strict `image/*` or `audio/*` MIME validation) are validated before upstream calls.

### 3. Real-Time WebSocket Hardening (`WS /api/live-ws`)
- **Origin Allowlisting:** Rejects cross-origin WebSocket upgrades with `403 Forbidden` unless the `Origin` matches the server host, `localhost`/`127.0.0.1`, or `APP_URL`.
- **Rate Limit & Concurrency Cap:** Enforces `20` upgrade attempts/min per IP and at most `3` simultaneous active live audio sessions per IP (`429 Too Many Requests`), releasing slots cleanly on `close` and `error`.
- **Frame Size Limit:** Caps individual WebSocket frames at `256 KB` (`maxPayload: 256 * 1024`).

### 4. Islamic Content Safety (JAKIM 2024 Guardrails)
- `/api/ustaz-ai` executes deterministic pre-LLM screening (`checkIslamicMediaPolicy`) to refuse prohibited sacred visual depiction requests before model invocation, and appends mandatory non-fatwa disclaimers pointing users to official state Mufti offices.

### 5. Supply-Chain & Dependency Hygiene
- Critical runtime dependencies (`sharp`, `next`, `@google/genai`, `firebase`, `ws`) are kept current and regularly checked via package audits and ESLint (`@firebase/eslint-plugin-security-rules` + `eslint-config-next`).
