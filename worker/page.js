// What somebody sees who opens the helper's own address in a browser: whether the key works, and until it does, how to put it in, one step at a time.
// There is no script on it and nothing to fill in, so no key can ever pass through it, and it says nothing that isn't for everybody's eyes.
const CONSOLE = 'https://platform.claude.com/', HERE = 'https://dash.cloudflare.com/?to=/:account/workers/services/view/flowscape-look/production/', APP = 'https://linglab.org/flowscape/';
const to = (u, t) => `<a class="alt" href="${u}" target="_blank" rel="noopener">${t}</a>`;

const STEPS = [
  ['Give FlowScape a workspace', d => `<p>Press <b>Create workspace</b> and call it FlowScape. What it spends is then counted by itself.</p>${to(CONSOLE + 'settings/workspaces', 'Open Workspaces')}`],
  ['Put a lid on it', d => `<p>Under <b>Workspace limits</b>, choose FlowScape. Press <b>Set limit</b> and type ${d}. The helper stops before that by itself, so this is the second lock on the door.</p>${to(CONSOLE + 'spending/spend-limits', 'Open Spend limits')}`],
  ['Make the key', () => `<p>Press <b>Create key</b>. If it first offers other ways to connect, choose <b>Somewhere else</b>. Then:</p><ul><li>link it to yourself</li><li>make its scope the FlowScape workspace, not the whole organization</li><li>let it expire <b>Never</b></li></ul><p>Copy it.</p>${to(CONSOLE + 'keys/api-keys', 'Open API keys')}`],
  ['Put it in', (d, again) => `<p>${again ? 'At the top, press the pencil beside <code>ANTHROPIC_API_KEY</code> and paste the new key.' : 'At the top, press <b>Add variable</b>. In <b>Key</b> goes the name, <code>ANTHROPIC_API_KEY</code>. In <b>Value</b> goes the key you copied. Tick <b>Secret</b>.'} Then press the blue button.</p>${to(HERE + 'settings', 'Open the helper’s settings')}`],
];
const steps = (d, from = 0) => `<ol style="counter-reset:n ${from}">${STEPS.slice(from).map(([t, f]) => `<li><h2>${t}</h2>${f(d, from > 0)}</li>`).join('')}</ol><p class="end"><a class="go" href="/">Check the key</a></p><p class="small">After the last step it can take half a minute until the key is in.</p>`;

// s: { key: none|unknown|scope|busy|good, each, dollars, looks, part: how much of the month's money is used, 0..1, shut: ''|month|day|rest }
const SAY = {
  none: s => ['One key to go', `<p class="lead">The helper is up and waiting for Sam’s key. Four steps, about five minutes, and people without a key of their own can let Claude look at their room.</p>${steps(s.dollars)}`],
  unknown: s => ['Claude doesn’t know this key', `<p class="lead">A letter may be missing, or the key was deleted or has run out. Make a new one and put it in again.</p>${steps(s.dollars, 2)}`],
  scope: s => ['The key has the wrong scope', `<p class="lead">Claude knows it, but it can’t be used like this. Its scope has to be the FlowScape workspace alone. Make a new one and put it in again.</p>${steps(s.dollars, 2)}`],
  busy: () => ['The key is in', `<p class="lead">Claude can’t be reached just now to try it. Check again in a minute.</p><p class="end"><a class="go" href="/">Check the key</a></p>`],
  good: s => [s.shut === 'rest' ? 'Resting for an hour' : s.shut === 'month' ? 'This month is used up' : s.shut === 'day' ? 'Today is used up' : 'The key works', `<p class="lead">${{ rest: 'Claude turned the last look down, so nobody is offered one for an hour. The log says why.', month: 'It opens again on the first. A key of one’s own works at any time.', day: 'It opens again at nine in the morning, Eastern time. A key of one’s own works at any time.' }[s.shut] || `Whoever has no key of their own now gets ${s.each} looks a day, until the looks of a month come to $${s.dollars}.`}</p><div class="card"><i style="width:${Math.max(1.5, Math.min(100, s.part * 100)).toFixed(1)}%"></i></div><p class="count"><span><b>${s.looks}</b> ${s.looks === 1 ? 'look' : 'looks'} this month</span><span><b>${s.part > 0 && s.part < .01 ? 'under 1' : Math.round(s.part * 100)}%</b> of $${s.dollars}</span></p><p class="end">${s.shut === 'rest' ? `<a class="go" href="${HERE}observability" target="_blank" rel="noopener">Open the log</a>` : `<a class="go" href="${APP}">Open FlowScape</a>`}<a class="alt" href="/">Look again</a></p><p class="small">Scans with a key of your own, put into FlowScape itself, don’t count here.</p>`],
};

export const PAGE = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'", 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' };
export function page(s) {
  const [title, body] = SAY[s.key](s);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${title} · FlowScape’s helper</title><meta name="theme-color" content="#0c0922"><link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='9' fill='%230c0922'/><path d='M4 20c5-9 8 5 13-3s7-3 11-7v18H4z' fill='%232f14d8'/><path d='M4 25c6-6 9 2 13-3s7-1 11-4v10H4z' fill='%236ff0b0'/></svg>"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bagel+Fat+One&family=Figtree:wght@400;600;700&display=swap"><style>
:root{color-scheme:dark;--ink:#0c0922;--ink2:#1f1947;--paper:#e9eefc;--soft:#b4b4d9;--hot:#6ff0b0;--sun:#dbeaff}
*{box-sizing:border-box;min-width:0}html{-webkit-text-size-adjust:100%}
body{margin:0;min-height:100vh;min-height:100dvh;display:flex;flex-direction:column;background:var(--ink);color:var(--paper);font:17px/1.5 Figtree,system-ui,sans-serif}
main{flex:1;width:100%;max-width:640px;margin:0 auto;padding:calc(22px + env(safe-area-inset-top)) max(22px,env(safe-area-inset-right)) 36px max(22px,env(safe-area-inset-left))}
.mark{display:inline-block;font:400 22px/1 'Bagel Fat One',system-ui;color:var(--sun);text-decoration:none;padding:10px 0}
h1{font:400 clamp(40px,10.5vw,64px)/1 'Bagel Fat One',system-ui;color:var(--sun);margin:26px 0 16px;text-wrap:balance}
.lead{font-size:19px;line-height:1.45;margin:0 0 30px;max-width:32em;text-wrap:pretty}
ol{list-style:none;margin:0;padding:0}li{margin:0}ol>li{counter-increment:n;position:relative;padding:20px 0 24px 58px;border-top:1px solid #2b2560}ol>li::before{content:counter(n);position:absolute;left:2px;top:15px;font:400 42px/1 'Bagel Fat One',system-ui;color:var(--hot)}
h2{font:700 20px/1.25 Figtree,system-ui;margin:0 0 6px}li p{margin:0 0 12px;max-width:34em}ul{margin:-4px 0 12px;padding:0 0 0 20px}ul li{padding:2px 0}ul li::marker{color:var(--hot)}
code{font:600 .88em/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:var(--ink2);border-radius:7px;padding:2px 7px;-webkit-user-select:all;user-select:all;overflow-wrap:anywhere}
.go,.alt{display:inline-flex;align-items:center;min-height:48px;padding:0 22px;border-radius:26px 22px 28px 20px;font-weight:700;font-size:17px;text-decoration:none}.alt{background:var(--ink2);color:var(--paper)}.go{background:var(--hot);color:#04251a}
.go:hover,.alt:hover{filter:brightness(1.12)}a:focus-visible{outline:3px solid var(--sun);outline-offset:3px;border-radius:14px}
.end{display:flex;flex-wrap:wrap;gap:10px;margin:0;padding:24px 0 0;border-top:1px solid #2b2560}.small{font-size:15px;line-height:1.42;color:var(--soft);margin:16px 0 0}
.card{height:18px;border-radius:9px 11px 8px 10px;background:var(--ink2);overflow:hidden}.card i{display:block;height:100%;border-radius:inherit;background:var(--hot)}.count{display:flex;justify-content:space-between;gap:16px;color:var(--soft);margin:10px 0 28px}.count b{color:var(--paper)}
.waves{display:block;width:100%;height:clamp(70px,13vw,150px)}
</style></head><body><main><a class="mark" href="${APP}">FlowScape</a><h1>${title}</h1>${body}</main><svg class="waves" viewBox="0 0 1200 150" preserveAspectRatio="none" aria-hidden="true"><path d="M0 92C160 10 260 128 430 74S690 40 820 66s220 14 380-46v130H0z" fill="#2f14d8"/><path d="M0 122c190-62 300 34 480-10s250-26 390-4 190 4 330-34v76H0z" fill="#6ff0b0"/></svg></body></html>`;
}
