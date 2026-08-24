using UnityEngine;

namespace PatientZero
{
    // Classic isometric follow camera: 45 deg yaw, ~35.264 pitch (atan(1/sqrt2)), orthographic.
    public class IsoCamera : MonoBehaviour
    {
        public Transform target;
        public float orthoSize = 10f;
        public float followSpeed = 10f;
        public Vector3 offset = new Vector3(6f, 18f, 6f); // true iso

        // --- Screen shake (horror: raid, generator rumble, mutant roars) ---
        [HideInInspector] public float shakeAmount;
        [HideInInspector] public float shakeDuration;
        private float _shakeTimer;

        /// <summary>Trigger camera shake. intensity in degrees-ish, duration seconds.</summary>
        public void Shake(float intensity, float duration)
        {
            shakeAmount = Mathf.Max(shakeAmount, intensity);
            _shakeTimer = Mathf.Max(_shakeTimer, duration);
        }

        private Vector3 _noiseSeed;

        void Start()
        {
            var cam = GetComponent<Camera>();
            if (cam != null) cam.orthographic = true;
            transform.position = target.position + offset;
            // Always look exactly at the target: derive rotation from the offset itself.
            transform.rotation = Quaternion.LookRotation(-offset.normalized, Vector3.up);
        }

        private float _logTimer;
        void LateUpdate()
        {
            _logTimer += Time.deltaTime;
            if (_logTimer > 30f) { _logTimer = 0; Debug.Log($"[IsoCamera] pos={transform.position} targetPos={target.position}"); }
            if (target == null)
            {
                Debug.Log("[IsoCamera] target NULL!");
                return;
            }
            Vector3 desired = target.position + offset;
            transform.position = Vector3.Lerp(transform.position, desired, followSpeed * Time.deltaTime);

            // screen shake (Perlin noise, decays over ~0.5s)
            if (_shakeTimer > 0f)
            {
                _shakeTimer -= Time.deltaTime;
                float k = Mathf.Clamp01(_shakeTimer / 0.5f) * shakeAmount;
                _noiseSeed += new Vector3(Time.time * 9f, Time.time * 11f, Time.time * 7f);
                Vector3 n = new Vector3(
                    Mathf.PerlinNoise(_noiseSeed.x, 0.5f) - 0.5f,
                    (Mathf.PerlinNoise(0.5f, _noiseSeed.y) - 0.5f) * 0.4f,
                    Mathf.PerlinNoise(_noiseSeed.z, 1.5f) - 0.5f);
                transform.position += n * k;
                if (_shakeTimer <= 0f) shakeAmount = 0f;
            }
        }
    }
}
