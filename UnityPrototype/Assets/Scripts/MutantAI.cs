using System.Collections;
using UnityEngine;

namespace PatientZero
{
    // Mutant: kapidan dogar, once kapi ic noktasina, sonra oyuncuya yurur. 3 vurusta olur.
    public class MutantAI : MonoBehaviour, IHittable
    {
        public int hp = 3;
        public float speed = 2.3f;
        public int damage = 8;
        public float attackCd = 1.2f;

        private Vector3 _doorPoint;
        private bool _throughDoor;
        private float _atkTimer = 1f;
        private Material _mat;
        private Vector3 _baseScale;
        private float _bobSeed;

        public static int AliveCount;

        void OnEnable() { AliveCount++; }
        void OnDisable() { AliveCount--; }

        void Start()
        {
            _bobSeed = Random.value * 10f;
            _baseScale = transform.localScale;
            var r = GetComponentInChildren<MeshRenderer>();
            if (r != null)
            {
                _mat = r.material;
                _mat.SetColor("_EmissionColor", new Color(0.5f, 0.1f, 0.7f) * 0.35f);
                _mat.EnableKeyword("_EMISSION");
            }
        }

        public void Init(Vector3 doorInner) { _doorPoint = doorInner; }

        void Update()
        {
            if (GameFlags.Dead || PlayerController.Instance == null) return;
            float dt = Time.deltaTime;

            Vector3 target = _throughDoor
                ? PlayerController.Instance.transform.position
                : _doorPoint;

            Vector3 d = target - transform.position; d.y = 0f;

            if (!_throughDoor && d.sqrMagnitude < 0.4f) { _throughDoor = true; return; }

            if (d.sqrMagnitude > 0.0004f)
            {
                transform.position += d.normalized * speed * dt;
                transform.rotation = Quaternion.Slerp(transform.rotation,
                    Quaternion.LookRotation(d.normalized), 8f * dt);
            }

            // yuruyus bobbing
            Vector3 pos = transform.position;
            pos.y = 1.05f + Mathf.Sin(Time.time * 9f + _bobSeed) * 0.07f;
            transform.position = pos;

            // saldiri
            _atkTimer -= dt;
            Vector3 pd = PlayerController.Instance.transform.position - transform.position; pd.y = 0f;
            if (_throughDoor && _atkTimer <= 0f && pd.sqrMagnitude < 1.9f)
            {
                _atkTimer = attackCd;
                PlayerController.Instance.TakeDamage(damage);
                var iso = Camera.main != null ? Camera.main.GetComponent<IsoCamera>() : null;
                if (iso != null) iso.Shake(0.2f, 0.3f);
                StartCoroutine(AttackFlash());
            }
        }

        IEnumerator AttackFlash()
        {
            if (_mat == null) yield break;
            _mat.SetColor("_EmissionColor", new Color(1f, 0.15f, 0.1f) * 1.6f);
            yield return new WaitForSeconds(0.18f);
            if (_mat != null) _mat.SetColor("_EmissionColor", new Color(0.5f, 0.1f, 0.7f) * 0.35f);
        }

        public void Hit()
        {
            if (hp <= 0) return;
            hp--;
            StartCoroutine(HurtFlash());
            if (hp <= 0) Die();
        }

        IEnumerator HurtFlash()
        {
            if (_mat == null) yield break;
            _mat.SetColor("_EmissionColor", Color.white * 1.2f);
            yield return new WaitForSeconds(0.1f);
            if (_mat != null) _mat.SetColor("_EmissionColor", new Color(0.5f, 0.1f, 0.7f) * 0.35f);
        }

        void Die()
        {
            // %20 scrap drop
            if (Random.value < 0.20f)
            {
                var s = GameObject.CreatePrimitive(PrimitiveType.Cube);
                s.name = "ScrapDrop";
                s.transform.position = transform.position + Vector3.up * 0.3f;
                s.transform.localScale = new Vector3(0.32f, 0.32f, 0.32f);
                s.GetComponent<Renderer>().material.color = new Color(0.55f, 0.45f, 0.3f);
                s.AddComponent<ScrapPickup>();
            }
            Destroy(gameObject);
        }
    }

    // 30 sn'de bir kapidan mutant cikarir (oyuncu siginaktayken), ayni anda max 4.
    public class MutantSpawner : MonoBehaviour
    {
        public static MutantSpawner Instance;
        public float interval = 30f;
        public float firstDelay = 15f;
        public int cap = 4;

        private float _t;

        void Awake() { Instance = this; }
        void Start() { _t = firstDelay; }

        void Update()
        {
            if (GameFlags.Dead) return;
            var p = PlayerController.Instance;
            if (p == null) return;
            if (p.transform.position.magnitude > 14f) return; // kirsaldaysa spawn yok

            _t -= Time.deltaTime;
            if (_t <= 0f)
            {
                _t = interval;
                SpawnNow();
            }
        }

        public static void SpawnNow()
        {
            if (MutantAI.AliveCount >= (Instance != null ? Instance.cap : 4)) return;

            int[] doors = { 0, 5, 10 };
            int di = doors[Random.Range(0, doors.Length)];
            Vector3 center = ShelterBuilder.DoorCenter(di);
            Vector3 outw = ShelterBuilder.DoorOutward(di);

            var go = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            go.name = "Mutant";
            go.transform.position = center + outw * 3.2f + Vector3.up * 1.05f;
            go.transform.localScale = new Vector3(1.05f, 1.15f, 1.05f);
            var mr = go.GetComponent<MeshRenderer>();
            var m = new Material(Shader.Find("Standard"));
            m.color = new Color(0.42f, 0.16f, 0.62f);
            mr.material = m;

            // gozler
            for (int e = -1; e <= 1; e += 2)
            {
                var eye = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                Object.Destroy(eye.GetComponent<Collider>());
                eye.name = "Eye";
                eye.transform.SetParent(go.transform, false);
                eye.transform.localScale = new Vector3(0.13f, 0.13f, 0.06f);
                eye.transform.localPosition = new Vector3(e * 0.14f, 0.38f, -0.42f);
                var em = new Material(Shader.Find("Standard"));
                em.color = new Color(1f, 0.25f, 0.15f);
                em.SetColor("_EmissionColor", new Color(1f, 0.2f, 0.12f) * 2.4f);
                em.EnableKeyword("_EMISSION");
                eye.GetComponent<MeshRenderer>().material = em;
            }

            var ai = go.AddComponent<MutantAI>();
            ai.Init(center - outw * 6.5f);
            Debug.Log("[Spawner] Mutant spawn door=" + di + " alive=" + MutantAI.AliveCount);
        }
    }
}
