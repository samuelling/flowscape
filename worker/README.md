# The helper

`worker.js` runs on Cloudflare and lets people without a key of their own have Claude look at their room now and then, with Sam's. The app finds it by itself at the address in `js/claude.js` (`HELPER`): as soon as it answers there, the switch on the scan's card works without a key.

- It takes one photo of at most 1280 pixels, and nothing else. The question is put together here, from the same `js/ask.js` the app uses, so it is of no use for anything but planning a show for a room. How large the photo is, it reads from the file, not from whoever sent it.
- **Limits** (`wrangler.toml`): $75 a month for everybody together. It adds up what each look really came to, from the tokens Claude reports, and closes until the first when another one might go over. Within that, 3 looks a person a day, 12 an hour and 30 a day for everybody together; when the day's are gone it is closed until nine the next morning, Eastern time. One look costs about three cents (the first real one: 3,616 tokens read, 612 written, 2.7 cents), at the very most twenty. Naming things by hand always works, and so does a key of one's own. A look that came to nothing doesn't count.
- The counting is done in one place, a Durable Object, so many people at once can't make it count wrong.
- The photo is passed on and forgotten. Who asked is kept as a number made from their address and the date, and only until the day is over. The log has the size of the picture, the tokens, what it cost, what the month has cost so far, and what went wrong.

Open the helper's own address in a browser, https://flowscape-look.samuelling.workers.dev, and a small page (`page.js`) says how it stands: until there is a key that works, the steps for putting one in; after that, how much of the month is used. It tries a new key by itself, which costs nothing. If Claude turns a look down because of the account, nobody is offered one for an hour; a picture Claude can't read counts for whoever sent it.

## Putting it up

1. In the [Cloudflare dashboard](https://dash.cloudflare.com/?to=/:account/workers-and-pages): **Create application**, **GitHub**, choose `flowscape`. The name has to be `flowscape-look`, the root directory `worker`, no build command, and `npx wrangler deploy` to deploy. From then on a change to `main` puts it up again; with `worker/*` and `js/ask.js` as the build watch paths, only one that matters to it. Or by hand: `cd worker && npx wrangler deploy`.
2. In the [Claude Console](https://platform.claude.com/keys/api-keys): make a workspace of its own, then a key called FlowScape helper with that one workspace as its scope (not the whole organization: such a key would have to say each time which workspace it means), and hold that workspace to $75 a month under Spend limits. That is the second lock: the helper stops by itself before it gets there.
3. On the Worker's **Settings**, at the very top under **Runtime variables and secrets** (not the ones further down under Builds): **Add variable**. In the box called Key goes the name, `ANTHROPIC_API_KEY`; in Value goes the key itself. Tick **Secret**, then **Add variable and deploy**. Until it is there the app doesn't offer the shared key at all.

To close it at any time, take the secret away. `npx wrangler dev` in this folder runs it on your own computer; keep a test key in `.dev.vars`, which is not checked in.
