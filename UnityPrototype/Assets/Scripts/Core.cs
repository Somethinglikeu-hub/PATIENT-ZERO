using UnityEngine;

namespace PatientZero
{
    // Global durum bayraklari (sahne yenilenince Reset ile temizlenir)
    public static class GameFlags
    {
        public static bool Dead;
        public static bool Sleeping;
        public static bool InputBlocked
        {
            get { return Dead || Sleeping || PauseMenu.IsPaused || CraftingMenuUI.Open; }
        }
        public static void Reset() { Dead = false; Sleeping = false; }
    }

    public static class CraftingMenuUI
    {
        public static bool Open;
    }

    // Basit envanter sayaclari
    public static class Inventory
    {
        public static int wood, scrap, herb, bandage, medkit, fuelCan;
        public static int foodTotal, waterTotal;

        static string SavePath => System.IO.Path.Combine(Application.persistentDataPath, "pz_save.json");

        [System.Serializable]
        class SaveData
        {
            public int wood, scrap, herb, bandage, medkit, fuelCan, foodTotal, waterTotal;
            public string lastScene;
            public float px, py, pz;
        }

        public static void Save(string scene, Vector3 pos)
        {
            var sd = new SaveData
            {
                wood = wood, scrap = scrap, herb = herb, bandage = bandage,
                medkit = medkit, fuelCan = fuelCan, foodTotal = foodTotal, waterTotal = waterTotal,
                lastScene = scene, px = pos.x, py = pos.y, pz = pos.z
            };
            try { System.IO.File.WriteAllText(SavePath, JsonUtility.ToJson(sd)); } catch { }
        }

        public static bool TryLoad(out string scene, out Vector3 pos)
        {
            scene = null; pos = Vector3.zero;
            try
            {
                if (!System.IO.File.Exists(SavePath)) return false;
                var sd = JsonUtility.FromJson<SaveData>(System.IO.File.ReadAllText(SavePath));
                wood = sd.wood; scrap = sd.scrap; herb = sd.herb; bandage = sd.bandage;
                medkit = sd.medkit; fuelCan = sd.fuelCan; foodTotal = sd.foodTotal; waterTotal = sd.waterTotal;
                scene = sd.lastScene; pos = new Vector3(sd.px, sd.py, sd.pz);
                return true;
            }
            catch { return false; }
        }

        public static void WipeSave()
        {
            try { if (System.IO.File.Exists(SavePath)) System.IO.File.Delete(SavePath); } catch { }
        }

        public static void Reset()
        {
            wood = 0; scrap = 0; herb = 0; bandage = 0; medkit = 0; fuelCan = 0;
            foodTotal = 0; waterTotal = 0;
        }

        public static bool TryCraftBandage()
        {
            if (scrap >= 2) { scrap -= 2; bandage++; return true; }
            return false;
        }

        public static bool TryCraftMedkit()
        {
            if (bandage >= 1 && herb >= 1) { bandage--; herb--; medkit++; return true; }
            return false;
        }
    }

    // Melee/interact hedefleri icin ortak arayuz
    public interface IHittable
    {
        void Hit();
    }

    public static class Teleport
    {
        public static void To(Vector3 pos, Quaternion rot)
        {
            var p = PlayerController.Instance;
            if (p == null) return;
            var cc = p.GetComponent<CharacterController>();
            if (cc != null) cc.enabled = false;
            p.transform.SetPositionAndRotation(pos, rot);
            if (cc != null) cc.enabled = true;
            var iso = Camera.main != null ? Camera.main.GetComponent<IsoCamera>() : null;
            if (iso != null) iso.Shake(0.1f, 0.25f);
        }
    }
}
