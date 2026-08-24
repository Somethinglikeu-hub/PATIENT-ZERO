using UnityEngine;

namespace PatientZero
{
    // Oyun istatistikleri: mutasyon, aclik, susuzluk, yakit. HUD dogrudan buradan okur.
    public static class GameStats
    {
        public static float Mutation;   // 0..1  (~10 dk'da dolar)
        public static float Hunger;     // 0..1  (~5 dk'da biter)
        public static float Thirst;     // 0..1  (~5 dk'da biter)
        public static float Fuel;       // 0..1  (~15 dk'da biter)

        public const float MutationDuration = 600f;
        public const float HungerDuration = 300f;
        public const float ThirstDuration = 300f;
        public const float FuelDuration = 900f;

        public static bool PhaseMutant { get { return Mutation >= 1f; } }

        public static void Reset()
        {
            Mutation = 0f; Hunger = 1f; Thirst = 1f; Fuel = 0.7f;
        }
    }

    // Stat tiklama, mutant faz gorseli, yakit halka kontrolu, olum tespiti, test tuslari.
    public class SurvivalManager : MonoBehaviour
    {
        public static SurvivalManager Instance;
        public PlayerController player;

        private Material _pmat;
        private Color _origColor = Color.white;
        private bool _matCached;
        private float _starveTick = 1.5f;

        // ShelterBuilder doldurur
        public static Material RingMaterial;
        public static Light CoreLightRef;
        public const float RingBaseEmission = 2.2f;

        // Kisa yol: siginak <-> kirsal
        public static bool InRural;

        void Awake()
        {
            Instance = this;
            GameStats.Reset();
            Inventory.Reset();
            GameFlags.Reset();
            CraftingMenuUI.Open = false;
            InRural = false;
            Time.timeScale = 1f;
            StartCoroutine(SpawnFromSave());
        }

        // Kayit varsa oyuncuyu kaydedilen yere tasi (yalnizca menu CONTINUE ile).
        public static bool ContinuePending;
        System.Collections.IEnumerator SpawnFromSave()
        {
            yield return null; // diger Awake/Start'lar once calissin
            if (!ContinuePending) yield break;
            ContinuePending = false;
            string scene; Vector3 pos;
            if (Inventory.TryLoad(out scene, out pos))
            {
                Teleport.To(pos, Quaternion.identity);
                Debug.Log("[Survival] CONTINUE: oyuncu kayitta ki konuma tasindi " + pos);
            }
        }

        void Update()
        {
            if (GameFlags.Dead) return;
            float dt = Time.deltaTime;

            GameStats.Mutation = Mathf.Min(1f, GameStats.Mutation + dt / GameStats.MutationDuration);
            GameStats.Hunger = Mathf.Max(0f, GameStats.Hunger - dt / GameStats.HungerDuration);
            GameStats.Thirst = Mathf.Max(0f, GameStats.Thirst - dt / GameStats.ThirstDuration);
            GameStats.Fuel = Mathf.Max(0f, GameStats.Fuel - dt / GameStats.FuelDuration);

            ApplyPhaseVisual();
            ApplyFuelVisual();

            _starveTick -= dt;
            if (_starveTick <= 0f)
            {
                _starveTick = 1.5f;
                if (player != null)
                {
                    if (GameStats.Hunger <= 0f) player.TakeDamage(3);
                    if (GameStats.Thirst <= 0f) player.TakeDamage(3);
                    if (player.health <= 0)
                    {
                        GameFlags.Dead = true;
                        var iso = Camera.main != null ? Camera.main.GetComponent<IsoCamera>() : null;
                        if (iso != null) iso.Shake(0.5f, 0.6f);
                        Debug.Log("[Survival] PLAYER DIED");
                    }
                }
            }

            DebugHotkeys();
        }

        void CacheMat()
        {
            if (_matCached || player == null) return;
            var r = player.GetComponentInChildren<Renderer>();
            if (r != null) { _pmat = r.material; _origColor = _pmat.color; }
            _matCached = true;
        }

        void ApplyPhaseVisual()
        {
            if (player == null) return;
            player.speedMultiplier = GameStats.PhaseMutant ? 0.55f : 1f;
            CacheMat();
            if (_pmat == null) return;
            if (GameStats.PhaseMutant)
            {
                _pmat.color = Color.Lerp(_pmat.color, new Color(0.62f, 0.28f, 0.9f), 2f * Time.deltaTime);
            }
            else if (_pmat.color != _origColor)
            {
                _pmat.color = Color.Lerp(_pmat.color, _origColor, 4f * Time.deltaTime);
            }
        }

        void ApplyFuelVisual()
        {
            if (RingMaterial == null) return;
            float f = GameStats.Fuel;
            if (f <= 0.001f)
            {
                RingMaterial.SetColor("_EmissionColor", Color.black);
                if (CoreLightRef != null) CoreLightRef.intensity = 0f;
                return;
            }
            float dim = Mathf.Clamp01(f * 3f); // %33 altinda kisilmaya baslar
            float e = RingBaseEmission * dim;
            float li = 2.8f * dim;
            if (f < 0.20f)
            {
                float fl = 0.35f + 0.65f * Mathf.PerlinNoise(Time.time * 9f, 3.3f);
                e *= fl; li *= fl;
            }
            RingMaterial.SetColor("_EmissionColor", new Color(1f, 0.5f, 0.08f) * e);
            if (CoreLightRef != null) CoreLightRef.intensity = li;
        }

        // --- Gece dogrulama icin test tuslari ---
        void DebugHotkeys()
        {
            if (Input.GetKeyDown(KeyCode.F1)) ToggleRural();
            if (Input.GetKeyDown(KeyCode.F2)) MutantSpawner.SpawnNow();
            if (Input.GetKeyDown(KeyCode.F3)) GameStats.Mutation = Mathf.Min(1f, GameStats.Mutation + 0.34f);
            if (Input.GetKeyDown(KeyCode.F4)) GameStats.Fuel = Mathf.Max(0f, GameStats.Fuel - 0.3f);
            if (Input.GetKeyDown(KeyCode.F5))
            {
                Inventory.wood += 5; Inventory.herb += 2; Inventory.scrap += 4; Inventory.fuelCan += 1;
            }
        }

        public static void ToggleRural()
        {
            if (!InRural)
            {
                Teleport.To(RuralBuilder.EntryPos + RuralBuilder.EntryForward * 1.2f,
                            Quaternion.LookRotation(RuralBuilder.EntryForward));
                InRural = true;
            }
            else
            {
                int d = ShelterBuilder.LastUsedDoor;
                Vector3 pos = ShelterBuilder.DoorInner(d);
                Vector3 outw = ShelterBuilder.DoorOutward(d);
                Teleport.To(pos, Quaternion.LookRotation(-outw));
                InRural = false;
            }
            Debug.Log("[Survival] InRural=" + InRural);
        }
    }
}
