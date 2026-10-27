# Deploy Educated? on Vercel

## Project root

Deploy the `outputs/educated` folder, not its parent workspace. This is the folder containing `package.json`, `app/` and `public/`. Choose the **Next.js** framework preset. Keep the default output directory; do not use a static export because the chat endpoints need server functions.

The app has no Vercel project linked yet. The Vercel account/team and project must be verified before publishing or overwriting anything. A Vercel connection has been offered in this chat; completing it allows deployment to continue. No public deployment is claimed until Vercel returns a successful result and its URL.

## First deployment

Use the existing labelled prepared-chat mode initially. No API key is needed for this. The `.vercelignore` allowlist uploads only application source and build inputs, excluding local `.env` secrets, dependency caches, test screenshots and private local state. `.vercel/` is also ignored by Git.

If using the Vercel CLI yourself, in this project folder run:

```sh
npx vercel login
npx vercel
```

Confirm your intended account/team and project. For a new project the first deployment can be production even without `--prod`; inspect the selected target carefully. For later production updates use:

```sh
npx vercel --prod
```

Do not use `--public`: that flag exposes deployment source, not merely the website. Never put API keys in command arguments, `vercel.json`, a component, or a `NEXT_PUBLIC_` variable.

## Live AI, later

To enable live replies, enter `OPENAI_API_KEY` as a secret in the Vercel project's environment-variable settings; optionally set `OPENAI_MODEL=gpt-5-mini`. Select the intended environment, then redeploy. Local `.env.local` is not uploaded or automatically copied. Keep using prepared mode until public AI access has appropriate protection and spending controls: the existing in-memory request limit is prototype-only and is not a global quota across serverless instances. Do not paste keys into this chat.

## Verify the published site

Check `/`, `/people`, `/artwork` and `/discover`, then open a group discussion and an artwork detail. `/api/chat` and `/api/discussion` report `demo` or `live` without disclosing credentials. A table's history is kept in its browser tab, so a local table URL does not transfer local conversations to a different browser or the deployed domain.

## References

- [Vercel deployment commands](https://vercel.com/docs/cli/deploy)
- [Vercel login](https://vercel.com/docs/cli/login)
- [Deployment exclusions](https://vercel.com/docs/deployments/vercel-ignore)
