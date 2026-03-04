const { Client, GatewayIntentBits } = require("discord.js");
const express = require("express");
require("dotenv").config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.once("ready", () => {
  console.log(` Bot logged in as ${client.user.tag}`);
  console.log(
    `📨  Invite URL: https://discord.com/oauth2/authorize?client_id=${client.user.id}&permissions=66560&scope=bot`
  );
});

const app = express();
app.use(express.json());

app.get("/search", async (req, res) => {
  try {
    const { word, limit, guildId } = req.query;

    if (!word || limit === undefined) {
      return res
        .status(400)
        .json({ error: "Both 'word' and 'limit' query params are required." });
    }

    const minLength = parseInt(limit, 10);
    if (isNaN(minLength)) {
      return res
        .status(400)
        .json({ error: "'limit' must be a valid number." });
    }

    let guilds;
    if (guildId) {
      const guild = client.guilds.cache.get(guildId);
      if (!guild) {
        return res.status(404).json({
          error: `Guild ${guildId} not found. Make sure the bot is a member.`,
        });
      }
      guilds = [guild];
    } else {
      guilds = [...client.guilds.cache.values()];
    }

    if (guilds.length === 0) {
      return res
        .status(404)
        .json({ error: "The bot is not a member of any guild." });
    }

    const results = [];

    for (const guild of guilds) {
      const channels = guild.channels.cache.filter(
        (ch) => ch.isTextBased() && !ch.isThread() && ch.viewable
      );

      for (const [, channel] of channels) {
        try {
          let lastId;
          let keepFetching = true;

          while (keepFetching) {
            const options = { limit: 100 };
            if (lastId) options.before = lastId;

            const messages = await channel.messages.fetch(options);
            if (messages.size === 0) break;

            for (const [, msg] of messages) {
              const content = msg.content;
              if (
                content.length > minLength &&
                content.toLowerCase().includes(word.toLowerCase())
              ) {
                results.push({
                  guildId: guild.id,
                  guildName: guild.name,
                  channelId: channel.id,
                  channelName: channel.name,
                  messageId: msg.id,
                  content: content,
                  author: msg.author.tag,
                  createdAt: msg.createdAt.toISOString(),
                });
              }
            }

            lastId = messages.last().id;

            if (messages.size < 100) keepFetching = false;
          }
        } catch (err) {
          console.warn(
            `Skipped #${channel.name} in ${guild.name}: ${err.message}`
          );
        }
      }
    }

    return res.json({
      query: { word, limit: minLength },
      totalResults: results.length,
      results,
    });
  } catch (err) {
    console.error("Search error:", err);
    return res.status(500).json({ error: "Internal server error." });
  }
});

app.get("/", (_req, res) => {
  res.json({
    status: "ok",
    guilds: client.guilds.cache.size,
    uptime: process.uptime(),
  });
});


const PORT = process.env.PORT || 3000;

client.login(process.env.DISCORD_TOKEN).then(() => {
  app.listen(PORT, () => {
    console.log(` API listening on http://localhost:${PORT}`);
  });
});
