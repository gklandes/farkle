# Farkle

An Angular 22 app. Needs Node 24 (pinned in `.tool-versions`).

```bash
npm install
```

- `npm start`: dev server at http://localhost:4200/
- `npm test`: unit tests (Vitest)
- `npm run build`: production build in `dist/`

## Offline play

The production build installs a service worker, so once the app has been
loaded it starts again with no connection. Browsers only allow this over HTTPS
or on `localhost`, so it does nothing on `npm start` or over a plain `http://`
network address.

## Published copy

Every push to `master` is tested, built and published to
https://gklandes.github.io/farkle/ by `.github/workflows/pages.yml`.
