using UnityEngine;

namespace PatientZero
{
    // Sol tik melee: 2.2m koni, 0.5sn cooldown. Mutant ve agac vurur.
    public class MeleeCombat : MonoBehaviour
    {
        public float cooldown = 0.5f;
        public float range = 2.2f;
        public float halfAngleDeg = 45f;

        private float _cd;
        private PlayerController _p;
        private readonly System.Collections.Generic.HashSet<IHittable> _hitThisSwing =
            new System.Collections.Generic.HashSet<IHittable>();
        private Collider[] _nearby = new Collider[32];

        void Awake() { _p = GetComponent<PlayerController>(); }

        void Update()
        {
            _cd -= Time.deltaTime;
            if (GameFlags.InputBlocked || GameFlags.Dead) return;
            if (Input.GetMouseButtonDown(0) && _cd <= 0f)
            {
                _cd = cooldown;
                Swing();
            }
        }

        void Swing()
        {
            SwingFx();
            var iso = Camera.main != null ? Camera.main.GetComponent<IsoCamera>() : null;
            if (iso != null) iso.Shake(0.05f, 0.12f);

            Vector3 fwd = _p.transform.forward; fwd.y = 0f; fwd.Normalize();
            Vector3 origin = transform.position + Vector3.up * 1.0f;
            _hitThisSwing.Clear();
            int count;
            while ((count = Physics.OverlapSphereNonAlloc(origin, range, _nearby, ~0,
                         QueryTriggerInteraction.Collide)) == _nearby.Length)
                System.Array.Resize(ref _nearby, _nearby.Length * 2);
            var cols = _nearby;
            for (int i = 0; i < count; i++)
            {
                var h = cols[i].GetComponentInParent<IHittable>();
                if (h == null) continue;
                if (cols[i].transform.root == transform.root) continue;

                Vector3 dir = cols[i].bounds.center - origin; dir.y = 0f;
                float dist = dir.magnitude;
                if (dist > range + 0.4f) continue;
                if (dir.sqrMagnitude > 0.001f)
                {
                    float ang = Vector3.Angle(fwd, dir.normalized);
                    if (ang > halfAngleDeg) continue;
                }
                if (_hitThisSwing.Add(h)) h.Hit();
            }
        }

        void SwingFx()
        {
            var quad = GameObject.CreatePrimitive(PrimitiveType.Quad);
            Object.Destroy(quad.GetComponent<Collider>());
            Vector3 fwd = _p.transform.forward; fwd.y = 0f; fwd.Normalize();
            quad.transform.position = transform.position + fwd * 1.15f + Vector3.up * 1.05f;
            quad.transform.rotation = Quaternion.LookRotation(-fwd) * Quaternion.Euler(0f, 90f, 25f);
            quad.transform.localScale = new Vector3(1.9f, 0.55f, 1f);
            var mr = quad.GetComponent<MeshRenderer>();
            var m = new Material(Shader.Find("Standard"));
            m.color = new Color(1f, 0.95f, 0.8f, 0.65f);
            m.SetFloat("_Mode", 3f);
            m.SetInt("_SrcBlend", (int)UnityEngine.Rendering.BlendMode.SrcAlpha);
            m.SetInt("_DstBlend", (int)UnityEngine.Rendering.BlendMode.OneMinusSrcAlpha);
            m.EnableKeyword("_ALPHABLEND_ON");
            m.renderQueue = 3000;
            mr.sharedMaterial = m;
            quad.AddComponent<FxFlash>().Init(m);
            Object.Destroy(quad, 0.14f);
        }
    }

    // Kisa omurlu efekt objesi: alpha soldurur
    public class FxFlash : MonoBehaviour
    {
        private Material _m;
        private float _t;

        public void Init(Material material) { _m = material; }
        void OnDestroy() { if (_m != null) Destroy(_m); }
        void Update()
        {
            _t += Time.deltaTime;
            if (_m != null)
            {
                float a = Mathf.Clamp01(1f - _t / 0.14f) * 0.65f;
                _m.color = new Color(_m.color.r, _m.color.g, _m.color.b, a);
            }
        }
    }
}
