# NOVA

NOVA is a cross-platform community and messaging app. The first milestone is a responsive web client published with GitHub Pages; Supabase will provide authentication, PostgreSQL, Realtime and Storage after the project backend is provisioned.

## Current status
- [x] Repository scaffold
- [x] GitHub Pages deployment workflow
- [x] Responsive NOVA web shell
- [ ] Supabase project provisioning
- [ ] Real registration and login
- [ ] Profiles, friends, communities, channels and messages
- [ ] Voice/video and mobile clients

## Development
Requires Node.js 20+.

```bash
npm install
npm run dev
```

## GitHub Pages
The workflow in `.github/workflows/deploy.yml` builds and publishes the Vite app when code is pushed to `main`. In repository Settings → Pages, set the source to **GitHub Actions**.

## Supabase setup
After creating a Supabase project, add these GitHub Actions repository variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Only the publishable/anon key belongs in the browser. Never add a service-role or secret key to this repository or frontend.

## Security
All data access must be protected by Row Level Security policies. Platform-owner privileges must be granted server-side and must never be inferred from a client-editable profile field.
