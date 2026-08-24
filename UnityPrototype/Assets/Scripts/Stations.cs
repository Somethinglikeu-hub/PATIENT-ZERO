using System.Collections;
using UnityEngine;

namespace PatientZero
{
    // ---------- SIGINAK ISTASYONLARI ----------

    public class InjectionStation : Interactable
    {
        public override string Prompt() { return "[E] Enjeksiyon - mutasyonu sifirla"; }
        public override void Interact(PlayerController p)
        {
            GameStats.Mutation = 0f;
            var iso = Camera.main != null ? Camera.main.GetComponent<IsoCamera>() : null;
            if (iso != null) iso.Shake(0.08f, 0.25f);
            Debug.Log("[Interact] Enjeksiyon yapildi, mutation=0");
        }
    }

    public class BedStation : Interactable
    {
        public override string Prompt() { return "[E] Uyu - HP yenile"; }
        public override void Interact(PlayerController p) { StartCoroutine(Sleep(p)); }

        IEnumerator Sleep(PlayerController p)
        {
            GameFlags.Sleeping = true;
            float t = 0f;
            while (t < 0.6f)
            {
                t += Time.unscaledDeltaTime;
                GameHUD.FadeBlack = Mathf.SmoothStep(0f, 1f, t / 0.6f);
                yield return null;
            }
            p.health = p.maxHealth;
            GameStats.Hunger = Mathf.Max(0.15f, GameStats.Hunger - 0.10f);
            GameStats.Thirst = Mathf.Max(0.15f, GameStats.Thirst - 0.10f);
            yield return new WaitForSecondsRealtime(0.5f);
            float t2 = 0f;
            while (t2 < 0.8f)
            {
                t2 += Time.unscaledDeltaTime;
                GameHUD.FadeBlack = 1f - Mathf.SmoothStep(0f, 1f, t2 / 0.8f);
                yield return null;
            }
            GameHUD.FadeBlack = 0f;
            GameFlags.Sleeping = false;
        }
    }

    public class EngineCoreStation : Interactable
    {
        public override string Prompt()
        {
            if (Inventory.fuelCan > 0)
                return "[E] Motoru doldur +%50  (simdi %" + Mathf.RoundToInt(GameStats.Fuel * 100f) + ")";
            return "MOTOR %" + Mathf.RoundToInt(GameStats.Fuel * 100f) + " - benzin bidonu gerekli";
        }

        public override void Interact(PlayerController p)
        {
            if (Inventory.fuelCan > 0)
            {
                Inventory.fuelCan--;
                GameStats.Fuel = Mathf.Min(1f, GameStats.Fuel + 0.5f);
                var iso = Camera.main != null ? Camera.main.GetComponent<IsoCamera>() : null;
                if (iso != null) iso.Shake(0.12f, 0.3f);
                Debug.Log("[Interact] Motor dolduruldu");
            }
        }
    }

    public class FuelCanPickup : Interactable
    {
        public Renderer[] visuals;
        private bool _taken;

        public override bool Enabled { get { return !_taken; } }
        public override string Prompt() { return _taken ? "" : "[E] Benzin bidonu al"; }

        public override void Interact(PlayerController p)
        {
            if (_taken) return;
            _taken = true;
            Inventory.fuelCan++;
            Apply(false);
            StartCoroutine(Respawn());
        }

        void Apply(bool on)
        {
            if (visuals != null)
                for (int i = 0; i < visuals.Length; i++)
                    if (visuals[i] != null) visuals[i].enabled = on;
            var col = GetComponent<Collider>();
            if (col != null) col.enabled = on;
        }

        IEnumerator Respawn()
        {
            yield return new WaitForSeconds(120f);
            _taken = false;
            Apply(true);
        }
    }

    // ---------- KAPI / TELEPORT ----------

    public class DoorExit : Interactable
    {
        public int doorIndex;
        public override string Prompt() { return "[E] Disari cik (kirsal bolge)"; }
        public override void Interact(PlayerController p)
        {
            ShelterBuilder.LastUsedDoor = doorIndex;
            SurvivalManager.InRural = true;
            Teleport.To(RuralBuilder.EntryPos + RuralBuilder.EntryForward * 1.2f,
                        Quaternion.LookRotation(RuralBuilder.EntryForward));
            Debug.Log("[Interact] Kirsala gecis, door=" + doorIndex);
        }
    }

    public class RuralReturnPoint : Interactable
    {
        public override string Prompt() { return "[E] Siginaga don"; }
        public override void Interact(PlayerController p)
        {
            int d = ShelterBuilder.LastUsedDoor;
            Vector3 pos = ShelterBuilder.DoorInner(d);
            Vector3 outw = ShelterBuilder.DoorOutward(d);
            SurvivalManager.InRural = false;
            Teleport.To(pos, Quaternion.LookRotation(-outw));
            Debug.Log("[Interact] Siginaga donus, door=" + d);
        }
    }

    // ---------- KIRSAL TOPLANABILIRLER ----------

    public class WaterPuddle : Interactable
    {
        public override string Prompt() { return "[E] Su ic (+susuzluk)"; }
        public override void Interact(PlayerController p)
        {
            GameStats.Thirst = Mathf.Min(1f, GameStats.Thirst + 0.35f);
            Inventory.waterTotal++;
        }
    }

    public class BerryBush : Interactable
    {
        public Renderer[] berries;
        private bool _regrowing;

        public override bool Enabled { get { return !_regrowing; } }
        public override string Prompt()
        {
            return _regrowing ? "Cali bos..." : "[E] Cali ye (+aclik)";
        }

        public override void Interact(PlayerController p)
        {
            if (_regrowing) return;
            _regrowing = true;
            GameStats.Hunger = Mathf.Min(1f, GameStats.Hunger + 0.30f);
            Inventory.foodTotal++;
            SetBerries(false);
            StartCoroutine(Regrow());
        }

        void SetBerries(bool on)
        {
            if (berries != null)
                for (int i = 0; i < berries.Length; i++)
                    if (berries[i] != null) berries[i].enabled = on;
            var col = GetComponent<Collider>();
            if (col != null) col.enabled = !_regrowing;
        }

        IEnumerator Regrow()
        {
            yield return new WaitForSeconds(90f);
            _regrowing = false;
            SetBerries(true);
        }
    }

    public class HerbPlant : Interactable
    {
        public Renderer[] visuals;
        private bool _taken;

        public override bool Enabled { get { return !_taken; } }
        public override string Prompt() { return _taken ? "" : "[E] Sifali otu topla"; }

        public override void Interact(PlayerController p)
        {
            if (_taken) return;
            _taken = true;
            Inventory.herb++;
            Apply(false);
            StartCoroutine(Respawn());
        }

        void Apply(bool on)
        {
            if (visuals != null)
                for (int i = 0; i < visuals.Length; i++)
                    if (visuals[i] != null) visuals[i].enabled = on;
            var col = GetComponent<Collider>();
            if (col != null) col.enabled = on;
        }

        IEnumerator Respawn()
        {
            yield return new WaitForSeconds(180f);
            _taken = false;
            Apply(true);
        }
    }

    // 3 vurusta devrilen agac: +3 odun
    public class TreeChoppable : Interactable, IHittable
    {
        public Transform visual;
        public int hitsLeft = 3;
        private bool _dead;

        public override bool Enabled { get { return !_dead; } }
        public override string Prompt() { return _dead ? "" : "[E] Agaci kes (" + hitsLeft + " vurus)"; }

        public override void Interact(PlayerController p) { Chop(); }
        public void Hit() { Chop(); }

        void Chop()
        {
            if (_dead) return;
            hitsLeft--;
            StartCoroutine(Pulse());
            if (hitsLeft <= 0)
            {
                _dead = true;
                Inventory.wood += 3;
                Debug.Log("[Tree] Devrildi! +3 wood");
                StartCoroutine(FallAndRegrow());
            }
        }

        IEnumerator Pulse()
        {
            if (visual == null) yield break;
            Vector3 b = visual.localScale;
            float t = 0f;
            while (t < 0.18f)
            {
                t += Time.deltaTime;
                float s = 1f + Mathf.Sin(t / 0.18f * Mathf.PI) * 0.06f;
                visual.localScale = new Vector3(b.x * s, b.y, b.z * s);
                yield return null;
            }
            visual.localScale = b;
        }

        IEnumerator FallAndRegrow()
        {
            if (visual != null)
            {
                Vector3 b = visual.localScale;
                Quaternion br = visual.localRotation;
                float t = 0f;
                while (t < 0.7f)
                {
                    t += Time.deltaTime;
                    float k = Mathf.SmoothStep(0f, 1f, t / 0.7f);
                    visual.localScale = Vector3.Lerp(b, b * 0.05f, k);
                    visual.localRotation = Quaternion.Euler(18f * k, br.y, 0f);
                    yield return null;
                }
                visual.localScale = b;
                visual.localRotation = br;
                visual.gameObject.SetActive(false);
            }
            yield return new WaitForSeconds(240f);
            _dead = false;
            hitsLeft = 3;
            if (visual != null) visual.gameObject.SetActive(true);
        }
    }

    // Otomatik toplanan scrap (mutant drop + yerdekiler)
    public class ScrapPickup : MonoBehaviour
    {
        private Vector3 _base;
        private float _seed;

        void Start()
        {
            _base = transform.position;
            _seed = Random.value * 10f;
        }

        void Update()
        {
            transform.position = _base + Vector3.up * (Mathf.Sin(Time.time * 2.5f + _seed) * 0.06f + 0.15f);
            transform.Rotate(Vector3.up * 60f * Time.deltaTime);
            var p = PlayerController.Instance;
            if (p == null || GameFlags.Dead) return;
            Vector3 d = p.transform.position - transform.position; d.y = 0;
            if (d.sqrMagnitude < 1.5f)
            {
                Inventory.scrap++;
                Destroy(gameObject);
            }
        }
    }
}
