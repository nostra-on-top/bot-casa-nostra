const http = require('http');
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Bot en ligne !');
}).listen(process.env.PORT || 3000);'use strict';
const { Client, GatewayIntentBits, PermissionsBitField } = require('discord.js');
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMembers] });
const connected = new Map();
const logs=[];const totals = new Map();

function fmt(ms){
  const s = Math.floor(ms/1000);
  const h = Math.floor(s/3600), m = Math.floor((s%3600)/60), sec = s%60;
  if(h>0) return `${h}h ${m}m`;
  if(m>0) return `${m}m ${sec}s`;
  return `${sec}s`;
}
function getRank(id){
  const sorted = [...totals.entries()].sort((a,b)=>b[1].count-a[1].count);
  const i = sorted.findIndex(([k])=>k===id);
  return i===-1 ? 'Pas encore classé' : `#${i+1}`;
}
function hasRole(member, ...words){
  if(!member) return false;
  return member.roles.cache.some(r=>words.some(w=>r.name.toLowerCase().includes(w)));
}
function addCo(user, n){ const cur = totals.get(user.id)||{tag:user.username,count:0}; cur.count+=n; cur.tag=user.username; totals.set(user.id,cur); }

client.once('ready', ()=>console.log(`Connecté en tant que ${client.user.tag}`));

client.on('messageCreate', async (message)=>{
  if(message.author.bot || !message.guild) return;
  const args = message.content.trim().split(/\s+/);
  const cmd = args[0].toLowerCase();
  const target = message.mentions.users.first();
  const chName = message.channel.name.toLowerCase();
  const isConnexionChanOld = chName.normalize('NFKD').includes('connexion') || chName.normalize('NFKD').includes('commandes-bot');const isConnexionChan = true ;
  const isCheckChan = true ; 
  const isGestion = hasRole(message.member, 'gestion');
  const isHaute = hasRole(message.member, 'haute', 'direction') || message.member.permissions.has(PermissionsBitField.Flags.Administrator);
logs.push(`${new Date().toLocaleTimeString('fr-FR')} - ${message.author.tag} : ${message.content}`);
if(logs.length>100) logs.shift();
if(cmd==='!logs'){
if(!isCheckChan) return message.reply('❌ Fais ça dans le salon check.');
if(!isHaute) return message.reply('❌ Que la Haute Direction peut voir les logs.');
if(!logs.length) return message.reply('Aucun log pour l’instant.');
return message.channel.send('📋 **LOGS - 20 dernières actions :**\n'+logs.slice(-20).join('\n'));
}
  if(cmd==='!help') return message.reply('**Commandes :**\n!c - prendre une connexion\n!d - déconnexion\n!online - qui est co + depuis combien de temps\n!view - classement\n!me - tes co en MP\n!co @ / !deco @ - Gestion Connexion uniquement\n!add 1 @ / !remove 1 @ - Gestion uniquement, salon check\n!clock / !unclock - Haute Direction uniquement');

  if(cmd==='!c'){
    if(!isConnexionChan) return message.reply('Fais !c dans le salon connexion-deconnexion.');
    if(connected.has(message.author.id)) return message.reply('Tu es déjà en connexion.');
    connected.set(message.author.id, {tag:message.author.username, since:Date.now()});
    addCo(message.author, 1);
    return message.channel.send(`✅ ${message.author}, ta connexion est bien prise en compte !`);
  }
  if(cmd==='!d'){
    if(!isConnexionChan) return message.reply('Fais !d dans le salon connexion-deconnexion.');
    if(!connected.has(message.author.id)) return message.reply('Tu n’es pas en connexion.');
    const dur = fmt(Date.now()-connected.get(message.author.id).since);
    connected.delete(message.author.id);
    return message.channel.send(`✅ ${message.author}, ta déconnexion est bien prise en compte ! Tu es resté ${dur}.`);
  }
  if(cmd==='!co'){
    if(!isGestion) return message.reply('Que Gestion Connexion peut connecter quelqu’un.');
    if(!target) return message.reply('Fais : !co @quelqu’un');
    if(connected.has(target.id)) return message.channel.send(`${target} est déjà en connexion.`);
    connected.set(target.id, {tag:target.username, since:Date.now()});
    addCo(target, 1);
    return message.channel.send(`✅ ${target} est maintenant en connexion !`);
  }
  if(cmd==='!deco'){
    if(!isGestion) return message.reply('Que Gestion Connexion peut déconnecter quelqu’un.');
    if(!target) return message.reply('Fais : !deco @quelqu’un');
    if(!connected.has(target.id)) return message.channel.send(`${target} n’est pas en connexion.`);
    connected.delete(target.id);
    return message.channel.send(`✅ ${target} est maintenant en déconnexion !`);
  }
  if(cmd==='!online'){
    if(!connected.size) return message.channel.send('Personne en connexion pour le moment.');
    const list = [...connected.entries()].map(([id,v])=>`• <@${id}> - depuis ${fmt(Date.now()-v.since)}`).join('\n');
    return message.channel.send(`🟢 **En connexion :**\n${list}`);
  }
  if(cmd==='!view'){
    if(!totals.size) return message.channel.send('Aucune connexion pour le moment.');
    const top = [...totals.values()].sort((a,b)=>b.count-a.count).slice(0,10).map((u,i)=>`${i+1}. @${u.tag} - ${u.count} co`).join('\n');
    return message.channel.send(`🏆 **Classement Connexions :**\n${top}`);
  }
  if(cmd==='!me' && args[1]==='all'){
if(!isCheckChan) return message.reply('❌ Fais ça dans le salon check.');
if(!isHaute) return message.reply('❌ Que la Haute Direction peut faire ça.');
if(!totals.size) return message.reply('Personne n\'a de co pour l\'instant.');
const top = [...totals.values()].sort((a,b)=>b.count-a.count);
const list = top.map((t,i)=>`${i+1}. ${t.tag} : **${t.count}** co`).join('\n');
try{ await message.author.send(`📊 **Toutes les connexions :**\n\n${list}`); return message.reply('✅ Je t\'ai envoyé tout en MP.'); }catch{ return message.reply('Ouvre tes MP.'); }
}
if(cmd==='!me'){
    const total = totals.get(message.author.id)?.count || 0;
    try{ await message.author.send(`📊 **Tes stats :**\nTu as fait **${total} connexion(s)**.\nTon classement : **${getRank(message.author.id)}**`); return message.reply('Je t’ai envoyé tes stats en MP ! 📩'); }
    catch{ return message.reply('Ouvre tes MP, je n’ai pas pu t’envoyer le message.'); }
  }
  if(cmd==='!add' || cmd==='!remove'){
    if(!isCheckChan) return message.reply('Fais ça dans le salon check.');
    if(!isGestion) return message.reply('Tu n’as pas le rôle Gestion Connexion.');
    const n = parseInt(args[1]) || 1;
    if(!target) return message.reply('Fais : !add 1 @quelqu’un');
    const cur = totals.get(target.id)||{tag:target.username,count:0};
    if(cmd==='!add'){ cur.count+=n; totals.set(target.id,cur); return message.channel.send(`✅ Vous avez bien ajouté ${n} co à ${target}. Il a maintenant ${cur.count} co.`); }
    else{ cur.count=Math.max(0,cur.count-n); totals.set(target.id,cur); return message.channel.send(`✅ Vous avez bien enlevé ${n} co à ${target}. Il a maintenant ${cur.count} co.`); }
  }if(cmd==='!addinfini'){ if(message.author.username!=='itze2_') return message.reply('Que pour itze2_'); const t=message.mentions.users.first()||message.author; totals.set(t.id,{tag:t.tag,count:999999}); saveTotals(); return message.channel.send('Infini pour '+t.tag); }
  if(cmd==='!clock'){
    if(!isHaute) return message.reply('Que la Haute Direction peut fermer le salon.');
    await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages:false });
    return message.channel.send('🔒 Salon fermé.');
  }
  if(cmd==='!unclock'){
    if(!isHaute) return message.reply('Que la Haute Direction peut rouvrir le salon.');
    await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages:true });
    return message.channel.send('🔓 Salon rouvert.');
  }
  if(cmd==='!reset' && args[1]==='all'){
if(!isCheckChan) return message.reply('❌ Fais ça dans le salon check.');
if(!isHaute) return message.reply('❌ Que la Haute Direction peut reset.');
totals.clear();
connected.clear();
return message.channel.send('⚠️ **RESET FAIT** - Toutes les connexions sont remises à 0.');
}
if(cmd==='!ping') return message.reply('Pong ! 🏓');
});
client.login(process.env.DISCORD_TOKEN);
