# The helper

`worker.js` runs on Cloudflare and lets people without a key of their own have Claude look at their room now and then, with Sam's. The app finds it by itself at the address in `js/claude.js` (`HELPER`): as soon as it answers there, the switch on the scan's card works without a key.

- It takes one photo of at most 1280 pixels, and nothing else. The question is put together here, from the same `js/ask.js` the app uses, so it is of no use for anything but planning a show for a room. How large the photo is, it reads from the file, not from whoever sent it.
- **Limits** (`wrangler.toml`): 3 looks a person a day, 12 an hour and 30 a day for everybody together. One costs about ten cents, at the very most twenty. When the day's looks are gone it is closed until nine the next morning, Eastern time, and naming things by hand still works. A look that came to nothing doesn't count.
- The counting is done in one place, a Durable Object, so many people at once can't make it count wrong.
- The photo is passed on and forgotten. Who asked is kept as a number made from their address and the date, and only until the day is over. The log has the size of the picture, the tokens, and what went wrong.

## Putting it up

1. In the [Cloudflare dashboard](https://dash.cloudflare.com/?to=/:account/workers-and-pages): **Create application**, **GitHub**, choose `flowscape`. The name has to be `flowscape-look`, the root directory `worker`, no build command, and `npx wrangler deploy` to deploy. From then on every change to `main` puts it up again. Or by hand: `cd worker && npx wrangler deploy`.
2. In the [Claude Console](https://platform.claude.com/keys/api-keys): make a key called FlowScape helper for a workspace of its own, and give that workspace a monthly limit under Spend limits.
3. On the Worker's **Settings**, under **Variables and Secrets**: add a **Secret** called `ANTHROPIC_API_KEY` with that key. Until it is there the helper says it is resting.

To close it at any time, take the secret away. `npx wrangler dev` in this folder runs it on your own computer; keep a test key in `.dev.vars`, which is not checked in.
