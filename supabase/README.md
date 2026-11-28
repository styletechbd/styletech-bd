# Supabase setup

Create the project in Supabase, then open **Project Settings → Database → Connection string**. Choose the URI format. Copy it into a local `.env` file as `DATABASE_URL` and `DIRECT_URL` (use the direct connection URI for Prisma migrations where available).

Do not commit `.env` to Git. Do not share database passwords or service-role keys in chat.
