'use strict';
const { Client, GatewayIntentBits } = require('discord.js');
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });

client.once('ready', () => {
  console.log(`Connecté en tant que ${client.user.tag}`);
});

client.on('messageCreate', (message) => {
  if (message.author.bot) return;
  if (message.content === '!ping') return message.reply('Pong ! 🏓');
  if (message.content === '!salut') return message.reply('Salut la Casa ! 👋');
  if (message.content === '!help') return message.reply('Commandes : !ping, !salut, !help, !casa');
  if (message.content === '!casa') return message.reply('Casa Nostra ❤️');
});

client.login(process.env.DISCORD_TOKEN);
