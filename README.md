# NE Admin Backend (Express + Mongoose)

## Quick Start
```bash
cd api-backend
cp .env.example .env
# Fill in MONGODB_URI (same Atlas cluster as frontend adapter is fine)
npm i
npm run dev
# API at http://localhost:4000/api/health
```

## Seed an Admin Role
```bash
curl -X POST http://localhost:4000/api/admin/seed-role   -H "Content-Type: application/json"   -d '{"email":"youremail@example.com","role":"admin"}'
```
