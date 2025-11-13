// === THE SYSTEM: MONARCH EDITION ===
// 👑 WhatsApp XP Bot for Group Debates
// Created for Caleb the Monarch 😎

// === IMPORTS ===
import makeWASocket, {
    useMultiFileAuthState,
    fetchLatestBaileysVersion,
} from "@whiskeysockets/baileys";
import qrcode from "qrcode-terminal";
import fs from "fs";

// === MONARCH CONFIG ===
const MONARCH = "233501356128@s.whatsapp.net"; // 👈 replace with your full WhatsApp ID
const XP_FILE = "./xpData.json";

// === LOAD XP DATA ===
let xpData = {};
if (fs.existsSync(XP_FILE)) {
    xpData = JSON.parse(fs.readFileSync(XP_FILE));
} else {
    fs.writeFileSync(XP_FILE, JSON.stringify({}));
}

// === RANK SYSTEM ===
function getRank(xp) {
     { name: "Peasant", xp: 0 },
  { name: "Merchant", xp: 50 },
  { name: "Warrior", xp: 100 },
  { name: "Knight", xp: 250 },
  { name: "Baron", xp: 500 },
  { name: "Viscount", xp: 1000 },
  { name: "Count", xp: 1500 },
  { name: "Marquess", xp: 2500 },
  { name: "Duke", xp: 5000 },
  { name: "Grand Duke", xp: 7000 },
  { name: "Emperor", xp: 10000 },
  { name: "Monarch", xp: Infinity }
}

// === EMPEROR TITLES ===
const emperorTitles = [
    "Genghis Khan",
    "Alexander the Great",
    "Napoleon Bonaparte",
    "Ramses II",
    "Marcus Aurelius"
];

// === SAVE FUNCTION ===
function saveXP() {
    fs.writeFileSync(XP_FILE, JSON.stringify(xpData, null, 2));
}

// === RANDOM UTILITIES ===
function getRandomXP(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}
function mentionUser(jid) {
    return "@" + jid.split("@")[0];
}

// === START SOCKET ===
async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState("session");
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
        version,
        printQRInTerminal: true,
        auth: state,
    });

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("messages.upsert", async (msgUpdate) => {
        const msg = msgUpdate.messages[0];
        if (!msg.message || msg.key.fromMe) return;

        const from = msg.key.remoteJid;
        const sender = msg.key.participant || msg.key.remoteJid;
        const body =
            msg.message.conversation ||
            msg.message.extendedTextMessage?.text ||
            "";
        const text = body.trim();

        if (!text.startsWith(".")) return; // ignore non-commands

        const command = text.split(" ")[0].toLowerCase();

        // === .menu ===
        if (command === ".menu") {
            const menuMsg = `👑 *THE SYSTEM MENU* 👑

.join — Join THE SYSTEM
.rank — Check your XP and rank
.fight @user — Challenge a fight
.duel @user — Start a debate duel
.givexp @user <amount> — Monarch only
.steal @user — Emperor-only ability
.menu — Show this menu

⚔️ Let the battles begin. Glory to the Monarch!`;
            await sock.sendMessage(from, { text: menuMsg }, { quoted: msg });
        }

        // === .join ===
        if (command === ".join") {
            if (!xpData[sender]) {
                xpData[sender] = { xp: 0, rank: "Peasant" };
                saveXP();
                await sock.sendMessage(from, { text: "🎖️ Welcome to THE SYSTEM! You start as a humble *Peasant*." }, { quoted: msg });
            } else {
                await sock.sendMessage(from, { text: "🌀 You are already part of THE SYSTEM." }, { quoted: msg });
            }
        }

        // === .rank ===
        if (command === ".rank") {
            const user = xpData[sender];
            if (!user) {
                await sock.sendMessage(from, { text: "❌ You haven’t joined yet. Use .join first." }, { quoted: msg });
                return;
            }
            const rankMsg = `📊 *RANK CARD*
XP: ${user.xp}
Rank: ${user.rank}`;
            await sock.sendMessage(from, { text: rankMsg }, { quoted: msg });
        }

        // === .givexp (Monarch only) ===
        if (command === ".givexp") {
            if (sender !== MONARCH) {
                await sock.sendMessage(from, { text: "😒 You’re too weak to use this command." }, { quoted: msg });
                return;
            }

            const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid;
            if (!mentioned || mentioned.length === 0) {
                await sock.sendMessage(from, { text: "⚙️ Mention someone to give XP to. Example: .givexp @user 50" }, { quoted: msg });
                return;
            }

            const target = mentioned[0];
            const amount = parseInt(text.split(" ")[2]) || 0;

            if (!xpData[target]) xpData[target] = { xp: 0, rank: "Peasant" };

            xpData[target].xp += amount;
            xpData[target].rank = getRank(xpData[target].xp);

            // If newly becomes Emperor, assign title
            if (xpData[target].rank === "Emperor" && !xpData[target].title) {
                const title = emperorTitles[Math.floor(Math.random() * emperorTitles.length)];
                xpData[target].title = title;
                await sock.sendMessage(from, { text: `👑 ${mentionUser(target)} has ascended to *Emperor* status and earned the title *${title}*!` }, { quoted: msg, mentions: [target] });
            }

            saveXP();

            await sock.sendMessage(from, { text: `✅ Gave ${amount} XP to ${mentionUser(target)}.` }, { quoted: msg, mentions: [target] });
        }

        // === .fight ===
        if (command === ".fight") {
            const tagged = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid;
            if (!tagged || tagged.length === 0) {
                await sock.sendMessage(from, { text: "⚔️ You must mention someone to fight!" }, { quoted: msg });
                return;
            }

            const challenger = sender;
            const opponent = tagged[0];

            if (challenger === opponent) {
                await sock.sendMessage(from, { text: "😂 You can’t fight yourself." }, { quoted: msg });
                return;
            }

            if (opponent === MONARCH) {
                await sock.sendMessage(from, { text: "🤦‍♂️ Is this bravery or stupidity? Only fools would choose to fight the MONARCH!" }, { quoted: msg });
                return;
            }

            const winner = Math.random() < 0.5 ? challenger : opponent;
            const loser = winner === challenger ? opponent : challenger;
            const xpGain = getRandomXP(20, 60);

            if (!xpData[winner]) xpData[winner] = { xp: 0, rank: "Peasant" };

            xpData[winner].xp += xpGain;
            xpData[winner].rank = getRank(xpData[winner].xp);
            saveXP();

            await sock.sendMessage(
                from,
                {
                    text: `⚔️ *Battle Result!*\n\n${mentionUser(challenger)} vs ${mentionUser(opponent)}\n\n🏆 Winner: ${mentionUser(winner)} (+${xpGain} XP)\n💀 Loser: ${mentionUser(loser)}\n\nGlory to the Monarch! 👑`,
                    mentions: [challenger, opponent],
                },
                { quoted: msg }
            );
        }

        // === .duel ===
        if (command === ".duel") {
            const tagged = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid;
            if (!tagged || tagged.length === 0) {
                await sock.sendMessage(from, { text: "⚔️ You must mention someone to challenge! Example: .duel @username" }, { quoted: msg });
                return;
            }

            const challenger = sender;
            const opponent = tagged[0];

            if (challenger === opponent) {
                await sock.sendMessage(from, { text: "🌀 You can’t duel yourself, my friend." }, { quoted: msg });
                return;
            }

            if (opponent === MONARCH) {
                await sock.sendMessage(from, { text: "😏 Is this bravery or stupidity? None dares challenge the MONARCH 🤦‍♂️" }, { quoted: msg });
                return;
            }

            if (challenger === MONARCH) {
                await sock.sendMessage(from, { text: `👑 The MONARCH has summoned ${mentionUser(opponent)} to a Duel of Wisdom! May the mortal tremble...` }, { quoted: msg, mentions: [opponent] });
                return;
            }

            const duelMsg = `⚔️ *DUEL OF LEGENDS!* ⚔️\n\n${mentionUser(challenger)} has challenged ${mentionUser(opponent)} to a debate!\n\nLet the arguments begin — only the MONARCH may decide who prevails 👑`;
            await sock.sendMessage(from, { text: duelMsg, mentions: [opponent] }, { quoted: msg });
        }

        // === .steal (Emperor only) ===
        if (command === ".steal") {
            const tagged = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid;
            if (!tagged || tagged.length === 0) {
                await sock.sendMessage(from, { text: "💀 You must mention someone to steal from!" }, { quoted: msg });
                return;
            }

            const thief = sender;
            const target = tagged[0];

            if (!xpData[thief] || xpData[thief].rank !== "Emperor") {
                await sock.sendMessage(from, { text: "⛔ Only Emperors may use the power of theft!" }, { quoted: msg });
                return;
            }

            if (target === MONARCH) {
                await sock.sendMessage(from, { text: "😤 Even Emperors know better than to steal from the MONARCH!" }, { quoted: msg });
                return;
            }

            const stealAmount = getRandomXP(20, 50);

            if (!xpData[target]) xpData[target] = { xp: 0, rank: "Peasant" };
            if (xpData[target].xp < stealAmount) xpData[target].xp = 0;
            else xpData[target].xp -= stealAmount;

            xpData[thief].xp += stealAmount;
            xpData[thief].rank = getRank(xpData[thief].xp);
            saveXP();

            await sock.sendMessage(
                from,
                {
                    text: `🦹 ${mentionUser(thief)} has stolen ${stealAmount} XP from ${mentionUser(target)}!\n\nBeware, the shadows move in silence...`,
                    mentions: [thief, target],
                },
                { quoted: msg }
            );
        }
    });
}

startBot();
