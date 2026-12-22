using UnityEngine;

namespace PatientZero
{
    /// Oyuncunun yakinindaki harvestable/portal hedefini bulur, E ile etkilesim saglar.
    public class PZInteractor : MonoBehaviour
    {
        public float range = 2.5f;
        private PZHarvestable _target;
        private GameObject _portal;
        private float _hitCd;
        private GUIStyle _promptStyle;

        void InitPrompt()
        {
            _promptStyle = new GUIStyle(GUI.skin.label);
            _promptStyle.fontSize = 17;
            _promptStyle.alignment = TextAnchor.MiddleCenter;
            _promptStyle.normal.textColor = new Color(1f, 0.85f, 0.55f);
        }

        void Update()
        {
            if (GameFlags.InputBlocked) return;
            _hitCd -= Time.deltaTime;

            // en yakin harvestable
            _target = null; _portal = null;
            Vector3 origin = transform.position;
            float best = range * range;
            foreach (var h in PZHarvestable.Active)
            {
                float d = (h.transform.position - origin).sqrMagnitude;
                if (d < best) { best = d; _target = h; _portal = null; }
            }
            foreach (var p in PZExitPortal.Active)
            {
                float d = (p.transform.position - origin).sqrMagnitude;
                if (d < best) { best = d; _portal = p.gameObject; _target = null; }
            }

            if (Input.GetKeyDown(KeyCode.E) && _hitCd <= 0f)
            {
                if (_portal != null)
                {
                    GoShelter();
                }
                else if (_target != null)
                {
                    Harvest(_target);
                    _hitCd = 0.4f;
                }
            }
        }

        void Harvest(PZHarvestable h)
        {
            bool consumed = h.Hit();
            Inventory.wood += h.resourceType == PZHarvestable.ResType.Wood ? 3 : 0;
            Inventory.foodTotal += h.resourceType == PZHarvestable.ResType.Food ? 1 : 0;
            Inventory.waterTotal += h.resourceType == PZHarvestable.ResType.Water ? 1 : 0;
            Inventory.Save(UnityEngine.SceneManagement.SceneManager.GetActiveScene().name, transform.position);
            if (consumed && h.resourceType != PZHarvestable.ResType.Water)
                Destroy(h.gameObject);
        }

        void GoShelter()
        {
            Inventory.Save("Shelter", transform.position);
            UnityEngine.SceneManagement.SceneManager.LoadScene("Shelter");
        }

        void OnGUI()
        {
            if (GameFlags.InputBlocked) return;
            if (_promptStyle == null) InitPrompt();
            string msg = null;
            if (_portal != null) msg = "[E] Return to Shelter";
            else if (_target != null)
            {
                switch (_target.resourceType)
                {
                    case PZHarvestable.ResType.Wood: msg = "[E] Chop Tree (+3 Wood)"; break;
                    case PZHarvestable.ResType.Food: msg = "[E] Gather Berries (+1 Food)"; break;
                    case PZHarvestable.ResType.Water: msg = "[E] Drink Water (+1 Water)"; break;
                }
            }
            if (msg != null)
            {
                var r = new Rect(0, Screen.height * 0.72f, Screen.width, 30);
                GUI.Label(r, msg, _promptStyle);
            }
        }
    }
}
