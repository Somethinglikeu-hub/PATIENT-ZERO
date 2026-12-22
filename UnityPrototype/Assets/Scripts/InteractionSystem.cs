using UnityEngine;

namespace PatientZero
{
    // Oyuncuda calisir: en yakin Interactable'i bulur, prompt'u HUD'a verir, E ile tetikler.
    public class InteractionSystem : MonoBehaviour
    {
        public static InteractionSystem Instance;
        public static Interactable Current;
        public float range = 2.9f;

        private PlayerController _p;
        private Collider[] _nearby = new Collider[32];

        void Awake()
        {
            Instance = this;
            _p = GetComponent<PlayerController>();
        }

        void Update()
        {
            Current = null;
            if (GameFlags.InputBlocked || GameFlags.Dead || _p == null) return;

            float best = range;
            Vector3 origin = transform.position + Vector3.up * 0.9f;
            int count;
            // A full buffer can omit the closest collider. Grow only in dense areas.
            while ((count = Physics.OverlapSphereNonAlloc(origin, range, _nearby, ~0,
                         QueryTriggerInteraction.Collide)) == _nearby.Length)
                System.Array.Resize(ref _nearby, _nearby.Length * 2);
            var cols = _nearby;
            for (int i = 0; i < count; i++)
            {
                var it = cols[i].GetComponentInParent<Interactable>();
                if (it == null || !it.enabled || !it.Enabled || !it.gameObject.activeInHierarchy) continue;

                float d;
                if (cols[i].isTrigger) d = Vector3.Distance(cols[i].bounds.center, origin);
                else
                {
                    Vector3 cp = cols[i].ClosestPoint(origin);
                    d = Vector3.Distance(cp, origin);
                }
                if (d < best) { best = d; Current = it; }
            }

            if (Current != null && Input.GetKeyDown(KeyCode.E))
                Current.Interact(_p);
        }
    }
}
