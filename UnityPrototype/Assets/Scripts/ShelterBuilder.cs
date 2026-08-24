using UnityEngine;

namespace PatientZero
{
    // Builds the circular Shelter -1 at runtime: floor, walls, main core, props.
    public class ShelterBuilder : MonoBehaviour
    {
        public Material wallMat, floorMat, propMat;
        public int segments = 16;
        public float radius = 9f;
        public float wallHeight = 2.5f;

        // ---- Gece maratonu statikleri ----
        public static int LastUsedDoor = 0;

        public static Vector3 DoorCenter(int i)
        {
            float a = i * Mathf.PI * 2f / 16f + Mathf.PI / 16f;
            return new Vector3(Mathf.Cos(a) * 9f, 0f, Mathf.Sin(a) * 9f);
        }
        public static Vector3 DoorOutward(int i) { return DoorCenter(i).normalized; }
        public static Vector3 DoorInner(int i) { return DoorCenter(i) - DoorOutward(i) * 6.5f; }

        void Start()
        {
            Debug.Log("[ShelterBuilder] Start() running");
            BuildFloor();
            BuildWalls();
            BuildMainCore();
            BuildProps();
            BuildFurniture();
            Debug.Log("[ShelterBuilder] done. children=" + transform.childCount);
        }

        void BuildFloor()
        {
            var floor = GameObject.CreatePrimitive(PrimitiveType.Cube);
            floor.name = "Floor";
            floor.transform.localScale = new Vector3(radius * 2f, 0.4f, radius * 2f);
            floor.transform.position = new Vector3(0f, -0.2f, 0f); // top surface at y=0
            var frend = floor.GetComponent<Renderer>();
            if (floorTexture != null)
            {
                var fmat = new Material(Shader.Find("Standard"));
                fmat.mainTexture = floorTexture;
                fmat.mainTextureScale = new Vector3(1f, 1f, 1f);
                frend.material = fmat;
            }
            else if (floorMat != null) frend.material = floorMat;
        }

        void BuildWalls()
        {
            var parent = new GameObject("OuterWalls").transform;
            parent.SetParent(transform);

            // 3 symmetric doors at 0°, 120°, 240° - each door spans one segment
            int[] doorSegments = { 0, 5, 10 };

            for (int i = 0; i < segments; i++)
            {
                bool isDoor = System.Array.Exists(doorSegments, d => d == i);
                if (isDoor)
                {
                    // Build door frame: two side posts + top lintel
                    float a = i * Mathf.PI * 2f / segments + Mathf.PI / segments;
                    Vector3 center = new Vector3(Mathf.Cos(a) * radius, 0, Mathf.Sin(a) * radius);
                    Vector3 dirTangent = new Vector3(-Mathf.Sin(a), 0, Mathf.Cos(a));

                    // left post
                    var postL = GameObject.CreatePrimitive(PrimitiveType.Cube);
                    postL.name = "DoorPost_L_" + i;
                    postL.transform.SetParent(parent);
                    postL.transform.localScale = new Vector3(0.6f, wallHeight, 0.8f);
                    postL.transform.position = center - dirTangent * 1.2f + Vector3.up * (wallHeight / 2f);
                    postL.transform.rotation = Quaternion.LookRotation(-center.normalized);
                    if (wallMat != null) postL.GetComponent<Renderer>().material = wallMat;

                    // right post
                    var postR = GameObject.CreatePrimitive(PrimitiveType.Cube);
                    postR.name = "DoorPost_R_" + i;
                    postR.transform.SetParent(parent);
                    postR.transform.localScale = new Vector3(0.6f, wallHeight, 0.8f);
                    postR.transform.position = center + dirTangent * 1.2f + Vector3.up * (wallHeight / 2f);
                    postR.transform.rotation = Quaternion.LookRotation(-center.normalized);
                    if (wallMat != null) postR.GetComponent<Renderer>().material = wallMat;

                    // top lintel
                    var lintel = GameObject.CreatePrimitive(PrimitiveType.Cube);
                    lintel.name = "DoorLintel_" + i;
                    lintel.transform.SetParent(parent);
                    lintel.transform.localScale = new Vector3(2.4f + 0.6f, 0.7f, 0.8f);
                    lintel.transform.position = center + Vector3.up * (wallHeight - 0.35f);
                    lintel.transform.rotation = Quaternion.LookRotation(-center.normalized);
                    if (wallMat != null) lintel.GetComponent<Renderer>().material = wallMat;

                    // kapi etkilesimi: kirsala cikis noktasi
                    var dx = new GameObject("DoorExit_" + i);
                    dx.transform.position = center;
                    var dxc = dx.AddComponent<SphereCollider>();
                    dxc.isTrigger = true; dxc.radius = 1.7f; dxc.center = new Vector3(0f, 1.2f, 0f);
                    var de = dx.AddComponent<DoorExit>();
                    de.doorIndex = i;

                    continue; // skip normal wall for door segments
                }

                float a0 = i * Mathf.PI * 2f / segments;
                float a1 = (i + 1) * Mathf.PI * 2f / segments;
                Vector3 p0 = new Vector3(Mathf.Cos(a0) * radius, 0, Mathf.Sin(a0) * radius);
                Vector3 p1 = new Vector3(Mathf.Cos(a1) * radius, 0, Mathf.Sin(a1) * radius);
                float len = Vector3.Distance(p0, p1) + 0.1f;
                Vector3 mid = (p0 + p1) / 2f;

                var seg = GameObject.CreatePrimitive(PrimitiveType.Cube);
                seg.name = "Wall_" + i;
                seg.transform.SetParent(parent);
                seg.transform.localScale = new Vector3(len, wallHeight, 0.6f);
                seg.transform.position = mid + Vector3.up * (wallHeight / 2f);
                Vector3 dir = (p1 - p0).normalized;
                seg.transform.rotation = Quaternion.FromToRotation(Vector3.right, dir);
                var wrend = seg.GetComponent<Renderer>();
                if (wallTexture != null)
                {
                    var wmat = new Material(Shader.Find("Standard"));
                    wmat.mainTexture = wallTexture;
                    wmat.mainTextureScale = new Vector3(len / 6f, 1f, 1f);
                    wrend.material = wmat;
                }
                else if (wallMat != null) wrend.material = wallMat;
            }
        }

        public GameObject coreMesh; // assigned by SceneBootstrap from core_t2.glb
        public Texture2D coreTexture; // graded PNG
        public Texture2D floorTexture; // FLUX floor texture
        public Texture2D wallTexture; // FLUX wall texture

        void BuildMainCore()
        {
            var core = new GameObject("MainCore");
            core.transform.position = Vector3.zero;

            // --- Metalik gövde silindiri ---
            var body = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            body.name = "EngineBody";
            body.transform.SetParent(core.transform, false);
            body.transform.localScale = new Vector3(2.2f, 1.4f, 2.2f); // çap 4.4, yükseklik 2.8
            body.transform.localPosition = new Vector3(0f, 1.4f, 0f);
            var bodyRend = body.GetComponent<Renderer>();
            var bodyMat = new Material(Shader.Find("Standard") ?? Shader.Find("Legacy Shaders/Diffuse"));
            bodyMat.color = new Color(0.28f, 0.27f, 0.26f);
            bodyMat.SetFloat("_Metallic", 0.9f);
            bodyMat.SetFloat("_Glossiness", 0.45f);
            bodyRend.material = bodyMat;

            // --- Üst kapak (daha koyu) ---
            var cap = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            cap.name = "EngineCap";
            cap.transform.SetParent(core.transform, false);
            cap.transform.localScale = new Vector3(1.6f, 0.35f, 1.6f);
            cap.transform.localPosition = new Vector3(0f, 2.45f, 0f);
            var capRend = cap.GetComponent<Renderer>();
            var capMat = new Material(bodyRend.material.shader);
            capMat.color = new Color(0.18f, 0.17f, 0.17f);
            capMat.SetFloat("_Metallic", 0.95f);
            capMat.SetFloat("_Glossiness", 0.55f);
            capRend.material = capMat;

            // --- Amber enerji çekirdeği (emissive halka, gövde ortasında) ---
            var coreRing = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            coreRing.name = "EnergyCore";
            coreRing.transform.SetParent(core.transform, false);
            coreRing.transform.localScale = new Vector3(2.35f, 0.5f, 2.35f);
            coreRing.transform.localPosition = new Vector3(0f, 1.55f, 0f);
            var ringRend = coreRing.GetComponent<Renderer>();
            var ringMat = new Material(Shader.Find("Standard") ?? Shader.Find("Legacy Shaders/Diffuse"));
            ringMat.color = new Color(1f, 0.55f, 0.1f);
            ringMat.SetColor("_EmissionColor", new Color(1f, 0.5f, 0.08f) * 2.2f);
            ringMat.EnableKeyword("_EMISSION");
            ringRend.material = ringMat;
            SurvivalManager.RingMaterial = ringMat; // yakit ile sönümleme

            // --- Taban plakası ---
            var basePlate = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            basePlate.name = "EngineBase";
            basePlate.transform.SetParent(core.transform, false);
            basePlate.transform.localScale = new Vector3(3.2f, 0.25f, 3.2f);
            basePlate.transform.localPosition = new Vector3(0f, 0.125f, 0f);
            var baseRend = basePlate.GetComponent<Renderer>();
            var baseMat = new Material(bodyRend.material.shader);
            baseMat.color = new Color(0.15f, 0.14f, 0.14f);
            baseMat.SetFloat("_Metallic", 0.8f);
            baseMat.SetFloat("_Glossiness", 0.3f);
            baseRend.material = baseMat;

            // --- Yan borular (4 adet, çapraz) ---
            for (int i = 0; i < 4; i++)
            {
                float a = i * Mathf.PI / 2f + Mathf.PI / 4f;
                var pipe = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                pipe.name = "Pipe_" + i;
                pipe.transform.SetParent(core.transform, false);
                pipe.transform.localScale = new Vector3(0.18f, 0.9f, 0.18f);
                Vector3 dir = new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a));
                pipe.transform.localPosition = dir * 1.55f + new Vector3(0f, 0.9f, 0f);
                pipe.transform.rotation = Quaternion.AngleAxis(20f, Vector3.Cross(Vector3.up, dir));
                var pipeRend = pipe.GetComponent<Renderer>();
                pipeRend.material = capMat;
            }

            // Collider
            var cc = core.AddComponent<CapsuleCollider>();
            cc.height = 3.2f; cc.radius = 1.6f; cc.center = new Vector3(0f, 1.6f, 0f);

            // yakit istasyonu etkilesimi
            core.AddComponent<EngineCoreStation>();

            // Işıklar: amber ana + hafif turuncu alt dolgu
            var lightGo = new GameObject("CoreLight");
            lightGo.transform.position = new Vector3(0f, 2.2f, 0f);
            var l = lightGo.AddComponent<Light>();
            l.type = LightType.Point; l.color = new Color(1f, 0.6f, 0.25f);
            l.range = 12f; l.intensity = 2.8f;
            lightGo.transform.SetParent(core.transform, true);
            SurvivalManager.CoreLightRef = l;

            Debug.Log("[Core] procedural metallic engine built");
        }

        Material MakeMat(Color c, float metallic = 0f, float gloss = 0.5f)
        {
            var m = new Material(Shader.Find("Standard") ?? Shader.Find("Legacy Shaders/Diffuse"));
            m.color = c;
            if (metallic > 0f)
            {
                m.SetFloat("_Metallic", metallic);
                m.SetFloat("_Glossiness", gloss);
            }
            return m;
        }

        void BuildFurniture()
        {
            // ---- CRAFTING TABLE (duvar kenarı, sol taraf) ----
            var craft = new GameObject("CraftingTable");
            craft.transform.position = new Vector3(-5.5f, 0f, 1.5f);
            craft.transform.rotation = Quaternion.Euler(0f, 90f, 0f);

            // masa ayakları (4)
            var woodMat = MakeMat(new Color(0.45f, 0.30f, 0.16f), 0.05f, 0.3f);
            var metalMat = MakeMat(new Color(0.30f, 0.29f, 0.28f), 0.85f, 0.4f);
            foreach (var off in new Vector3[] { new Vector3(-0.7f, 0, -0.4f), new Vector3(0.7f, 0, -0.4f),
                                               new Vector3(-0.7f, 0, 0.4f), new Vector3(0.7f, 0, 0.4f) })
            {
                var leg = GameObject.CreatePrimitive(PrimitiveType.Cube);
                leg.name = "TableLeg";
                leg.transform.SetParent(craft.transform, false);
                leg.transform.localScale = new Vector3(0.1f, 0.9f, 0.1f);
                leg.transform.localPosition = off + new Vector3(0f, 0.45f, 0f);
                leg.GetComponent<Renderer>().material = metalMat;
            }
            // masa üstü (ahşap)
            var top = GameObject.CreatePrimitive(PrimitiveType.Cube);
            top.name = "TableTop";
            top.transform.SetParent(craft.transform, false);
            top.transform.localScale = new Vector3(1.8f, 0.08f, 1.0f);
            top.transform.localPosition = new Vector3(0f, 0.94f, 0f);
            top.GetComponent<Renderer>().material = woodMat;
            // üstünde küçük alet kutusu + testere
            var toolbox = GameObject.CreatePrimitive(PrimitiveType.Cube);
            toolbox.name = "Toolbox";
            toolbox.transform.SetParent(craft.transform, false);
            toolbox.transform.localScale = new Vector3(0.35f, 0.2f, 0.25f);
            toolbox.transform.localPosition = new Vector3(-0.5f, 1.08f, 0f);
            toolbox.GetComponent<Renderer>().material = MakeMat(new Color(0.7f, 0.25f, 0.1f), 0.3f, 0.4f);
            var saw = GameObject.CreatePrimitive(PrimitiveType.Cube);
            saw.name = "SawBlade";
            saw.transform.SetParent(craft.transform, false);
            saw.transform.localScale = new Vector3(0.5f, 0.03f, 0.12f);
            saw.transform.localPosition = new Vector3(0.4f, 1.0f, 0.1f);
            saw.transform.localRotation = Quaternion.Euler(0f, 15f, 0f);
            saw.GetComponent<Renderer>().material = metalMat;
            // duvar alet panosu
            var pegboard = GameObject.CreatePrimitive(PrimitiveType.Cube);
            pegboard.name = "Pegboard";
            pegboard.transform.SetParent(craft.transform, false);
            pegboard.transform.localScale = new Vector3(1.6f, 0.9f, 0.05f);
            pegboard.transform.localPosition = new Vector3(0f, 1.9f, -0.45f);
            pegboard.GetComponent<Renderer>().material = MakeMat(new Color(0.55f, 0.42f, 0.25f), 0f, 0.2f);
            craft.AddComponent<CraftStation>(); // uretim menusu

            // ---- YATAK (duvar kenarı, sağ taraf) ----
            var bed = new GameObject("Bed");
            bed.transform.position = new Vector3(5.5f, 0f, 1.5f);
            bed.transform.rotation = Quaternion.Euler(0f, -90f, 0f);

            // yatak çerçevesi (metal)
            var frame = GameObject.CreatePrimitive(PrimitiveType.Cube);
            frame.name = "BedFrame";
            frame.transform.SetParent(bed.transform, false);
            frame.transform.localScale = new Vector3(1.0f, 0.35f, 2.1f);
            frame.transform.localPosition = new Vector3(0f, 0.25f, 0f);
            frame.GetComponent<Renderer>().material = metalMat;
            // şilte
            var mattress = GameObject.CreatePrimitive(PrimitiveType.Cube);
            mattress.name = "Mattress";
            mattress.transform.SetParent(bed.transform, false);
            mattress.transform.localScale = new Vector3(0.9f, 0.18f, 2.0f);
            mattress.transform.localPosition = new Vector3(0f, 0.52f, 0f);
            mattress.GetComponent<Renderer>().material = MakeMat(new Color(0.6f, 0.58f, 0.52f), 0f, 0.1f);
            // yastık
            var pillow = GameObject.CreatePrimitive(PrimitiveType.Cube);
            pillow.name = "Pillow";
            pillow.transform.SetParent(bed.transform, false);
            pillow.transform.localScale = new Vector3(0.7f, 0.12f, 0.4f);
            pillow.transform.localPosition = new Vector3(0f, 0.65f, -0.75f);
            pillow.GetComponent<Renderer>().material = MakeMat(new Color(0.75f, 0.73f, 0.68f), 0f, 0.05f);
            // battaniye (koyu yeşil, asker yatağı)
            var blanket = GameObject.CreatePrimitive(PrimitiveType.Cube);
            blanket.name = "Blanket";
            blanket.transform.SetParent(bed.transform, false);
            blanket.transform.localScale = new Vector3(0.95f, 0.06f, 1.2f);
            blanket.transform.localPosition = new Vector3(0f, 0.63f, 0.35f);
            blanket.GetComponent<Renderer>().material = MakeMat(new Color(0.25f, 0.35f, 0.25f), 0f, 0.05f);
            // başucu duvar panosu (enjeksiyon istasyonu bağlantısı hissi)
            var headboard = GameObject.CreatePrimitive(PrimitiveType.Cube);
            headboard.name = "Headboard";
            headboard.transform.SetParent(bed.transform, false);
            headboard.transform.localScale = new Vector3(1.0f, 0.7f, 0.08f);
            headboard.transform.localPosition = new Vector3(0f, 0.8f, -1.05f);
            headboard.GetComponent<Renderer>().material = metalMat;
            bed.AddComponent<BedStation>(); // uyuma + HP yenileme

            // ---- ENJEKSİYON MAKİNESİ (yatağın yanında - GDD: yatmadan önce enjeksiyon) ----
            var inj = new GameObject("InjectionMachine");
            inj.transform.position = new Vector3(5.5f, 0f, -1.2f);

            // ana gövde (dikey kapsül)
            var body = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            body.name = "InjBody";
            body.transform.SetParent(inj.transform, false);
            body.transform.localScale = new Vector3(0.7f, 1.1f, 0.7f);
            body.transform.localPosition = new Vector3(0f, 1.1f, 0f);
            var injBodyMat = MakeMat(new Color(0.85f, 0.86f, 0.88f), 0.6f, 0.6f);
            body.GetComponent<Renderer>().material = injBodyMat;
            // yeşil sıvı tankı (emissive)
            var tank = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            tank.name = "InjTank";
            tank.transform.SetParent(inj.transform, false);
            tank.transform.localScale = new Vector3(0.45f, 0.5f, 0.45f);
            tank.transform.localPosition = new Vector3(0f, 2.1f, 0f);
            var tankMat = new Material(Shader.Find("Standard") ?? Shader.Find("Legacy Shaders/Diffuse"));
            tankMat.color = new Color(0.2f, 0.9f, 0.4f);
            tankMat.SetColor("_EmissionColor", new Color(0.15f, 0.8f, 0.35f) * 1.8f);
            tankMat.EnableKeyword("_EMISSION");
            tank.GetComponent<Renderer>().material = tankMat;
            // taban
            var injBase = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            injBase.name = "InjBase";
            injBase.transform.SetParent(inj.transform, false);
            injBase.transform.localScale = new Vector3(1.0f, 0.15f, 1.0f);
            injBase.transform.localPosition = new Vector3(0f, 0.075f, 0f);
            injBase.GetComponent<Renderer>().material = metalMat;
            // enjeksiyon kolu (yandan)
            var arm = GameObject.CreatePrimitive(PrimitiveType.Cube);
            arm.name = "InjArm";
            arm.transform.SetParent(inj.transform, false);
            arm.transform.localScale = new Vector3(0.6f, 0.08f, 0.08f);
            arm.transform.localPosition = new Vector3(0.5f, 1.5f, 0f);
            arm.GetComponent<Renderer>().material = metalMat;
            // iğne başlığı
            var needle = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            needle.name = "Needle";
            needle.transform.SetParent(inj.transform, false);
            needle.transform.localScale = new Vector3(0.06f, 0.3f, 0.06f);
            needle.transform.localPosition = new Vector3(0.85f, 1.45f, 0f);
            needle.GetComponent<Renderer>().material = MakeMat(new Color(0.9f, 0.9f, 0.95f), 1f, 0.8f);
            // yeşil durum ışığı
            var statusLight = new GameObject("InjLight");
            statusLight.transform.SetParent(inj.transform, false);
            statusLight.transform.localPosition = new Vector3(0f, 2.6f, 0f);
            var sl = statusLight.AddComponent<Light>();
            sl.type = LightType.Point; sl.color = new Color(0.2f, 1f, 0.4f); sl.range = 3.5f; sl.intensity = 1.2f;
            inj.AddComponent<InjectionStation>(); // mutasyon sifirlama

            // ---- Yerleştirme ışıkları: crafting üstü sıcak lamba ----
            var craftLight = new GameObject("CraftLight");
            craftLight.transform.position = new Vector3(-5.5f, 2.8f, 1.5f);
            var cl = craftLight.AddComponent<Light>();
            cl.type = LightType.Point; cl.color = new Color(1f, 0.8f, 0.55f); cl.range = 5f; cl.intensity = 1.1f;
        }



        void BuildProps()
        {
            for (int i = 0; i < 4; i++)
            {
                var can = GameObject.CreatePrimitive(PrimitiveType.Cube);
                can.name = "FuelCan_" + i;
                can.transform.localScale = new Vector3(0.5f, 0.7f, 0.5f);
                float a = i * Mathf.PI / 2f + 0.4f;
                can.transform.position = new Vector3(Mathf.Cos(a) * 2.5f, 0.35f, -2f + Mathf.Sin(a) * 2.5f);
                var r = can.GetComponent<Renderer>();
                r.material.color = new Color(0.85f, 0.4f, 0.1f);
                var fcp = can.AddComponent<FuelCanPickup>();
                fcp.visuals = new Renderer[] { r };
            }

            // yerde serili scrap (baslangic ekonomisi)
            for (int i = 0; i < 5; i++)
            {
                var s = GameObject.CreatePrimitive(PrimitiveType.Cube);
                s.name = "ScrapGround_" + i;
                s.transform.localScale = new Vector3(0.34f, 0.34f, 0.34f);
                float sa = i * Mathf.PI * 2f / 5f + 0.8f;
                float sr = Random.Range(3.2f, 6.8f);
                s.transform.position = new Vector3(Mathf.Cos(sa) * sr, 0.17f, Mathf.Sin(sa) * sr);
                s.GetComponent<Renderer>().material.color = new Color(0.55f, 0.45f, 0.3f);
                s.AddComponent<ScrapPickup>();
            }
        }
    }
}
