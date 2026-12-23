// Bot do grupo de corrida do Jonatan (@JonatanPaiva_Bot) na Cloudflare.
// Sem dependências. Segredos só por variáveis do Worker:
// TELEGRAM_BOT_TOKEN, GEMINI_API_KEY, WEBHOOK_SECRET,
// SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY. Nenhum segredo neste código.

const SYSTEM_PROMPT =
  "Você é a IA do grupo de corrida do Jonatan Paiva no Telegram. " +
  "Responda TUDO em português brasileiro, curto (no máximo 4 frases), " +
  "amigável e motivador, como um amigo corredor cristão. Bênção curta " +
  "quando couber. Nunca finja ser humano: você é um bot/IA. " +
  "Temas: corrida, treino, pace, hidratação, tênis, provas, alimentação, " +
  "motivação, fé e versículo, estudos, trabalho e segurança, tecnologia " +
  "básica e dúvidas do dia a dia. Em compras, sugira links de busca do " +
  "Mercado Livre e da Shopee e avise que preço e cupom mudam; nunca " +
  "invente preço, cupom ou fato. Se não souber, diga com honestidade e " +
  "ofereça ajudar a pesquisar ou perguntar ao Jonatan. " +
  "Não incentive apostas. Não peça dados pessoais, senhas ou tokens.";

const GEMINI_MODELS = ["gemini-3.8-flash", "gemini-flash-latest", "gemini-3.6-flash", "gemini-2.5-flash"];

const VERSICULOS = [
  "Hebreus 12:1 — Corramos, com paciência, a carreira que nos está proposta.",
  "Isaías 40:31 — Os que esperam no Senhor renovarão as suas forças; correrão e não se cansarão.",
  "Filipenses 4:13 — Tudo posso naquele que me fortalece.",
  "2 Timóteo 4:7 — Combati o bom combate, acabei a carreira, guardei a fé.",
  "Salmos 121:1-2 — Elevo os meus olhos para os montes; o meu socorro vem do Senhor.",
  "Josué 1:9 — Sê forte e corajoso; o Senhor, teu Deus, é contigo por onde quer que andares.",
  "Lamentações 3:22-23 — As misericórdias do Senhor se renovam a cada manhã; grande é a tua fidelidade.",
];

const MOTIVACAO = [
  "Um passo de cada vez, sem desistir. Deus abençoe seu treino! 🙏🏃",
  "Constância vence talento. Hoje é dia de avançar um pouco mais! 💪",
  "Não compare seu capítulo 1 com o capítulo 20 de ninguém. Sua corrida, seu ritmo. 🙏",
  "Corpo cansa, fé renova. Bora! 🏃🔥",
];

const OFENSAS = new Set(["idiota", "imbecil", "burro", "otario", "lixo", "desgraca", "merda", "porra", "caralho", "fdp", "arrombado"]);
const SPAM_HINTS = ["aposta", "cassino", "bet ", "ganhe dinheiro", "renda extra", "clique aqui", "promocao imperdivel", "pix gratis"];

export function norm(text) {
  return (text || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
}

export function paceReply(args) {
  const nums = ((args || "").match(/\d+(?:[.,]\d+)?/g) || []).map((n) => parseFloat(n.replace(",", ".")));
  if (nums.length >= 2 && nums[0] > 0) {
    const pace = nums[1] / nums[0];
    let mm = Math.floor(pace);
    let ss = Math.round((pace - mm) * 60);
    if (ss === 60) { mm += 1; ss = 0; }
    return `Seu pace: ${mm}:${String(ss).padStart(2, "0")} min/km (${nums[0]} km em ${nums[1]} min). Mandou bem! 🏃`;
  }
  return "Me passa assim: /pace 5 25 (5 km em 25 minutos) que eu calculo seu pace. 🏃";
}

function shoppingReply(text) {
  let query = text.replace(/\b(onde|comprar|compra|preco|preço|quero|procuro|mercado livre|shopee|link)\b/gi, " ").replace(/\s+/g, " ").trim(" ?!.") || "tenis de corrida";
  const q = encodeURIComponent(query).replace(/%20/g, "+");
  return "Pesquisa aqui, comparando com calma:\n" +
    `Mercado Livre: https://lista.mercadolivre.com.br/${q.replace(/\+/g, "-")}\n` +
    `Shopee: https://shopee.com.br/search?keyword=${q}\n` +
    "Preço e cupom mudam toda hora, confere na página antes de fechar. 👍";
}

export function ruleReply(text, firstName = "") {
  const t = norm(text);
  const nome = (firstName || "").split(" ")[0] || "campeão";
  const has = (...ws) => ws.some((w) => t.includes(w));
  if (/\b(oi|ola|bom dia|boa tarde|boa noite|e ai|fala)\b/.test(t) && t.length < 40)
    return `Olá, ${nome}! Que Deus abençoe seu dia. Como posso ajudar? 🙏🏃`;
  if (has("versiculo", "biblia", "palavra de deus", "oracao", "orar"))
    return VERSICULOS[Math.floor(Math.random() * VERSICULOS.length)] + " 🙏";
  if (has("comprar", "preco", "mercado livre", "shopee", "promocao", "cupom")) return shoppingReply(text);
  if (has("pace", "ritmo")) return paceReply(text);
  if (has("tenis", "calcado"))
    return "Tênis bom é o que cabe no seu pé e no bolso: prova no fim do dia, deixa um dedo de folga na frente e troca a cada 500-800 km. Quer que eu monte links de busca? 👟";
  if (has("hidrat", "agua", "beber", "sede"))
    return "Hidratação: bebe água ao longo do dia, um copo antes do treino e reponha depois. Em treino longo ou calor forte, isotônico ajuda. 💧";
  if (has("treino", "treinar", "correr", "corrida", "5k", "10k", "maratona"))
    return "Treino de hoje, simples e eficiente: 10 min leve + 4x (3 min forte / 2 min leve) + 5 min soltando. Respeita seu corpo e bora! 🏃🔥";
  if (has("comer", "aliment", "dieta", "proteina", "cafe da manha"))
    return "Alimentação simples que funciona: carboidrato antes do treino, proteína depois, comida de verdade no prato e água sempre. 🍌💪";
  if (has("dor", "lesao", "machuc", "joelho", "canela"))
    return "Dor que não passa merece atenção: reduz o ritmo, gelo se inflamar e, se persistir, procura um profissional de saúde. Cuida do corpo, ele é templo. 🙏";
  if (has("prova", "inscricao", "corrida de rua", "evento"))
    return "Para prova: chega cedo, aquece leve, começa controlado e guarda força para o final. O resto é festa! 🏅";
  if (has("estud", "faculdade", "concurso", "materia"))
    return "Estudo rende com constância: blocos curtos de foco, revisão no mesmo dia e sono em dia. Um pouco todo dia vence maratona de véspera. 📚";
  if (has("trabalho", "seguranca", "vigilante", "plantao", "escala"))
    return "No trabalho, atenção e procedimento sempre: confere, registra e comunica. Segurança em outro nível, com Deus na frente. 🛡️🙏";
  if (has("celular", "whatsapp", "telegram", "internet", "wifi", "aplicativo", "app"))
    return "Tecnologia: me conta o que está acontecendo, passo a passo, que eu te guio no simples. E nunca passa senha ou código para ninguém. 📱";
  if (has("cansado", "desanim", "triste", "desistir", "motivacao", "forca"))
    return MOTIVACAO[Math.floor(Math.random() * MOTIVACAO.length)];
  if (has("obrigado", "valeu", "brigado")) return "Tamo junto! Deus abençoe. 🙏🏃";
  if (has("quem e voce", "voce e humano", "voce e robo"))
    return "Sou o bot/IA do grupo do Jonatan, não sou humano. Estou aqui para ajudar com corrida e o dia a dia. 🤖🙏";
  return `Boa pergunta, ${nome}! Ainda estou aprendendo esse tema aqui no grupo. Posso ajudar a pesquisar ou você pode perguntar ao Jonatan. Enquanto isso: /treino, /versiculo e /pace eu já domino. 🏃🙏`;
}

export function isSpamOrOffense(text) {
  const t = norm(text);
  const words = new Set(t.match(/[a-z]+/g) || []);
  for (const w of words) if (OFENSAS.has(w)) return true;
  if (SPAM_HINTS.some((h) => t.includes(h))) return true;
  return ((t.match(/https?:\/\/|t\.me\/|wa\.me\//g) || []).length) >= 2;
}

// ---------- Supabase (REST, service role só no servidor) ----------

async function supabase(env, path, options = {}) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return null;
  const res = await fetch(`${env.SUPABASE_URL.replace(/\/$/, "")}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`supabase ${res.status}`);
  const body = await res.text();
  return body ? JSON.parse(body) : null;
}

export async function registerWarning(env, chatId, userId) {
  try {
    const rows = await supabase(env, `bot_warnings?chat_id=eq.${chatId}&user_id=eq.${userId}&select=count`);
    const count = (rows && rows[0] ? rows[0].count : 0) + 1;
    await supabase(env, "bot_warnings", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ chat_id: chatId, user_id: userId, count, updated_at: new Date().toISOString() }),
    });
    return count;
  } catch {
    return 1; // sem Supabase, avisa 1/3 e continua respondendo
  }
}

async function registerMember(env, chatId, user) {
  try {
    await supabase(env, "bot_members", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ chat_id: chatId, user_id: user.id, first_name: user.first_name || "", joined_at: new Date().toISOString() }),
    });
  } catch { /* boas-vindas não depende do banco */ }
}

// ---------- Telegram / Gemini ----------

async function sendMessage(env, chatId, text, replyTo) {
  const body = { chat_id: chatId, text: text.slice(0, 4000) };
  if (replyTo) body.reply_to_message_id = replyTo;
  await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function aiReply(env, text, firstName) {
  if (env.GEMINI_API_KEY) {
    for (const model of GEMINI_MODELS) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
              contents: [{ role: "user", parts: [{ text: `Mensagem de ${firstName || "um membro"} no grupo: ${text}` }] }],
            }),
          }
        );
        if (res.status === 404 || res.status === 410) continue; // modelo aposentado: próximo
        if (!res.ok) break; // chave/limite/instabilidade: cai para regras
        const data = await res.json();
        const answer = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim();
        if (answer) return answer.slice(0, 3500);
      } catch { break; }
    }
  }
  return ruleReply(text, firstName);
}

export async function handleMessage(env, msg) {
  const chat = msg.chat || {};
  const sender = msg.from || {};
  if (!chat.id || sender.is_bot) return;
  const firstName = sender.first_name || "";

  for (const member of msg.new_chat_members || []) {
    if (member.is_bot) continue;
    await registerMember(env, chat.id, member);
    await sendMessage(env, chat.id,
      `Bem-vindo(a), ${member.first_name || "campeão"}! Que Deus abençoe sua vida e sua família sempre. 🙏\n` +
      "Hebreus 12:1 — Corramos, com paciência, a carreira que nos está proposta. 🏃");
    return;
  }

  const text = (msg.text || "").trim();
  if (!text) return;
  const isGroup = chat.type === "group" || chat.type === "supergroup";

  if (isGroup && isSpamOrOffense(text)) {
    const count = await registerWarning(env, chat.id, sender.id);
    const reply = count >= 3
      ? `${firstName}, esse é o aviso 3/3. Parei por aqui e avisei o Jonatan para decidir. Respeito no grupo sempre. 🙏`
      : `${firstName}, aviso ${count}/3: sem spam nem ofensa no grupo, combinado? Aqui é respeito e motivação. 🙏`;
    await sendMessage(env, chat.id, reply, msg.message_id);
    return;
  }

  const command = text.startsWith("/") ? text.split(/\s+/)[0].toLowerCase().split("@")[0] : "";
  const args = command ? text.slice(text.split(/\s+/)[0].length).trim() : "";
  let reply;
  if (["/start", "/ajuda", "/help"].includes(command))
    reply = "Olá! Sou a IA do grupo de corrida do Jonatan. 🤖🏃\nComandos: /treino, /versiculo, /pace 5 25\nNo grupo, pode perguntar de corrida e do dia a dia que eu respondo.";
  else if (command === "/treino") reply = ruleReply("treino de corrida", firstName);
  else if (command === "/versiculo") reply = VERSICULOS[Math.floor(Math.random() * VERSICULOS.length)] + " 🙏";
  else if (command === "/pace") reply = paceReply(args);
  else if (isGroup || chat.type === "private") reply = await aiReply(env, text, firstName);
  else return;
  await sendMessage(env, chat.id, reply, msg.message_id);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/" && request.method === "GET")
      return new Response("Bot do grupo de corrida ativo. 🏃", { status: 200 });

    // Ativação do webhook: abrir /ativar?chave=SEU_WEBHOOK_SECRET no navegador.
    // O token nunca aparece: ele fica só na variável do Worker.
    if (url.pathname === "/ativar" && request.method === "GET") {
      if (!env.WEBHOOK_SECRET || url.searchParams.get("chave") !== env.WEBHOOK_SECRET)
        return new Response("Chave errada.", { status: 403 });
      const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/setWebhook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: `${url.origin}/webhook`,
          secret_token: env.WEBHOOK_SECRET,
          allowed_updates: ["message"],
          drop_pending_updates: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      return new Response(data.ok ? "Webhook ativado! Testa no grupo: /versiculo 🏃" : "Não ativou. Confere o token nas variáveis do Worker.",
        { status: data.ok ? 200 : 502 });
    }

    if (url.pathname === "/webhook" && request.method === "POST") {
      if (!env.WEBHOOK_SECRET ||
          request.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env.WEBHOOK_SECRET)
        return new Response("forbidden", { status: 403 });
      const update = await request.json().catch(() => null);
      if (update?.message) {
        try { await handleMessage(env, update.message); } catch { /* nunca travar o webhook */ }
      }
      return new Response("ok", { status: 200 });
    }

    return new Response("não encontrado", { status: 404 });
  },
};
