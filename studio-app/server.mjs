import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const PORT = Number(process.env.PORT || 3456);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Portable paths (work both in Hugo's workspace and on any fresh clone!)
const REMOTION_DIR = path.resolve(__dirname, "..");
const SCRATCH_SIBLING_PY = path.resolve(REMOTION_DIR, "..", "studio-video-ia");
const LOCAL_VENV_PY = path.join(REMOTION_DIR, ".venv", "Scripts", "python.exe");
const SIBLING_VENV_PY = path.join(SCRATCH_SIBLING_PY, ".venv", "Scripts", "python.exe");
const PYTHON_EXE = fs.existsSync(LOCAL_VENV_PY)
  ? LOCAL_VENV_PY
  : fs.existsSync(SIBLING_VENV_PY)
  ? SIBLING_VENV_PY
  : "python";

const ASSETS_DIR = fs.existsSync(path.join(SCRATCH_SIBLING_PY, "assets"))
  ? path.join(SCRATCH_SIBLING_PY, "assets")
  : path.join(REMOTION_DIR, "assets");
fs.mkdirSync(ASSETS_DIR, { recursive: true });

const VOICE_REF = path.join(ASSETS_DIR, "voice_ref.wav");
const VOICE_TEST = path.join(ASSETS_DIR, "voice_test_chatterbox.wav");
const VOICE_STUDIO_PY = fs.existsSync(path.join(REMOTION_DIR, "voice_studio.py"))
  ? path.join(REMOTION_DIR, "voice_studio.py")
  : path.join(SCRATCH_SIBLING_PY, "voice_studio.py");

const DOCS_DIR = path.join(os.homedir(), "Documents", "Creations-Antigravity");
const DOCS_VIDEOS = path.join(DOCS_DIR, "Videos");
const DOCS_TOOLS = path.join(DOCS_DIR, "Outils-Studio-IA");
const PUBLIC_UI = path.join(__dirname, "public");
const UPLOADS_DIR = path.join(REMOTION_DIR, "public", "uploads");

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(DOCS_VIDEOS, { recursive: true });

// Live render job state
let currentJob = {
  running: false,
  stage: "idle",
  progress: 0,
  logs: [],
  outputVideo: null,
  error: null,
};
const sseClients = new Set();

function broadcastJob() {
  const payload = `data: ${JSON.stringify(currentJob)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

function appendLog(line) {
  const clean = line.replace(/\r/g, "").trim();
  if (!clean) return;
  currentJob.logs.push(clean);
  if (currentJob.logs.length > 140) currentJob.logs.shift();

  const mRend = clean.match(/Rendered\s+(\d+)\/(\d+)/);
  if (mRend) {
    const pct = Math.round((Number(mRend[1]) / Math.max(1, Number(mRend[2]))) * 55);
    currentJob.progress = Math.min(95, 40 + pct);
  } else if (clean.includes("[2/4]")) {
    currentJob.progress = 15;
  } else if (clean.includes("[3/4]")) {
    currentJob.progress = 32;
  } else if (clean.includes("[4/4]")) {
    currentJob.progress = 40;
  }
  broadcastJob();
}

const PRESETS = [
  {
    styleId: "claude-avatar",
    name: "Avatar de Claude",
    badge: "60 FPS • Minimaliste",
    desc: "Fond crème ou dark épuré, mascotte pixel animée (clignements + lip-sync), cartes 3D, compteurs et sous-titres avec poignées.",
    themeId: "claudeCream",
    showMascot: true,
    episode: {
      episodeId: "claude-style-demo",
      brand: "HISTOIRES VRAIES",
      themeId: "claudeCream",
      captionPosition: "top",
      showMascot: true,
      scenes: [
        {
          id: "scene_01",
          mood: "shocked",
          headline: "L'erreur la plus chère de l'aviation",
          visual: {
            type: "boarding_pass",
            props: {
              airline: "AMERICAN AIRLINES",
              year: "1987",
              title: "AAirpass À VIE",
              subtitle: "Vols illimités en 1re Classe • Monde entier",
              price: "250 000 $",
              holder: "S. ROTHSTEIN",
            },
          },
          text: "En mille neuf cent quatre-vingt-sept, American Airlines a vendu un pass avion illimité à vie en première classe pour deux cent cinquante mille dollars !",
        },
        {
          id: "scene_02",
          mood: "celebrate",
          headline: "Un rythme complètement fou",
          visual: {
            type: "counter",
            props: { badge: "EN 21 ANS", target: 10000, prefix: "+", suffix: " VOLS", label: "en première classe dans le monde entier" },
          },
          text: "En vingt et un ans, un seul banquier de Chicago a pris plus de dix mille vols et accumulé trente millions de miles gratuits !",
        },
        {
          id: "scene_03",
          mood: "shocked",
          headline: "La facture finale",
          visual: {
            type: "bar_compare",
            props: { title: "PAYÉ VS COÛT RÉEL", leftVal: "250 000 $", leftLabel: "Prix du pass", rightVal: "21 000 000 $", rightLabel: "Coût réel", multiplier: "×84 PLUS CHER" },
          },
          text: "Quand la compagnie fait les comptes, il leur a coûté vingt et un millions de dollars ! Ils ont annulé son pass directement à l'aéroport.",
        },
        {
          id: "scene_04",
          mood: "happy",
          headline: "À toi de trancher !",
          visual: {
            type: "verdict",
            props: { opt1: "GÉNIE", desc1: "Il a juste suivi le contrat", opt2: "ABUS TOTAL", desc2: "Annulation méritée" },
          },
          text: "Note un en commentaire si c'est un génie, ou deux si la compagnie avait raison d'annuler !",
        },
      ],
    },
  },
  {
    styleId: "nate-assets",
    name: "NateAssets 3D Glass",
    badge: "60 FPS • Dark 3D Glow",
    desc: "Esthétique sombre luxueuse (émeraude / bleu nuit), caméra profondeur Z, cartes verre dépoli (glassmorphism) et courbes néon.",
    themeId: "nateEmerald",
    showMascot: false,
    episode: {
      episodeId: "nate-glass-440m",
      brand: "FINANCE LAB",
      themeId: "nateEmerald",
      captionPosition: "top",
      showMascot: false,
      scenes: [
        {
          id: "scene_01",
          mood: "shocked",
          headline: "45 minutes pour tout perdre",
          visual: {
            type: "nate_glass_3d",
            props: { badge: "BUG DE TRADING • 2012", metric: "-440 000 000 $", subtitle: "Perdus en 45 minutes par Knight Capital" },
          },
          text: "Comment une seule ligne de code oubliée a-t-elle fait perdre quatre cent quarante millions de dollars en seulement quarante-cinq minutes ?",
        },
        {
          id: "scene_02",
          mood: "thinking",
          headline: "L'erreur fatale",
          visual: {
            type: "notifications",
            props: {
              items: [
                { icon: "🖥️", title: "8 serveurs à mettre à jour", body: "1 seul serveur oublié par un technicien", tag: "09:30" },
                { icon: "⚡", title: "4 millions d'ordres envoyés", body: "Achats chers, reventes à perte en boucle", tag: "ALERTE" },
                { icon: "📉", title: "10 millions perdus / minute", body: "L'entreprise fait quasi faillite en 1 heure", tag: "CRASH" },
              ],
            },
          },
          text: "En deux mille douze, un technicien oublie de mettre à jour un seul serveur sur huit. À l'ouverture de Wall Street, un vieux bug se réveille et brûle dix millions par minute !",
        },
        {
          id: "scene_03",
          mood: "shocked",
          headline: "La leçon",
          visual: {
            type: "verdict",
            props: { opt1: "HUMAIN", desc1: "Un simple oubli fatal", opt2: "SYSTÈME", desc2: "Aucune sécurité automatique" },
          },
          text: "Pour toi, c'est la faute du développeur ou du système ? Note un ou deux en commentaire !",
        },
      ],
    },
  },
  {
    styleId: "in-my-city",
    name: "In My City / Dans ma ville",
    badge: "60 FPS • Ville 3D Blocs",
    desc: "Format viral « Dans ma ville… » : règle absurde dès la seconde 0, ville miniature 3D isométrique en blocs colorés et chute rapide.",
    themeId: "cityDay",
    showMascot: true,
    episode: {
      episodeId: "dans-ma-ville-mensonge",
      brand: "DANS MA VILLE",
      themeId: "cityDay",
      captionPosition: "top",
      showMascot: true,
      scenes: [
        {
          id: "scene_01",
          mood: "shocked",
          headline: "Règle n°1",
          visual: {
            type: "mini_city",
            props: { rule: "DANS MA VILLE, CHAQUE MENSONGE TE FAIT RÉTRÉCIR DE 5 CM" },
          },
          text: "Dans ma ville, chaque fois que tu dis un mensonge, tu rétrécis instantanément de cinq centimètres !",
        },
        {
          id: "scene_02",
          mood: "thinking",
          headline: "Le chaos au quotidien",
          visual: {
            type: "notifications",
            props: {
              items: [
                { icon: "📏", title: "« J'arrive dans 5 minutes ! »", body: "Paf : moins cinq centimètres directs.", tag: "-5 CM" },
                { icon: "💼", title: "Entretien d'embauche", body: "Le candidat disparaît sous la table.", tag: "-40 CM" },
                { icon: "🏛️", title: "Les politiciens", body: "On les cherche à la loupe.", tag: "INVISIBLES" },
              ],
            },
          },
          text: "Un simple « j'arrive dans cinq minutes » et tu perds cinq centimètres. En entretien d'embauche, les gens disparaissent carrément sous la table !",
        },
        {
          id: "scene_03",
          mood: "celebrate",
          headline: "Et toi ?",
          visual: {
            type: "verdict",
            props: { opt1: "1m80+", desc1: "Honnête à 100 %", opt2: "12 CM", desc2: "Je dors dans une boîte à chaussures" },
          },
          text: "Sois honnête : combien de centimètres tu mesurerais aujourd'hui dans cette ville ? Dis-le en commentaire !",
        },
      ],
    },
  },
  {
    styleId: "ps2-3ddamien",
    name: "3DDamien — PS2 Rétro",
    badge: "CRT • Low-Poly 2000s",
    desc: "Cinématique rétro PlayStation 2 avec scanlines CRT, ambiance nocturne néon et support direct de tes clips générés dans WanGP.",
    themeId: "ps2Retro",
    showMascot: false,
    episode: {
      episodeId: "ps2-retro-demo",
      brand: "PS2 ARCHIVES",
      themeId: "ps2Retro",
      captionPosition: "top",
      showMascot: false,
      scenes: [
        {
          id: "scene_01",
          mood: "neutral",
          headline: "Minuit • Station-service",
          visual: {
            type: "ps2_cutscene",
            props: { hud: "PS2 // CAM-01 // 03:14 AM", caption: "« T'as payé le plein ? »" },
          },
          text: "Il est trois heures du matin dans une station-service déserte. Le caissier me regarde sans cligner des yeux et me demande si j'ai une carte de fidélité.",
        },
        {
          id: "scene_02",
          mood: "shocked",
          headline: "La réponse absurde",
          visual: {
            type: "ps2_cutscene",
            props: { hud: "PS2 // CAM-02 // DIALOGUE", caption: "« Frère je suis venu acheter un chewing-gum. »" },
          },
          text: "Je lui réponds que je suis juste venu acheter un paquet de chewing-gum à un euro. Il me répond : c'est exactement ce qu'un suspect dirait !",
        },
      ],
    },
  },
  {
    styleId: "togi-3d",
    name: "Togi — 3D Cinéma",
    badge: "WanGP Clips + 60 FPS",
    desc: "Montage ultra-nerveux 60 fps pour assembler tes clips 3D Pixar/cinéma générés gratuitement dans WanGP ou Open Higgsfield.",
    themeId: "claudeDark",
    showMascot: false,
    episode: {
      episodeId: "togi-3d-demo",
      brand: "3D STORIES",
      themeId: "claudeDark",
      captionPosition: "bottom",
      showMascot: false,
      scenes: [
        {
          id: "scene_01",
          mood: "shocked",
          headline: "Scène 1 — Clip 3D WanGP",
          visual: { type: "video_clip", props: { caption: "Glisse ton clip 3D WanGP (.mp4) ici" } },
          text: "Tu peux importer tes clips trois D générés gratuitement dans WanGP juste ici, et Remotion ajoute la voix, le rythme et les sous-titres à soixante images par seconde !",
        },
      ],
    },
  },
];

const WANGP_PROMPTS = [
  {
    style: "3DDamien (PS2 Rétro)",
    prompt: "Early 2000s PlayStation 2 video game cutscene, chunky low-poly 3D character standing in a moody neon convenience store at night, stiff retro character animation, CRT scanline atmosphere, 9:16 vertical",
  },
  {
    style: "Togi (3D Pixar Cinéma)",
    prompt: "Stylized 3D animated short film, Pixar movie lighting, expressive young 3D character reacting in disbelief inside a vibrant modern bedroom, smooth cinematic camera push-in, 9:16 vertical",
  },
  {
    style: "In My City (Toy 3D / Claymation)",
    prompt: "Miniature tilt-shift 3D toy-brick town square, colorful plastic blocks and tiny quirky characters walking down the street, handcrafted stop-motion claymation vibe, warm morning sunlight, 9:16 vertical",
  },
];

function sendJson(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(obj));
}

function readBodyBuffer(req, maxBytes = 150 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error("File too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function listVideos() {
  const seen = new Map();
  for (const dir of [DOCS_VIDEOS, path.join(REMOTION_DIR, "out")]) {
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      if (!f.toLowerCase().endsWith(".mp4")) continue;
      const full = path.join(dir, f);
      const st = fs.statSync(full);
      if (!seen.has(f) || st.mtimeMs > seen.get(f).mtimeMs) {
        seen.set(f, {
          name: f,
          path: full,
          sizeMB: Number((st.size / (1024 * 1024)).toFixed(2)),
          mtimeMs: st.mtimeMs,
          url: `/media/video/${encodeURIComponent(f)}`,
        });
      }
    }
  }
  return Array.from(seen.values()).sort((a, b) => b.mtimeMs - a.mtimeMs);
}

function streamFileRange(req, res, filePath, contentType) {
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const stat = fs.statSync(filePath);
  const range = req.headers.range;
  if (range) {
    const [sStr, eStr] = range.replace(/bytes=/, "").split("-");
    const start = parseInt(sStr, 10);
    const end = eStr ? parseInt(eStr, 10) : stat.size - 1;
    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${stat.size}`,
      "Accept-Ranges": "bytes",
      "Content-Length": end - start + 1,
      "Content-Type": contentType,
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { "Content-Length": stat.size, "Content-Type": contentType });
    fs.createReadStream(filePath).pipe(res);
  }
}

function runProcess(cmd, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, windowsHide: true });
    child.stdout.on("data", (d) => d.toString("utf8").split("\n").forEach(appendLog));
    child.stderr.on("data", (d) => d.toString("utf8").split("\n").forEach(appendLog));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} exited with code ${code}`));
    });
  });
}

async function startRenderPipeline(episode) {
  currentJob = { running: true, stage: "audio", progress: 5, logs: ["Démarrage génération audio Chatterbox..."], outputVideo: null, error: null };
  broadcastJob();

  try {
    const safeId = (episode.episodeId || "video-custom").replace(/[^a-zA-Z0-9_-]/g, "_");
    const epPath = path.join(REMOTION_DIR, "episodes", `${safeId}.json`);
    fs.mkdirSync(path.dirname(epPath), { recursive: true });
    fs.writeFileSync(epPath, JSON.stringify(episode, null, 2), "utf8");

    await runProcess(PYTHON_EXE, [path.join(REMOTION_DIR, "prepare_remotion_audio.py"), epPath], REMOTION_DIR);

    currentJob.stage = "remotion";
    currentJob.progress = 42;
    appendLog("Audio prêt ! Lancement du rendu Remotion 1080x1920 @ 60 fps...");

    const outName = `${safeId}_60fps.mp4`;
    const outPath = path.join(REMOTION_DIR, "out", outName);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });

    await runProcess("cmd.exe", ["/c", "npx.cmd", "remotion", "render", "src/index.ts", "ViralShort", `out/${outName}`, "--codec=h264"], REMOTION_DIR);

    const docDst = path.join(DOCS_VIDEOS, outName);
    fs.copyFileSync(outPath, docDst);
    appendLog(`TERMINÉ ! Vidéo copiée dans Documents : ${docDst}`);

    currentJob.running = false;
    currentJob.stage = "done";
    currentJob.progress = 100;
    currentJob.outputVideo = `/media/video/${encodeURIComponent(outName)}`;
    broadcastJob();
  } catch (err) {
    currentJob.running = false;
    currentJob.stage = "error";
    currentJob.error = String(err.message || err);
    appendLog(`ERREUR : ${currentJob.error}`);
    broadcastJob();
  }
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const p = urlObj.pathname;

  try {
    if (p === "/api/status" && req.method === "GET") {
      return sendJson(res, 200, {
        hasVoiceRef: fs.existsSync(VOICE_REF),
        hasVoiceTest: fs.existsSync(VOICE_TEST),
        hasOpenHiggsfield: fs.existsSync(path.join(DOCS_TOOLS, "1_Installer_Open_Higgsfield_v2.1.0.exe")),
        hasWanGP: fs.existsSync(path.join(DOCS_TOOLS, "2_Lancer_WanGP_Manager_RTX5060.exe")),
        videos: listVideos(),
        uploads: fs.existsSync(UPLOADS_DIR) ? fs.readdirSync(UPLOADS_DIR) : [],
        job: currentJob,
        wangpPrompts: WANGP_PROMPTS,
      });
    }

    if (p === "/api/presets" && req.method === "GET") {
      return sendJson(res, 200, { presets: PRESETS });
    }

    if (p === "/api/render/stream" && req.method === "GET") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });
      sseClients.add(res);
      res.write(`data: ${JSON.stringify(currentJob)}\n\n`);
      req.on("close", () => sseClients.delete(res));
      return;
    }

    if (p === "/api/render" && req.method === "POST") {
      if (currentJob.running) return sendJson(res, 409, { error: "Un rendu est déjà en cours." });
      const raw = await readBodyBuffer(req);
      const episode = JSON.parse(raw.toString("utf8"));
      startRenderPipeline(episode);
      return sendJson(res, 202, { ok: true });
    }

    if (p === "/api/upload-media" && req.method === "POST") {
      const filename = path.basename(urlObj.searchParams.get("name") || "media.bin").replace(/[^a-zA-Z0-9._-]/g, "_");
      const buf = await readBodyBuffer(req);
      fs.writeFileSync(path.join(UPLOADS_DIR, filename), buf);
      return sendJson(res, 200, { ok: true, staticPath: `uploads/${filename}`, filename });
    }

    if (p === "/api/upload-voice" && req.method === "POST") {
      const filename = path.basename(urlObj.searchParams.get("name") || "voice.wav").replace(/[^a-zA-Z0-9._-]/g, "_");
      const buf = await readBodyBuffer(req);
      const tmpIn = path.join(ASSETS_DIR, `_upload_${filename}`);
      fs.writeFileSync(tmpIn, buf);
      await runProcess(PYTHON_EXE, [VOICE_STUDIO_PY, "--import-file", tmpIn, "--start", "0", "--duration", "11"], REMOTION_DIR);
      try { fs.unlinkSync(tmpIn); } catch {}
      return sendJson(res, 200, { ok: true, testUrl: `/media/voice-test?t=${Date.now()}` });
    }

    if (p === "/api/launch" && req.method === "POST") {
      const raw = await readBodyBuffer(req);
      const { tool } = JSON.parse(raw.toString("utf8"));
      if (tool === "documents") {
        spawn("explorer.exe", [DOCS_DIR], { detached: true, stdio: "ignore" }).unref();
      } else if (tool === "open_higgsfield") {
        spawn("cmd.exe", ["/c", "start", "", path.join(DOCS_TOOLS, "1_Installer_Open_Higgsfield_v2.1.0.exe")], { detached: true, stdio: "ignore" }).unref();
      } else if (tool === "wangp") {
        spawn("cmd.exe", ["/c", "start", "", path.join(DOCS_TOOLS, "2_Lancer_WanGP_Manager_RTX5060.exe")], { detached: true, stdio: "ignore" }).unref();
      } else if (tool === "voice_mic") {
        spawn("cmd.exe", ["/c", "start", "", path.join(DOCS_TOOLS, "3_Cloner_Ma_Voix_Chatterbox.bat")], { detached: true, stdio: "ignore" }).unref();
      } else if (tool === "remotion_studio") {
        spawn("cmd.exe", ["/c", "start", "Remotion Studio", "cmd.exe", "/k", `cd /d "${REMOTION_DIR}" && npm.cmd run studio`], { detached: true, stdio: "ignore" }).unref();
      }
      return sendJson(res, 200, { ok: true });
    }

    if (p.startsWith("/media/video/")) {
      const name = path.basename(decodeURIComponent(p.slice("/media/video/".length)));
      const p1 = path.join(DOCS_VIDEOS, name);
      const p2 = path.join(REMOTION_DIR, "out", name);
      return streamFileRange(req, res, fs.existsSync(p1) ? p1 : p2, "video/mp4");
    }

    if (p === "/media/voice-test") {
      return streamFileRange(req, res, VOICE_TEST, "audio/wav");
    }

    const filePath = path.join(PUBLIC_UI, p === "/" ? "index.html" : p);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath);
      const mime = ext === ".html" ? "text/html; charset=utf-8" : ext === ".css" ? "text/css" : ext === ".js" ? "application/javascript" : "application/octet-stream";
      res.writeHead(200, { "Content-Type": mime });
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    res.writeHead(404);
    res.end("Not found");
  } catch (err) {
    sendJson(res, 500, { error: String(err.message || err) });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Viral Studio Hub pret sur http://localhost:${PORT}`);
});
