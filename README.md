# 🎬 Viral Studio Hub — Studio Vidéo IA 60 FPS (100 % Gratuit & Local)

> Crée des vidéos verticales **1080×1920 à 60 fps** pour **TikTok, Instagram Reels & YouTube Shorts** entièrement en local, **sans abonnement ni clé API payante** : **Remotion 4** + **Chatterbox Multilingual (GPU)** + **Faster-Whisper** + intégration **Open Higgsfield / WanGP**.

---

## ✨ Les 5 styles viraux inclus (avec 7 palettes adaptatives)

| Style | Esthétique & Composants 60 FPS | Palettes recommandées |
| :--- | :--- | :--- |
| **Avatar de Claude** | Minimaliste crème/dark, **mascotte pixel animée en SVG 60 fps** (clignements, expressions `o_o`, `^ ^`, `O O + !?`, lip-sync), cartes 3D métalliques, compteurs animés, cartes de vols vectorielles, graphiques comparatifs et sous-titres avec poignées de sélection | `claudeCream`, `claudeDark` |
| **NateAssets 3D Glass** | Fond sombre luxueux (émeraude / bleu nuit), **caméra 3D profondeur Z**, cartes *glassmorphism* (verre dépoli), halos lumineux (*glow*) et courbes animées | `nateEmerald`, `nateMidnight` |
| **In My City / Dans ma ville** | Format viral *« Dans ma ville… »* : bandeau règle absurde, **ville miniature 3D isométrique en blocs colorés** qui poussent en *spring* + personnage animé | `cityDay`, `cityNight` |
| **3DDamien — PS2 Rétro** | Cinématique rétro PlayStation 2 (années 2000), scanlines CRT, HUD rétro et import direct de clips `.mp4` générés localement dans **WanGP** | `ps2Retro` |
| **Togi — 3D Cinéma** | Montage nerveux 60 fps pour assembler tes clips 3D Pixar/cinéma générés localement dans **WanGP** / **Open Higgsfield** avec sous-titres cinétiques et habillage sonore | `claudeDark` |

---

## 🧩 Fonctionnalités de l’application locale (`http://localhost:3456`)

* **Sélecteur visuel de style** : charge en 1 clic un modèle complet prêt à personnaliser.
* **Éditeur de scènes** : modifie le nom de chaîne, la palette, le texte parlé, le visuel 60 fps, l’humeur de la mascotte, et importe tes propres photos ou clips `.mp4`.
* **Pipeline 1-clic avec progression en direct (SSE)** :
  1. **Voix IA expressive locale** (`Chatterbox Multilingual` sur GPU NVIDIA CUDA, ou clonage de ta propre voix à partir d’un extrait de 10 s dans `assets/voice_ref.wav`).
  2. **Synchro exacte mot par mot** (`Faster-Whisper`) pour les sous-titres cinétiques et le lip-sync de la mascotte.
  3. **Habillage sonore minimaliste libre de droits** (accords lo-fi Rhodes chaleureux + bruitages UI *pop* & *whoosh*).
  4. **Rendu MP4 H.264 1080×1920 @ 60 fps** via **Remotion 4** + copie automatique dans `Documents\Creations-Antigravity\Videos`.
* **Galerie intégrée** : visionne toutes tes vidéos créées directement dans le navigateur.
* **Hub Outils & Voix** : clonage vocal par upload/micro + lanceurs rapides vers **Remotion Studio Live**, **Open Higgsfield**, **WanGP Manager** et prompts prêts à copier.

---

## 🏗️ Architecture du projet

```text
├── studio-app/
│   ├── server.mjs               # Serveur web local (Node.js natif, port 3456)
│   └── public/index.html        # Interface créateur (Styles, Éditeur, Galerie, Voix/Outils)
├── src/
│   ├── index.ts / Root.tsx      # Point d'entrée Remotion (1080×1920 @ 60 fps)
│   ├── ViralVideo.tsx           # Composition principale pilotée par JSON
│   ├── themes.ts                # 7 palettes adaptatives
│   └── components/
│       ├── PixelMascot.tsx      # Mascotte pixel animée 60 fps (style Avatar de Claude)
│       ├── MotionVisuals.tsx    # Tous les composants visuels (3D Glass, Ville 3D, PS2, etc.)
│       └── KineticCaptions.tsx  # Sous-titres cinétiques mot par mot
├── episodes/                    # Scénarios JSON exemples prêts à modifier
├── prepare_remotion_audio.py    # Voix Chatterbox GPU + Faster-Whisper + audio lo-fi/UI
├── voice_studio.py              # Enregistrement micro / import pour clonage vocal Chatterbox
├── LANCER_VIRAL_STUDIO.bat      # Lanceur Windows 1-clic
└── .agents/skills/              # Skill Antigravity (remotion-viral-studio)
```

---

## 🚀 Installation rapide (Windows)

### Prérequis
* **Node.js 20+**
* **Python 3.12** (+ GPU NVIDIA recommandé pour Chatterbox, ex. RTX 5060 / 4060 / 3060)

### 1. Installer la partie Remotion (60 fps)
```powershell
git clone https://github.com/HugoBirard/video-creator.git
cd video-creator
npm install
```

### 2. Installer la partie Voix IA locale (Chatterbox + Faster-Whisper)
```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install torch torchaudio --index-url https://download.pytorch.org/whl/cu128
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip install --no-deps chatterbox-tts
```

### 3. Lancer Viral Studio Hub
Double-clique sur **`LANCER_VIRAL_STUDIO.bat`** (ou lance dans le terminal) :
```powershell
node studio-app/server.mjs
```
Puis ouvre **http://localhost:3456** dans ton navigateur !

---

## 🎙️ Cloner ta propre voix (optionnel, 100 % gratuit)
1. Ouvre l’onglet **« Voix IA & Outils Locaux »** dans l’app (ou lance `python voice_studio.py --record`).
2. Enregistre **10 secondes** propres au micro (ou importe un fichier `.wav` / `.mp3` / `.mp4`).
3. Le fichier nettoyé `assets/voice_ref.wav` est automatiquement utilisé sur toutes tes prochaines générations Chatterbox.

---

## ⚠️ Bonnes pratiques TikTok & Instagram
* Active toujours l’étiquette **« Contenu généré par IA »** lors de la publication.
* Pour l’éligibilité **TikTok Creator Rewards**, vise une durée supérieure à **60 secondes** avec un montage soigné et une voix naturelle (idéalement clonée ou enregistrée).
