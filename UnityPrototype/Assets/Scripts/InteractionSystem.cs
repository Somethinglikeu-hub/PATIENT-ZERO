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
            Collider[] cols = Physics.OverlapSphere(origin, range, ~0, QueryTriggerInteraction.Collide);
            for (int i = 0; i < cols.Length; i++)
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
