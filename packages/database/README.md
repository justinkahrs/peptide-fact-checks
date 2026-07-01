# Database

The application schema is owned by SQL migrations in `migrations/`. Directus introspects these tables.

Run locally:

```bash
npm run db:migrate
npm run db:seed
```

The Docker Compose Postgres service also mounts `migrations/` into `/docker-entrypoint-initdb.d`, so a new volume receives the base schema automatically.

