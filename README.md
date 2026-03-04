# Discord Message Search Bot

A Discord bot with a REST API that searches messages across **all channels** in every server it belongs to.

---

## Setup

### 1. Create a Discord Application & Bot

1. Go to [Discord Developer Portal](https://discord.com/developers/applications) → **New Application**.
2. Go to **Bot** → click **Add Bot**.
3. Enable these **Privileged Gateway Intents**:
   - **Message Content Intent** ✅
   - **Server Members Intent** ✅ (optional)
4. Copy the **Bot Token**.

### 2. Configure environment

```bash
cp .env.example .env
```

Paste your bot token into `.env`:

```
DISCORD_TOKEN=your-bot-token-here
PORT=3000
```

### 3. Install & Run

```bash
npm install
node index.js
```

### 4. Invite the bot to a server

When the bot starts it prints an invite URL in the console. Open that link in a browser and select the server you want to add it to.

Or build the URL yourself:

```
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=66560&scope=bot
```

> **Permission 66560** = Read Messages + Read Message History

---

## API

### `GET /search`

Search messages across all channels in the bot's servers.

| Query Param | Required | Description |
|-------------|----------|-------------|
| `word`      | yes      | Word to search for (case-insensitive) |
| `limit`     | yes      | Minimum character length of the message |
| `guildId`   | no       | Restrict search to a specific server |

#### Example

```bash
curl "http://localhost:3000/search?word=pikachu&limit=80"
```

#### Response

```json
{
  "query": { "word": "pikachu", "limit": 80 },
  "totalResults": 2,
  "results": [
    {
      "guildId": "123456789",
      "guildName": "My Server",
      "channelId": "987654321",
      "channelName": "general",
      "messageId": "111222333444",
      "content": "I think pikachu is the best starter pokemon and nobody can change my mind about that honestly",
      "author": "Ash#1234",
      "createdAt": "2026-03-01T12:00:00.000Z"
    }
  ]
}
```

### `GET /`

Health check — returns bot status, guild count, and uptime.

---

## How it works

1. The bot connects to Discord and joins any server it's invited to.
2. The Express API exposes a `/search` endpoint.
3. On each request, it iterates over every text channel in the target guild(s), paginates through the full message history, and filters messages that:
   - **contain** the search `word` (case-insensitive)
   - have a character length **greater than** the `limit`
4. Results are returned as JSON.
