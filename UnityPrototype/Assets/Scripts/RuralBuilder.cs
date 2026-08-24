using UnityEngine;

namespace PatientZero
{
    // Kirsal dis bolge: yesil zemin + prosedurel agaclar + su birikintisi + calilar + ot + donus noktasi.
    // Siginaktan ~200 birim uzakta, ayni sahnede.
    public class RuralBuilder : MonoBehaviour
    {
        public static readonly Vector3 Center = new Vector3(150f, 0f, 150f);
        public static Vector3 EntryPos;      // dunya koordinati
        public static Vector3 EntryForward = new Vector3(0f, 0f, 1f); // siginak tarafina dogru +z yerel

        private Transform _root;

        void Start()
        {
            Random.InitState(20260823); // deterministik yerlesim
            BuildGround();
            BuildEntryAndReturn();
            BuildWater();
            BuildBushes();
            BuildHerbs();
            BuildTrees();
            BuildHeliCrash();
            Debug.Log("[Rural] kuruldu. children=" + _root.childCount);
        }

        Material Mat(Color c, float metal = 0f, float gloss = 0.25f)
        {
            var m = new Material(Shader.Find("Standard") ?? Shader.Find("Legacy Shaders/Diffuse"));
            m.color = c;
            if (metal > 0f) { m.SetFloat("_Metallic", metal); m.SetFloat("_Glossiness", gloss); }
            return m;
        }

        void BuildGround()
        {
            _root = new GameObject("RuralArea").transform;
            _root.position = Center;

            var ground = GameObject.CreatePrimitive(PrimitiveType.Cube);
            ground.name = "Ground";
            ground.transform.SetParent(_root, false);
            ground.transform.localScale = new Vector3(76f, 0.4f, 76f);
            ground.transform.localPosition = new Vector3(0f, -0.2f, 0f);
            ground.GetComponent<Renderer>().material = Mat(new Color(0.23f, 0.33f, 0.17f));

            // toprak varyasyonu: buyuk koyu diskler
            for (int i = 0; i < 5; i++)
            {
                var patch = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                patch.name = "DirtPatch_" + i;
                Object.Destroy(patch.GetComponent<Collider>());
                patch.transform.SetParent(_root, false);
                float r = Random.Range(3f, 7f);
                patch.transform.localScale = new Vector3(r, 0.02f, r * 0.75f);
                patch.transform.localPosition = new Vector3(Random.Range(-30f, 30f), 0.011f, Random.Range(-30f, 30f));
                patch.transform.rotation = Quaternion.Euler(0f, Random.value * 90f, 0f);
                patch.GetComponent<Renderer>().material = Mat(new Color(0.3f, 0.24f, 0.15f));
            }
        }

        void BuildEntryAndReturn()
        {
            // giris noktasi (yerel -z kenarina yakin)
            var entryLocal = new Vector3(0f, 0f, -28f);
            EntryPos = Center + entryLocal;

            // donus isareti: amber isiltili dikme
            var pillarRoot = new GameObject("ReturnPoint");
            pillarRoot.transform.SetParent(_root, false);
            pillarRoot.transform.localPosition = entryLocal;

            var pillar = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            pillar.name = "Pillar";
            pillar.transform.SetParent(pillarRoot.transform, false);
            pillar.transform.localScale = new Vector3(0.5f, 1.2f, 0.5f);
            pillar.transform.localPosition = new Vector3(0f, 1.2f, 0f);
            var pm = Mat(new Color(1f, 0.6f, 0.15f));
            pm.SetColor("_EmissionColor", new Color(1f, 0.55f, 0.12f) * 1.8f);
            pm.EnableKeyword("_EMISSION");
            pillar.GetComponent<Renderer>().material = pm;

            var colGo = pillarRoot.AddComponent<SphereCollider>();
            colGo.isTrigger = true;
            colGo.radius = 1.6f;
            colGo.center = new Vector3(0f, 1.2f, 0f);
            pillarRoot.AddComponent<RuralReturnPoint>();

            var lg = new GameObject("ReturnLight");
            lg.transform.SetParent(pillarRoot.transform, false);
            lg.transform.localPosition = new Vector3(0f, 2.6f, 0f);
            var l = lg.AddComponent<Light>();
            l.type = LightType.Point;
            l.color = new Color(1f, 0.65f, 0.25f);
            l.range = 10f;
            l.intensity = 1.6f;
        }

        void BuildWater()
        {
            var water = new GameObject("WaterPuddle");
            water.transform.SetParent(_root, false);
            water.transform.localPosition = new Vector3(9f, 0.03f, 5f);

            var disc = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            disc.name = "Disc";
            Object.Destroy(disc.GetComponent<Collider>());
            disc.transform.SetParent(water.transform, false);
            disc.transform.localScale = new Vector3(5.2f, 0.04f, 3.8f);
            disc.transform.localPosition = Vector3.zero;
            var wm = Mat(new Color(0.12f, 0.32f, 0.65f));
            wm.SetFloat("_Glossiness", 0.85f);
            wm.SetFloat("_Metallic", 0.4f);
            disc.GetComponent<Renderer>().material = wm;

            var bc = water.AddComponent<BoxCollider>();
            bc.isTrigger = true;
            bc.size = new Vector3(5.2f, 1.2f, 3.8f);
            bc.center = new Vector3(0f, 0.3f, 0f);
            water.AddComponent<WaterPuddle>();
        }

        Vector3 RandPos(float minR, float maxR)
        {
            float a = Random.value * Mathf.PI * 2f;
            float r = Random.Range(minR, maxR);
            return new Vector3(Mathf.Cos(a) * r, 0f, Mathf.Sin(a) * r);
        }

        bool TooClose(Vector3 p, float minDist)
        {
            // giris koridoru bos kalsin
            if (Mathf.Abs(p.x) < 4f && p.z < -20f) return true;
            if ((p - new Vector3(9f, 0f, 5f)).sqrMagnitude < 25f) return true; // su kenari
            return minDist > 0f &&
                   Vector3.Distance(p, new Vector3(0f, 0f, -28f)) < minDist;
        }

        void BuildBushes()
        {
            var bushMat = Mat(new Color(0.16f, 0.34f, 0.14f));
            var berryMat = Mat(new Color(0.75f, 0.1f, 0.12f));
            int placed = 0, guard = 0;
            while (placed < 8 && guard++ < 100)
            {
                Vector3 p = RandPos(8f, 27f);
                if (TooClose(p, 4f)) continue;

                var bush = new GameObject("BerryBush_" + placed);
                bush.transform.SetParent(_root, false);
                bush.transform.localPosition = p;

                var berriesList = new System.Collections.Generic.List<Renderer>();
                for (int b = 0; b < 3; b++)
                {
                    var blob = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                    Object.Destroy(blob.GetComponent<Collider>());
                    blob.name = "Blob" + b;
                    blob.transform.SetParent(bush.transform, false);
                    blob.transform.localPosition =
                        new Vector3(Random.Range(-0.25f, 0.25f), 0.32f + b * 0.08f, Random.Range(-0.25f, 0.25f));
                    blob.transform.localScale = Vector3.one * Random.Range(0.5f, 0.72f);
                    blob.GetComponent<Renderer>().material = bushMat;
                }
                for (int b = 0; b < 5; b++)
                {
                    var berry = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                    berry.name = "Berry" + b;
                    Object.Destroy(berry.GetComponent<Collider>());
                    berry.transform.SetParent(bush.transform, false);
                    berry.transform.localPosition =
                        new Vector3(Random.Range(-0.42f, 0.42f), Random.Range(0.3f, 0.62f), Random.Range(-0.42f, 0.42f));
                    berry.transform.localScale = Vector3.one * 0.09f;
                    berry.GetComponent<Renderer>().material = berryMat;
                    berriesList.Add(berry.GetComponent<MeshRenderer>());
                }

                var sc = bush.AddComponent<SphereCollider>();
                sc.isTrigger = true;
                sc.radius = 1.1f;
                sc.center = new Vector3(0f, 0.45f, 0f);
                var comp = bush.AddComponent<BerryBush>();
                comp.berries = berriesList.ToArray();
                placed++;
            }
        }

        void BuildHerbs()
        {
            var stemMat = Mat(new Color(0.35f, 0.5f, 0.22f));
            var flowerMat = Mat(new Color(0.62f, 0.3f, 0.85f));
            flowerMat.SetColor("_EmissionColor", new Color(0.45f, 0.2f, 0.65f) * 0.5f);
            flowerMat.EnableKeyword("_EMISSION");

            int placed = 0, guard = 0;
            while (placed < 6 && guard++ < 80)
            {
                Vector3 p = RandPos(9f, 26f);
                if (TooClose(p, 4f)) continue;

                var herb = new GameObject("Herb_" + placed);
                herb.transform.SetParent(_root, false);
                herb.transform.localPosition = p;

                var stem = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                Object.Destroy(stem.GetComponent<Collider>());
                stem.name = "Stem";
                stem.transform.SetParent(herb.transform, false);
                stem.transform.localScale = new Vector3(0.05f, 0.24f, 0.05f);
                stem.transform.localPosition = new Vector3(0f, 0.24f, 0f);
                stem.GetComponent<Renderer>().material = stemMat;

                var flower = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                Object.Destroy(flower.GetComponent<Collider>());
                flower.name = "Flower";
                flower.transform.SetParent(herb.transform, false);
                flower.transform.localScale = new Vector3(0.16f, 0.13f, 0.16f);
                flower.transform.localPosition = new Vector3(0f, 0.52f, 0f);
                flower.GetComponent<Renderer>().material = flowerMat;

                var rends = new[] { stem.GetComponent<MeshRenderer>(), flower.GetComponent<MeshRenderer>() };

                var sc = herb.AddComponent<SphereCollider>();
                sc.isTrigger = true;
                sc.radius = 0.9f;
                sc.center = new Vector3(0f, 0.35f, 0f);
                var comp = herb.AddComponent<HerbPlant>();
                comp.visuals = rends;
                placed++;
            }
        }

        void BuildTrees()
        {
            var trunkMat = Mat(new Color(0.36f, 0.25f, 0.15f));
            var leafMat = Mat(new Color(0.13f, 0.3f, 0.13f));
            var pineMat = Mat(new Color(0.1f, 0.24f, 0.12f));

            int placed = 0, guard = 0;
            while (placed < 26 && guard++ < 300)
            {
                Vector3 p = RandPos(11f, 33f);
                if (TooClose(p, 5f)) continue;

                var tree = new GameObject("Tree_" + placed);
                tree.transform.SetParent(_root, false);
                tree.transform.localPosition = p;
                tree.transform.rotation = Quaternion.Euler(0f, Random.value * 360f, 0f);

                var visual = new GameObject("Visual");
                visual.transform.SetParent(tree.transform, false);

                float h = Random.Range(2.6f, 3.8f);
                float d = Random.Range(0.45f, 0.7f);

                // govde (capsule collider'i sil, duzgun box collider ekle)
                var trunk = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                trunk.name = "Trunk";
                trunk.transform.SetParent(visual.transform, false);
                trunk.transform.localScale = new Vector3(d, h / 2f, d);
                trunk.transform.localPosition = new Vector3(0f, h / 2f, 0f);
                Object.Destroy(trunk.GetComponent<CapsuleCollider>());
                trunk.GetComponent<Renderer>().material = trunkMat;

                // tepe: yarisi kure yaprakli, yarisi cam tipi cift kure
                if (Random.value < 0.5f)
                {
                    var crown = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                    Object.Destroy(crown.GetComponent<Collider>());
                    crown.name = "Crown";
                    crown.transform.SetParent(visual.transform, false);
                    float cs = Random.Range(1.7f, 2.4f);
                    crown.transform.localScale = new Vector3(cs, cs * 0.85f, cs);
                    crown.transform.localPosition = new Vector3(0f, h + cs * 0.35f, 0f);
                    crown.GetComponent<Renderer>().material = leafMat;
                }
                else
                {
                    for (int s = 0; s < 2; s++)
                    {
                        var coneBall = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                        Object.Destroy(coneBall.GetComponent<Collider>());
                        coneBall.name = "Pine" + s;
                        coneBall.transform.SetParent(visual.transform, false);
                        float cs = (s == 0 ? 1.9f : 1.3f);
                        coneBall.transform.localScale = new Vector3(cs, cs * 1.1f, cs);
                        coneBall.transform.localPosition = new Vector3(0f, h * (s == 0 ? 0.95f : 1.45f), 0f);
                        coneBall.GetComponent<Renderer>().material = pineMat;
                    }
                }

                // kok collider (etkilesim + melee hedefi)
                var box = tree.AddComponent<BoxCollider>();
                box.size = new Vector3(Mathf.Max(0.9f, d + 0.5f), h + 1.6f, Mathf.Max(0.9f, d + 0.5f));
                box.center = new Vector3(0f, (h + 1.6f) / 2f, 0f);

                var chop = tree.AddComponent<TreeChoppable>();
                chop.visual = visual.transform;
                chop.hitsLeft = 3;
                placed++;
            }
        }
        void BuildHeliCrash()
        {
            var wreck = new GameObject("HeliWreck");
            wreck.transform.SetParent(_root, false);
            // entry'den uzak bir nokta: yerel (12, 0, -10)
            wreck.transform.localPosition = new Vector3(12f, 0f, -10f);

            var metal = Mat(new Color(0.20f, 0.22f, 0.18f), 0.7f, 0.25f);

            // govde: yatik silindir
            var fuselage = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            fuselage.name = "Fuselage";
            fuselage.transform.SetParent(wreck.transform, false);
            fuselage.transform.localScale = new Vector3(2.2f, 5f, 2.2f);
            fuselage.transform.localPosition = new Vector3(0f, 1.1f, 0f);
            fuselage.transform.rotation = Quaternion.Euler(90f, 25f, 12f);
            fuselage.GetComponent<Renderer>().material = metal;

            // kuyruk
            var tail = GameObject.CreatePrimitive(PrimitiveType.Cube);
            tail.name = "Tail";
            tail.transform.SetParent(wreck.transform, false);
            tail.transform.localScale = new Vector3(0.35f, 0.35f, 4.5f);
            tail.transform.localPosition = new Vector3(-2.8f, 1.4f, -2.2f);
            tail.transform.rotation = Quaternion.Euler(-10f, -40f, 8f);
            tail.GetComponent<Renderer>().material = metal;

            // kirik rotor pervaneleri
            for (int i = 0; i < 2; i++)
            {
                var blade = GameObject.CreatePrimitive(PrimitiveType.Cube);
                blade.name = "RotorBlade_" + i;
                blade.transform.SetParent(wreck.transform, false);
                blade.transform.localScale = new Vector3(7f, 0.08f, 0.4f);
                blade.transform.localPosition = new Vector3(0.3f, 2.3f, 0.2f);
                blade.transform.rotation = Quaternion.Euler(0f, i * 75f + 15f, i * 8f - 4f);
                blade.GetComponent<Renderer>().material = metal;
            }

            // yanip sonen yangin isi
            var fireGo = new GameObject("FireLight");
            fireGo.transform.SetParent(wreck.transform, false);
            fireGo.transform.localPosition = new Vector3(0.5f, 1.2f, 0.3f);
            var fl = fireGo.AddComponent<Light>();
            fl.type = LightType.Point;
            fl.color = new Color(1f, 0.55f, 0.2f);
            fl.range = 9f;
            fl.intensity = 2f;
            fireGo.AddComponent<PZFireFlicker>().lightRef = fl;

            // etrafa sacilmis enkaz parcalari
            for (int i = 0; i < 6; i++)
            {
                float a = i * 1.05f;
                var debris = GameObject.CreatePrimitive(PrimitiveType.Cube);
                debris.name = "Debris_" + i;
                debris.transform.SetParent(wreck.transform, false);
                debris.transform.localScale = new Vector3(0.4f + (i % 3) * 0.2f, 0.1f, 0.3f);
                debris.transform.localPosition = new Vector3(Mathf.Cos(a) * (3f + (i % 4)), 0.06f, Mathf.Sin(a) * (3.5f + (i % 3)));
                debris.transform.rotation = Quaternion.Euler(i * 13f, i * 47f, i * 29f);
                debris.GetComponent<Renderer>().material = metal;
            }
        }

    }
}
