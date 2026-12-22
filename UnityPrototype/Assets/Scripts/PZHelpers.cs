using System.Collections.Generic;
using UnityEngine;

namespace PatientZero
{
    /// Yangin isigi flicker - helikopter enkazi
    public class PZFireFlicker : MonoBehaviour
    {
        public Light lightRef;
        private float _t;

        void Update()
        {
            if (lightRef == null) return;
            _t += Time.deltaTime * 9f;
            lightRef.intensity = 1.6f + Mathf.PerlinNoise(_t, 3.7f) * 1.4f;
        }
    }

    /// Odun/besin/su toplama hedefi. Sol tik veya E ile hasar ver.
    public class PZHarvestable : MonoBehaviour
    {
        internal static readonly HashSet<PZHarvestable> Active = new HashSet<PZHarvestable>();
        void OnEnable() { Active.Add(this); }
        void OnDisable() { Active.Remove(this); }

        public enum ResType { Wood, Food, Water }
        public ResType resourceType;
        public int hitsLeft = 3;

        public bool Hit()
        {
            if (resourceType == ResType.Water) return true; // sonsuz su
            hitsLeft--;
            return hitsLeft <= 0;
        }

        public int Yield()
        {
            switch (resourceType)
            {
                case ResType.Wood: return 3;
                case ResType.Food: return 1;
                case ResType.Water: return 1;
                default: return 1;
            }
        }
    }

    /// Siginaga donus portalı
    public class PZExitPortal : MonoBehaviour
    {
        internal static readonly HashSet<PZExitPortal> Active = new HashSet<PZExitPortal>();
        void OnEnable() { Active.Add(this); }
        void OnDisable() { Active.Remove(this); }

    }
}
