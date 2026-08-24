# PATIENT ZERO

> *survive the night — stay human*

Survival horror oyunu: kahramanımız bir hükümet laboratuvarıyla bağlantısı olan geçmişini keşfederken mutasyona direnmeye çalışır. Patient Zero ise onun kızıdır.

![status](https://img.shields.io/badge/engine-Unity%206000.5.9f1-orange) ![stage](https://img.shields.io/badge/stage-playable%20prototype-red)

## Mevcut Özellikler (oynanabilir prototip)

- 🏠 **Sığınak**: izometrik bunker (radius 9), prosedürel motor çekirdeği + amber emissive halka, 3 simetrik kapı
- 🎮 **Ana menü**: NEW GAME / CONTINUE / QUIT — otomatik save sistemi (`pz_save.json`)
- 🚪 **Kapıdan çıkış → Kırsal bölge**: ağaçlar (kesilebilir), meyve çalıları, su birikintisi, şifai otlar, helikopter kazası enkazı (yanıp sönen yangın)
- 🌲 **Toplama & craft**: odun (+3/ağaç), yemek, su; Bandage = 2×scrap, Medkit = bandage+herb
- ❤️ **Survival barları**: HP, Stamina, Mutation, Açlık, Susuzluk, Motor yakıtı (halka sönerse sığınak kararır)
- 🧟 **Mutantlar**: kapılardan spawn olur, kovalar, melee ile 3 vuruşta ölür, %20 scrap düşürür
- ⚔️ **Melee combat** + sprint + dodge roll + kamera shake
- 💀 **"YOU TURNED" ölüm ekranı**: RESTART / MAIN MENU
- 🖐️ **Etkileşim sistemi**: `[E]` prompt'ları (crafting table, yatak, enjeksiyon makinesi, bidon)
- ⏸️ **ESC pause menüsü**
- 🔧 **Debug tuşları**: F1 kırsala ışınlan · F2 mutant spawn · F3 mutasyon +34% · F4 yakıt -30% · F5 kaynak ver

## Kontroller

| Tuş | Aksiyon |
|---|---|
| WASD | Hareket |
| Shift | Sprint |
| Space | Dodge roll |
| Sol tık | Melee saldırı |
| E | Etkileşim / toplama |
| ESC | Pause |

## Repo Yapısı

```
├── 01_Core_Design/        # Çekirdek tasarım dokümanları
├── 02_Game_World/         # Dünya/lokasyon tasarımı
├── 03_Mutation_System/    # Mutasyon sistemi dokümanı
├── 04_Combat_System/      # Savaş sistemi
├── 05_Shelter_Bunker/     # Sığınak tasarımı
├── 06_Locations/          # Lokasyon detayları
├── 07_Story_Narrative/    # Hikaye & anlatı
├── 08_Progression/        # İlerleme sistemi
├── 09_Concept_Art/        # Konsept sanat (doküman içi)
├── 10_Assets/             # Asset listeleri
├── 11_Notes_Ideas/        # Notlar & fikirler
├── ConceptArt/            # FLUX üretimi konsept görseller
├── workflows/             # ComfyUI workflow dosyaları
├── GodotPrototype/        # (Arşiv) eski Godot prototipi
└── UnityPrototype/        # ⭐ Aktif Unity 6 projesi
    ├── Assets/
    │   ├── Editor/SceneBootstrap.cs   # Sahne kurulum + headless build entry
    │   ├── Scripts/                   # Tüm oyun kodu (C#)
    │   └── Models/                    # Karakter OBJ + core GLB/OBJ + FBX
    ├── Packages/
    └── ProjectSettings/
```

## Build Alma (headless)

```powershell
& "C:\Program Files\Unity\Hub\Editor\6000.5.9f1\Editor\Unity.exe" `
  -batchmode -quit `
  -projectPath "<repo>\UnityPrototype" `
  -executeMethod PatientZero.EditorTools.SceneBootstrap.BootstrapAndBuild
```

Çıktı: `C:\AI\PZBuild\PATIENT_ZERO_Unity.exe` (yol `SceneBootstrap.cs` içinde tanımlı).

> ⚠️ Build öncesi çalışan oyunu kapatın (kilitli exe = sessiz başarısızlık). `-nographics` **kullanmayın** — shader'lar kırılır.

## Asset Pipeline (özet)

1. Konsept görsel: lokal ComfyUI + FLUX.1-schnell (fp8)
2. Mesh: TripoSR veya TRELLIS/Hunyuan3D (web UI)
3. Renk düzenleme: kırmızı→amber shift, GLB repack
4. Unity'ye OBJ/GLB olarak import

Detay: [MODEL_NOTES.md](MODEL_NOTES.md) · [workflows/](workflows)

## Yol Haritası

- [x] Menü + pause + save/continue
- [x] Sığınak + kırsal iki bölgeli dünya
- [x] Survival barları + craft + etkileşim
- [x] Melee + mutant AI (basit)
- [ ] Mutant çeşitliliği (Runner / Acid Spitter / Brute / Thrower)
- [ ] Ranged silahlar
- [ ] Orman → çiftlik → maden → bunker → şehir → hastane → liman → ada laboratuvarı
- [ ] El çizimi ink-outline görsel dil (Esoteric Ebb referansı)

## Lisans

Tüm hakları saklıdır © 2026 Kerem (@Somethinglikeu-hub)
