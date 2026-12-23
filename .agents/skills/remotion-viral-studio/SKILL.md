---
name: remotion-viral-studio
description: >-
  Studio vidéo viral 100 % gratuit en Remotion 60 fps (React + TypeScript + SVG/CSS 3D)
  reproduisant les styles « Avatar de Claude » (minimaliste crème/dark + mascotte pixel
  animée), « In My City / Dans ma ville » (ville miniature 3D blocs) et « Hybrid Story »
  (photos 3D + data + mascotte), avec palette adaptable par vidéo et voix locale RTX 5060.
---

# Skill Universel — Remotion Viral Studio 60 fps (100 % Gratuit)

Utilise ce Skill dès que l’utilisateur demande une nouvelle vidéo TikTok / Instagram Reels dans l’un des styles modernes 60 fps (style **Avatar de Claude**, style **In My City / Dans ma ville**, ou **Hybride**).

## 1. Palettes adaptatives (`src/themes.ts`)
Choisir `"themeId"` dans l’épisode selon le sujet :
* **`claudeCream`** : Crème chaud `#F5F0E8`, terracotta `#D97757`, encre noire — idéal pour histoires vraies, tech, business, psychologie (signature *Avatar de Claude*).
* **`claudeDark`** : Sombre épuré `#131312`, accents orange/vert — idéal pour mystères, finance, cyber, IA.
* **`cityDay`** : Ciel lumineux `#DCEFFF`, blocs jouet colorés — idéal pour le format *« Dans ma ville… »* absurde/drôle.
* **`cityNight`** : Nuit indigo `#0F1426`, accents jaune ambre/cyan — idéal pour *« Dans ma ville… »* dystopique ou suspense.

## 2. Composants visuels 60 fps prêts à l’emploi (`src/components/MotionVisuals.tsx`)
Chaque scène définit `"visual": { "type": "...", "props": { ... } }` et `"mood"` de la mascotte (`neutral`, `talking`, `happy`, `shocked`, `thinking`, `celebrate`) :
* `boarding_pass` — Carte VIP / document 3D métallique avec reflet lumineux animé.
* `counter` — Compteur numérique géant qui défile en temps réel (`0 → 10 000`).
* `flight_map` — Carte minimaliste avec arcs vectoriels animés.
* `bar_compare` — Graphique comparatif animé en *spring* avec badge multiplicateur (`×84`).
* `notifications` — Pile de notifications / alertes UI qui glissent en *spring*.
* `verdict` — Cartes de débat `[1] vs [2]` pour maximiser les commentaires.
* `mini_city` — **Template « In My City »** : ville miniature 3D isométrique en blocs colorés + personnage qui marche + bandeau de règle.
* `photo_card` — Vraie photo encadrée 3D avec léger balancement.
*(Et comme c’est du React/TypeScript pur, on peut coder n’importe quel nouveau composant animé sur mesure en quelques secondes !)*

## 3. Procédure de production (100 % locale & gratuite)
1. Créer un fichier scénario `episodes/<slug>.json` (6 à 8 scènes, ~55–70 s) ou éditer directement depuis **Viral Studio Hub** (`LANCER_VIRAL_STUDIO.bat` → `http://localhost:3456`).
2. Générer la voix **Chatterbox** (ou voix clonée `assets/voice_ref.wav`), la synchro **Faster-Whisper** et l’habillage sonore lo-fi/UI doux :
   ```powershell
   .\.venv\Scripts\python.exe prepare_remotion_audio.py episodes\<slug>.json
   ```
3. Vérifier la piste audio (`_audio_build/voice_raw.wav`) avant encodage.
4. Rendre le MP4 **1080×1920 @ 60 fps** avec Remotion :
   ```powershell
   npx remotion render src/index.ts ViralShort out/<slug>_60fps.mp4
   ```
   *(Pour prévisualiser en direct dans le navigateur : `npm run studio`.)*
5. Rendre 3 images clés (`npx remotion still`) pour contrôle visuel ; le MP4 final est sauvegardé dans `out/` et copié dans `Documents/Creations-Antigravity/Videos/`.
