# Contributing

1. Fork and clone the repo, then `npm install`.
2. Copy `.env.example` to `.env.local` only if testing integrations; demo mode needs no credentials. Never commit secrets.
3. Run `npm run typecheck && npm run lint && npm test && npm run build` before opening a pull request.
4. Keep changes focused and describe user-visible behaviour in the PR.
