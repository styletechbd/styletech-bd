# StyleTech BD — Version 1.0 Starter

A premium black-and-gold storefront prototype and initial multi-brand PostgreSQL schema.

## Included
- Responsive luxury-style storefront prototype (homepage/category/product placeholders)
- Next.js App Router + TypeScript
- PostgreSQL Prisma schema for brands, categories, products, customers, orders, order items, shipments and landing pages
- Health-check endpoint at `/api/health`
- Environment variable template

## Important status
This is a **starter prototype**, not a finished production e-commerce system. Admin authentication, checkout APIs, role-based authorization, Steadfast API calls, Meta Pixel/CAPI, payment processing, and production security still need implementation and testing. Do not accept real customer orders on this prototype yet.

## Requirements
- Node.js LTS (Node 20.9+ recommended)
- npm
- Supabase project (already created by the owner)

## Run locally
1. Extract the ZIP.
2. Open the `styletech-bd-v1` folder in VS Code.
3. In Terminal run:
   ```bash
   npm install
   ```
4. Copy `.env.example` to `.env` and add the Supabase PostgreSQL connection string. Get it from Supabase Dashboard → Project Settings → Database → Connection string. Never share the password or secret keys in chat.
5. Run:
   ```bash
   npx prisma generate
   npx prisma db push
   npm run dev
   ```
6. Open `http://localhost:3000`.

## Database notes
The Prisma schema uses integer BDT amounts (whole Taka) and includes `brandId` on tenant-owned records. Before public launch, add server-side tenant authorization and database-level Row Level Security policies. Prisma `db push` alone does not create a secure authorization model.

## Supabase security
- Keep database password and service-role secrets private.
- Do not expose service-role keys in browser code.
- Do not disable RLS to make the app work.
- Use a restricted database user / server-only access in production.

## Next development milestones
1. Admin authentication and role-based access control
2. Brand-aware product CRUD
3. Secure checkout API with server-side price validation
4. Order management and COD workflow
5. RLS policies and tenant-isolation tests
6. Steadfast integration using merchant credentials stored server-side
7. Meta Pixel + CAPI with event deduplication
8. Backups, monitoring, accessibility and production deployment
