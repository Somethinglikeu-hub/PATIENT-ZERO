using UnityEngine;

namespace PatientZero
{
    // Isometric player controller. Flat-floor arcade movement: Y locked, no gravity.
    public class PlayerController : MonoBehaviour
    {
        [Header("Movement")]
        public float moveSpeed = 6f;
        public float sprintSpeed = 10f;
        public float rotationSpeed = 12f;
        public float groundY = 1.3f; // OBJ pivot center, scaled 2.6 => half-height 1.3

        [Header("Phase")]
        public float speedMultiplier = 1f; // mutant fazinda 0.55

        [Header("Dodge")]
        public float dodgeMultiplier = 3f;
        public float dodgeDuration = 0.25f;
        public float dodgeCooldown = 1f;
        public float dodgeCost = 25f;

        [Header("Stamina")]
        public float maxStamina = 100f;
        public float sprintCost = 20f;
        public float staminaRegen = 15f;

        [Header("Health")]
        public int maxHealth = 100;
        public int health = 100;

        private CharacterController _cc;
        private Animator _animator;

        private float _stamina;
        private bool _dodging;
        private float _dodgeTimer;
        private float _dodgeCooldownTimer;
        private Vector3 _lastMoveDir = new Vector3(-0.7071f, 0f, -0.7071f);

        public float Stamina01 => _stamina / maxStamina;
        public float Health01 => (float)health / maxHealth;

        public static PlayerController Instance;

        void Awake()
        {
            Instance = this;
            _cc = GetComponent<CharacterController>();
            _animator = GetComponentInChildren<Animator>();
            _stamina = maxStamina;
            health = maxHealth;
        }

        void Update()
        {
            if (GameFlags.InputBlocked || GameFlags.Dead) return; // pause/craft/olum/sleep: input kapali
            if (_dodgeCooldownTimer > 0) _dodgeCooldownTimer -= Time.deltaTime;
            if (_dodging)
            {
                _dodgeTimer -= Time.deltaTime;
                if (_dodgeTimer <= 0) _dodging = false;
            }

            Vector2 input = new Vector2(
                (Input.GetKey(KeyCode.D) ? 1f : 0f) - (Input.GetKey(KeyCode.A) ? 1f : 0f),
                (Input.GetKey(KeyCode.W) ? 1f : 0f) - (Input.GetKey(KeyCode.S) ? 1f : 0f)
            );
            if (input.sqrMagnitude > 1f) input.Normalize();

            // Fixed isometric basis matching camera at player+offset(+6,+6):
            // W pushes away from camera on screen => world (-,-)
            Vector3 fwd = new Vector3(-0.7071f, 0f, -0.7071f);  // W = screen up
            Vector3 right = new Vector3(0.7071f, 0f, -0.7071f); // D = screen right
            Vector3 worldDir = right * input.x + fwd * input.y;
            if (worldDir.sqrMagnitude > 1f) worldDir.Normalize();

            bool sprinting = Input.GetKey(KeyCode.LeftShift) && worldDir.sqrMagnitude > 0.01f && _stamina > 0;

            if (sprinting) _stamina -= sprintCost * Time.deltaTime;
            else _stamina += staminaRegen * Time.deltaTime;
            _stamina = Mathf.Clamp(_stamina, 0f, maxStamina);

            float speed = (sprinting ? sprintSpeed : moveSpeed) * speedMultiplier;

            if (!_dodging && _dodgeCooldownTimer <= 0 && Input.GetKeyDown(KeyCode.Space)
                && _stamina >= dodgeCost && worldDir.sqrMagnitude > 0.01f)
            {
                _dodging = true;
                _dodgeTimer = dodgeDuration;
                var cam = Camera.main;
                if (cam != null)
                {
                    var iso = cam.GetComponent<PatientZero.IsoCamera>();
                    if (iso != null) iso.Shake(0.12f, 0.3f);
                }
                _dodgeCooldownTimer = dodgeCooldown + dodgeDuration;
                _lastMoveDir = worldDir.normalized;
                _stamina -= dodgeCost;
            }

            Vector3 motion;
            if (_dodging) motion = _lastMoveDir * (moveSpeed * dodgeMultiplier * Time.deltaTime);
            else if (worldDir.sqrMagnitude > 0.001f) { motion = worldDir * (speed * Time.deltaTime); _lastMoveDir = worldDir.normalized; }
            else motion = Vector3.zero;

            if (motion.sqrMagnitude > 0f) _cc.Move(motion);

            Vector3 p = transform.position;
            p.y = groundY;
            transform.position = p;

            if (motion.sqrMagnitude > 0f)
            {
                Quaternion targetRot = Quaternion.LookRotation(_lastMoveDir);
                transform.rotation = Quaternion.Slerp(transform.rotation, targetRot, rotationSpeed * Time.deltaTime);
            }

            if (_animator != null && Time.deltaTime > 0f)
            {
                float speed01 = Mathf.Clamp01(motion.magnitude / Time.deltaTime / moveSpeed);
                _animator.SetFloat("MoveX", speed01, 0.1f, Time.deltaTime);
            }
        }

        public void TakeDamage(int amount)
        {
            health = Mathf.Max(0, health - amount);
        }

        public void Heal(int amount)
        {
            health = Mathf.Min(maxHealth, health + amount);
        }
    }
}
