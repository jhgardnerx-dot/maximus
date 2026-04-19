# MAXIMUS v3 — Superhuman AI Stack

**Jake Gardner's unified command center for ES Technical Services, TaikaTranslations BD, and APEX AI.**

Full-stack Next.js 14. Role-aware. Document-aware. Voice-enabled. Search-connected. CRM-integrated. Auto-summarizing. Zapier-connected. PWA-installable.

---

## Feature Set

| Feature | Status | Details |
|---|---|---|
| **Role Selector** | ✅ v1 | ES Technical / Taika BD / APEX AI — locks AI routing + system prompts |
| **14 Task Types** | ✅ v1 | Pre-configured AI stacks per task, expert system prompts |
| **Claude Streaming** | ✅ v1 | Direct Anthropic API, edge runtime, word-by-word |
| **Session Sidebar** | ✅ v1 | Multi-session, per-role color coding |
| **Document Upload** | ✅ v2 | PDF/TXT/MD/CSV drag-drop, injected as context |
| **Intel Search** | ✅ v2 | Perplexity live search → inject into chat |
| **HubSpot CRM Log** | ✅ v2 | BD sessions → HubSpot notes + contact linking |
| **PWA / Mobile** | ✅ v2 | Home screen installable, service worker, offline shell |
| **Voice Input** | ✅ v3 | Web Speech API, live transcript, auto-append |
| **Session Persistence** | ✅ v3 | Auto-save to localStorage, full restore on refresh |
| **Auto-Summarize** | ✅ v3 | Claude generates structured summary — Decisions, Actions, Next Steps |
| **Zapier Webhook** | ✅ v3 | Fires on session close with full payload → any Zapier app |

---

## Deploy to Vercel (5 minutes)

```bash
unzip maximus-v3.zip
cd maximus
npm install
vercel deploy
```

**Environment Variables** (Vercel Dashboard → Project Settings → Environment Variables):

| Variable | Required | Where to get it |
|---|---|---|
| `ANTHROPIC_API_KEY` | ✅ | console.anthropic.com |
| `PERPLEXITY_API_KEY` | Optional | perplexity.ai/settings/api |
| `HUBSPOT_API_KEY` | Optional | HubSpot → Settings → Integrations → Private Apps |
| `ZAPIER_WEBHOOK_URL` | Optional | zapier.com → Webhooks by Zapier → Catch Hook |

Or enter any/all keys directly in the app via ⚙ Settings — stored in browser localStorage.

---

## Local Development

```bash
cd maximus
npm install
cat > .env.local << EOF
ANTHROPIC_API_KEY=sk-ant-...
PERPLEXITY_API_KEY=pplx-...
HUBSPOT_API_KEY=pat-na1-...
ZAPIER_WEBHOOK_URL=https://hooks.zapier.com/hooks/catch/...
EOF
npm run dev
# → http://localhost:3000
```

---

## PWA Installation

**iPhone/iPad (Safari):** Open Vercel URL → Share → Add to Home Screen → "MAXIMUS"

**Android (Chrome):** Open URL → ⋮ → Add to Home Screen / Install App

---

## Voice Input

Supported in Chrome, Edge, Safari (iOS 15+), Android Chrome.

- Tap the **mic icon** in the input bar
- Pulsing red ring = actively listening
- Live transcript appears below the input
- Final words auto-append to your message
- Tap again to stop; then hit Send

---

## Session Persistence

Sessions survive browser refresh, tab close, and PWA background kill.

- Auto-saves every 600ms after any change
- "● saving" / "✓ saved" indicator in top bar
- Full restore on app load including messages, docs, summaries
- To clear all sessions: Settings → (future: Clear Storage button) or `localStorage.removeItem('maximus-sessions')` in DevTools

---

## Auto-Summarize

Click **Summary** in the top bar (appears after 2+ messages).

Claude generates a structured executive summary:
1. Key Decisions Made
2. Action Items (with owner/deadline if mentioned)
3. Next Steps
4. Critical Information

From the summary modal you can:
- **Copy** to clipboard
- **Push to HubSpot** as a note (requires HubSpot key)
- **Fire Zapier** manually (requires webhook URL)
- **Regenerate** with a fresh Claude call

Auto-summary also runs on session close (when you click the trash/close button).

---

## Zapier Webhook

Fires automatically on session close. Payload shape:

```json
{
  "event": "apex_session_ended",
  "timestamp": "2026-04-18T14:30:00Z",
  "session": {
    "id": "abc123",
    "label": "Taika BD · RFP Evaluation",
    "role": "TaikaTranslations BD",
    "taskType": "RFP / Solicitation Evaluation",
    "messageCount": 12,
    "createdAt": "...",
    "durationMinutes": 23
  },
  "summary": "Key Decisions: Bid on Michigan RFP...",
  "lastMessages": [...],
  "meta": { "source": "MAXIMUS", "version": "v3" }
}
```

**Example Zapier workflows:**
- → **HubSpot Deal**: Create/update deal with session summary as note
- → **Slack**: Post session summary to `#bd-pipeline` or `#taika-intel`
- → **Google Sheets**: Log every session to a tracking spreadsheet
- → **Notion**: Create a page per session in your BD database
- → **Email**: Send session recap to yourself

---

## Architecture

```
maximus/
├── app/
│   ├── page.tsx              ~2,200 lines — full UI
│   │   ├── RoleSelectorModal     Session start role/task picker
│   │   ├── AIStackPanel          Active AI chain display
│   │   ├── DocUploadPanel        File attach + drag-drop
│   │   ├── SearchPanel           Perplexity live search + inject
│   │   ├── HubSpotModal          CRM session logger
│   │   ├── SummaryModal          Auto-summary display + actions
│   │   ├── MessageBubble         Streaming markdown chat
│   │   └── SettingsDrawer        All keys + Zapier URL
│   ├── layout.tsx             PWA meta + service worker init
│   ├── globals.css            Design system + mobile CSS
│   └── api/
│       ├── chat/route.ts      Claude streaming (Edge)
│       ├── search/route.ts    Perplexity search proxy
│       └── hubspot/route.ts   HubSpot note/contact creator
├── lib/
│   └── data.ts               Roles, 14 task types, 13 system prompts
├── public/
│   ├── manifest.json          PWA manifest
│   ├── sw.js                  Service worker
│   └── icon-192.svg           App icon
└── vercel.json
```

---

## Preloaded Company Context

**TaikaTranslations:** GSA MAS `47QRAA18D00GT` · CAGE `7DC52` · UEI `RHLDHERH8PG3` · NAICS `541930`

**ES Technical:** RCRA/CERCLA/TSCA/DOE · EnergySolutions Clive WAC · 40 CFR 268 · 49 CFR 171-178 · 10 CFR 61.55

**APEX AI:** Custom GPT architecture · Copilot Studio · AI workflow consulting

**Personal:** Living to Conquer, Not Conform · Six pillars: Physical, Mental, Spiritual, Financial, Community, Service
