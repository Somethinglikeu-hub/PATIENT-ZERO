using UnityEngine;

namespace PatientZero
{
    // Tum HUD: HP/SP/Mutasyon/Aclik/Susuzluk barlari, yakit gostergesi, envanter,
    // etkilesim promptu, craft menusu, mutasyon vinyeti, olum ekrani.
    public class GameHUD : MonoBehaviour
    {
        public PlayerController player;

        public static float FadeBlack;

        private GUIStyle _labelStyle, _smallStyle, _promptStyle, _bigStyle, _btnStyle, _panelLabel;
        private Texture2D _vignetteTex;
        private bool _stylesReady;
        private string _message;
        private float _messageTimer;

        void Start()
        {
            int res = 256;
            _vignetteTex = new Texture2D(res, res, TextureFormat.RGBA32, false);
            for (int y = 0; y < res; y++)
            {
                for (int x = 0; x < res; x++)
                {
                    float dx = (x / (float)res) * 2f - 1f;
                    float dy = (y / (float)res) * 2f - 1f;
                    float d = Mathf.Sqrt(dx * dx + dy * dy);
                    float a = Mathf.Clamp01((d - 0.42f) / 0.75f);
                    _vignetteTex.SetPixel(x, y, new Color(0.45f, 0.02f, 0.02f, a));
                }
            }
            _vignetteTex.Apply();
        }

        void Update()
        {
            if (_messageTimer > 0f)
            {
                _messageTimer -= Time.unscaledDeltaTime;
                if (_messageTimer <= 0f) _message = null;
            }

            // craft menusu acikken ESC -> menuyu kapat (pause degil)
            if (CraftingMenuUI.Open && Input.GetKeyDown(KeyCode.Escape))
            {
                CraftingMenuUI.Open = false;
                return;
            }

            if (GameFlags.InputBlocked || GameFlags.Dead || player == null) return;

            // G: bandaj kullan (+35 HP)
            if (Input.GetKeyDown(KeyCode.G))
            {
                if (Inventory.bandage > 0 && player.health < player.maxHealth)
                {
                    Inventory.bandage--;
                    player.Heal(35);
                    ShowMessage("Bandaj kullanildi (+35 HP)");
                }
                else if (Inventory.bandage <= 0) ShowMessage("Bandaj yok! (2 scrap ile uret)");
                else ShowMessage("HP zaten dolu");
            }

            // H: medkit kullan (full HP)
            if (Input.GetKeyDown(KeyCode.H))
            {
                if (Inventory.medkit > 0 && player.health < player.maxHealth)
                {
                    Inventory.medkit--;
                    player.health = player.maxHealth;
                    ShowMessage("Medkit kullanildi (HP full)");
                }
                else if (Inventory.medkit <= 0) ShowMessage("Medkit yok! (bandaj+ot ile uret)");
                else ShowMessage("HP zaten dolu");
            }
        }

        void ShowMessage(string s) { _message = s; _messageTimer = 2.5f; }

        void InitStyles()
        {
            float h = Screen.height;
            _labelStyle = new GUIStyle();
            _labelStyle.fontSize = Mathf.RoundToInt(h * 0.024f);
            _labelStyle.fontStyle = FontStyle.Bold;
            _labelStyle.normal.textColor = new Color(0.95f, 0.9f, 0.82f);
            _labelStyle.alignment = TextAnchor.MiddleLeft;

            _smallStyle = new GUIStyle(_labelStyle);
            _smallStyle.fontSize = Mathf.RoundToInt(h * 0.02f);
            _smallStyle.normal.textColor = new Color(0.8f, 0.74f, 0.62f);

            _promptStyle = new GUIStyle();
            _promptStyle.fontSize = Mathf.RoundToInt(h * 0.032f);
            _promptStyle.fontStyle = FontStyle.Bold;
            _promptStyle.alignment = TextAnchor.MiddleCenter;
            _promptStyle.normal.textColor = new Color(1f, 0.78f, 0.35f);

            _bigStyle = new GUIStyle();
            _bigStyle.fontSize = Mathf.RoundToInt(h * 0.13f);
            _bigStyle.fontStyle = FontStyle.Bold;
            _bigStyle.alignment = TextAnchor.MiddleCenter;

            _btnStyle = new GUIStyle(GUI.skin.button);
            _btnStyle.fontSize = Mathf.RoundToInt(h * 0.03f);
            _btnStyle.fontStyle = FontStyle.Bold;
            _btnStyle.normal.textColor = new Color(1f, 0.75f, 0.35f);

            _panelLabel = new GUIStyle();
            _panelLabel.fontSize = Mathf.RoundToInt(h * 0.028f);
            _panelLabel.fontStyle = FontStyle.Bold;
            _panelLabel.alignment = TextAnchor.MiddleLeft;
            _panelLabel.normal.textColor = new Color(0.95f, 0.9f, 0.8f);

            _stylesReady = true;
        }

        void Bar(Rect r, string label, float v01, Color c)
        {
            GUI.color = new Color(0f, 0f, 0f, 0.55f);
            GUI.DrawTexture(new Rect(r.x - 2, r.y - 2, r.width + 4, r.height + 4), Texture2D.whiteTexture);
            GUI.color = c;
            GUI.DrawTexture(new Rect(r.x, r.y, r.width * Mathf.Clamp01(v01), r.height), Texture2D.whiteTexture);
            GUI.color = new Color(1f, 1f, 1f, 0.25f);
            GUI.DrawTexture(new Rect(r.x, r.y, r.width, r.height), Texture2D.whiteTexture);
            GUI.color = Color.white;
            GUI.Label(new Rect(r.x + 6, r.y - 3, 220, r.height + 6),
                label + " %" + Mathf.RoundToInt(Mathf.Clamp01(v01) * 100f), _labelStyle);
        }

        void OnGUI()
        {
            if (!_stylesReady) InitStyles();
            if (player == null) return;
            float w = Screen.width, h = Screen.height;

            // ---------- OLUM EKRANI ----------
            if (GameFlags.Dead)
            {
                GUI.color = new Color(0.09f, 0.01f, 0.01f, 0.94f);
                GUI.DrawTexture(new Rect(0, 0, w, h), Texture2D.whiteTexture);
                GUI.color = Color.white;
                if (_vignetteTex != null) GUI.DrawTexture(new Rect(0, 0, w, h), _vignetteTex);

                float flick = 0.75f + Mathf.PerlinNoise(Time.time * 4f, 9.1f) * 0.25f;
                _bigStyle.normal.textColor = new Color(0.78f * flick, 0.04f * flick, 0.04f * flick);
                GUI.Label(new Rect(0, h * 0.26f, w, h * 0.18f), "YOU TURNED", _bigStyle);

                var sub = new GUIStyle(_smallStyle);
                sub.fontSize = Mathf.RoundToInt(h * 0.032f);
                sub.alignment = TextAnchor.MiddleCenter;
                sub.normal.textColor = new Color(0.85f, 0.5f, 0.45f);
                GUI.Label(new Rect(0, h * 0.47f, w, h * 0.05f), "Vurüs seni ele geçirdi...", sub);

                float bw = w * 0.2f, bh = h * 0.07f, bx = (w - bw) / 2f, by = h * 0.58f;
                if (GUI.Button(new Rect(bx, by, bw, bh), "RESTART", _btnStyle))
                {
                    Time.timeScale = 1f;
                    Inventory.WipeSave();
                    Inventory.Reset();
                    UnityEngine.SceneManagement.SceneManager.LoadScene("Shelter");
                }
                if (GUI.Button(new Rect(bx, by + bh * 1.4f, bw, bh), "MAIN MENU", _btnStyle))
                {
                    Time.timeScale = 1f;
                    UnityEngine.SceneManagement.SceneManager.LoadScene("Menu");
                }
                return;
            }

            // ---------- VINYET (mutasyon + dusuk HP kizarir) ----------
            float vig = Mathf.Clamp01(GameStats.Mutation * 0.65f) + (1f - player.Health01) * 0.4f;
            vig = Mathf.Clamp01(vig);
            if (vig > 0.01f && _vignetteTex != null)
            {
                GUI.color = new Color(1f, 1f, 1f, vig * 0.8f);
                GUI.DrawTexture(new Rect(0, 0, w, h), _vignetteTex);
                GUI.color = Color.white;
            }

            // ---------- SOL UST BARLAR ----------
            float x = 20, y = 20, bwid = Mathf.Min(240f, w * 0.22f);
            Bar(new Rect(x, y, bwid, 15), "HP", player.Health01, new Color(0.72f, 0.08f, 0.08f));
            Bar(new Rect(x, y + 22, bwid, 11), "STAMINA", player.Stamina01, new Color(0.16f, 0.55f, 0.2f));
            Bar(new Rect(x, y + 40, bwid, 11), "MUTASYON", GameStats.Mutation, new Color(0.6f, 0.25f, 0.85f));
            Bar(new Rect(x, y + 58, bwid, 11), "ACLIK", GameStats.Hunger, new Color(0.85f, 0.52f, 0.12f));
            Bar(new Rect(x, y + 76, bwid, 11), "SUSUZLUK", GameStats.Thirst, new Color(0.15f, 0.45f, 0.85f));

            var phase = new GUIStyle(_labelStyle);
            phase.normal.textColor = GameStats.PhaseMutant
                ? new Color(0.75f, 0.35f, 0.95f)
                : new Color(0.7f, 0.68f, 0.6f);
            phase.fontStyle = FontStyle.Bold;
            GUI.Label(new Rect(x, y + 96, 260, 22),
                GameStats.PhaseMutant ? ">> FAZ: MUTANT <<" : "FAZ: INSAN", phase);

            // ---------- SAG UST YAKIT ----------
            float fw = Mathf.Min(200f, w * 0.18f);
            float fx = w - fw - 20;
            Bar(new Rect(fx, y, fw, 13), "MOTOR YAKIT", GameStats.Fuel, new Color(1f, 0.58f, 0.1f));
            if (GameStats.Fuel < 0.2f)
            {
                var warn = new GUIStyle(_smallStyle);
                warn.normal.textColor = new Color(1f, 0.35f, 0.15f);
                warn.alignment = TextAnchor.UpperRight;
                GUI.Label(new Rect(fx - 120, y + 18, fw + 120, 20), "! YAKIT AZ - bidon getir", warn);
            }

            // ---------- SOL ALT ENVANTER ----------
            float iy = h - 92;
            var invBg = new GUIStyle(_labelStyle);
            invBg.fontSize = Mathf.RoundToInt(h * 0.021f);
            invBg.normal.textColor = new Color(0.92f, 0.86f, 0.72f);
            GUI.Label(new Rect(20, iy, 420, 22),
                $"ODUN {Inventory.wood}   SCRAP {Inventory.scrap}   OT {Inventory.herb}", invBg);
            GUI.Label(new Rect(20, iy + 22, 420, 22),
                $"BANDAJ {Inventory.bandage} [G]   MEDKIT {Inventory.medkit} [H]   BIDON {Inventory.fuelCan}", invBg);
            GUI.Label(new Rect(20, iy + 44, 500, 20),
                "toplanan: yemek " + Inventory.foodTotal + " · su " + Inventory.waterTotal, _smallStyle);

            // ---------- ETKILESIM PROMPTU ----------
            var cur = InteractionSystem.Current;
            if (cur != null && !string.IsNullOrEmpty(cur.Prompt()))
            {
                var bg = new Rect(w / 2f - 260, h * 0.82f, 520, 34);
                GUI.color = new Color(0f, 0f, 0f, 0.6f);
                GUI.DrawTexture(bg, Texture2D.whiteTexture);
                GUI.color = Color.white;
                GUI.Label(bg, cur.Prompt(), _promptStyle);
            }

            // ---------- MESAJ SATIRI ----------
            if (!string.IsNullOrEmpty(_message))
            {
                var msgStyle = new GUIStyle(_promptStyle);
                msgStyle.fontSize = Mathf.RoundToInt(h * 0.026f);
                msgStyle.normal.textColor = new Color(0.6f, 1f, 0.6f);
                GUI.Label(new Rect(w / 2f - 260, h * 0.77f, 520, 26), _message, msgStyle);
          }

            // ---------- CRAFT MENUSU ----------
            if (CraftingMenuUI.Open)
            {
                float pw = Mathf.Min(430f, w * 0.42f), ph = h * 0.34f;
                var pr = new Rect((w - pw) / 2f, (h - ph) / 2f, pw, ph);
                GUI.color = new Color(0.05f, 0.045f, 0.05f, 0.95f);
                GUI.DrawTexture(pr, Texture2D.whiteTexture);
                GUI.color = new Color(1f, 0.6f, 0.2f, 1f);
                GUI.DrawTexture(new Rect(pr.x, pr.y, pw, 4), Texture2D.whiteTexture);
                GUI.color = Color.white;

                var title = new GUIStyle(_promptStyle);
                title.fontSize = Mathf.RoundToInt(h * 0.036f);
                title.alignment = TextAnchor.UpperCenter;
                title.normal.textColor = new Color(1f, 0.66f, 0.25f);
                GUI.Label(new Rect(pr.x, pr.y + 10, pw, h * 0.06f), "URETIM MASASI", title);

                GUI.Label(new Rect(pr.x + 24, pr.y + ph * 0.22f, pw - 48, 24),
                    $"SCRAP {Inventory.scrap} · BANDAJ {Inventory.bandage} · OT {Inventory.herb}", _smallStyle);

                float cbw = pw - 48, cbh = h * 0.062f;
                float cx = pr.x + 24, cy = pr.y + ph * 0.32f;
                if (GUI.Button(new Rect(cx, cy, cbw, cbh), "BANDAJ uret  (2 scrap)", _btnStyle))
                {
                    ShowMessage(Inventory.TryCraftBandage() ? "+1 Bandaj" : "Yetersiz scrap!");
                    if (_message == "Yetersiz scrap!") _messageTimer = 2.5f;
                }
                if (GUI.Button(new Rect(cx, cy + cbh * 1.3f, cbw, cbh), "MEDKIT uret  (1 bandaj + 1 ot)", _btnStyle))
                {
                    bool ok = Inventory.TryCraftMedkit();
                    ShowMessage(ok ? "+1 Medkit" : "Bandaj veya ot eksik!");
                    _messageTimer = 2.5f;
                }
                if (GUI.Button(new Rect(cx, cy + cbh * 2.6f, cbw, cbh * 0.8f), "KAPAT [ESC]", _btnStyle))
                    CraftingMenuUI.Open = false;
            }

            // ---------- FADE ----------
            if (FadeBlack > 0.001f)
            {
                GUI.color = new Color(0f, 0f, 0f, FadeBlack);
                GUI.DrawTexture(new Rect(0, 0, w, h), Texture2D.whiteTexture);
                GUI.color = Color.white;
            }
        }
    }
}
