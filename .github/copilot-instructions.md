# Proot Engineering Rules
- **Stack:** npm monorepo (`apps/mobile` Expo Router, `apps/webadmin` Next.js 15, `apps/webuser` Next.js 15, `apps/backend` Express + `pg` raw SQL on Neon, `packages/shared`).
- **Token Discipline:** Read ONLY files explicitly named in the prompt. Never scan `figma/` or `services/nutrition-ai/` unless asked.
- **Shared Types:** Keep all API request/response types and domain helpers in `packages/shared`.
- **Backend Security:** Validate all inputs with Zod. Enforce JWT + DB role (`USER`, `PROVIDER`, `EVENT_MANAGER`, `ADMIN`) and `is_active` checks. Wrap multi-step writes in `BEGIN/COMMIT` transactions.
- **Media:** Use `apps/backend/src/lib/storage.ts` presigned S3 URLs for new media (pet verification, gallery, chat photos); store URLs in Postgres, never raw binaries.
- **Store Compliance:** Maintain user-initiated account deletion (`DELETE /api/me`), user blocking, and UGC reporting across mobile and admin.
