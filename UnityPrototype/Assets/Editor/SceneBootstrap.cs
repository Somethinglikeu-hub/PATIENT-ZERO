using UnityEngine;
using UnityEditor;
using System.IO;

namespace PatientZero.EditorTools
{
    // One-shot editor script: builds the scene, sets up animator controller from FBX clips,
    // then saves scene and (optionally) triggers a Windows build via command line.
    public static class SceneBootstrap
    {
        [MenuItem("PatientZero/Build Scene")]
        public static void BuildScene()
        {
            // --- Player ---
            // sample.glb converted to OBJ with baked texture (character.obj + character_tex.png)
            var charMesh = AssetDatabase.LoadAssetAtPath<Mesh>("Assets/Models/CharacterOBJ/character.obj");
            GameObject player;
            if (charMesh != null)
            {
                player = new GameObject("Player");
                var mf = player.AddComponent<MeshFilter>();
                mf.sharedMesh = charMesh;
                var mr = player.AddComponent<MeshRenderer>();
                var pshader = Shader.Find("Standard");
                var pmat = new Material(pshader);
                var tex = AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Models/CharacterOBJ/character_tex.png");
                if (tex != null) pmat.mainTexture = tex;
                else pmat.color = Color.cyan;
                mr.material = pmat;
                Debug.Log("[PatientZero] OBJ character loaded, verts=" + charMesh.vertexCount +
                          " tex=" + (tex != null));
            }
            else
            {
                Debug.LogWarning("[PatientZero] character.obj NOT FOUND - fallback capsule");
                player = GameObject.CreatePrimitive(PrimitiveType.Capsule);
                player.GetComponent<Renderer>().material.color = Color.magenta;
            }
            // OBJ is 1 unit tall; scale up to human height (~1.8) and lift pivot to feet.
            player.transform.localScale = Vector3.one * 2.6f;
            player.transform.position = new Vector3(0f, 1.5f, 4f);

            var cc = player.AddComponent<CharacterController>();
            cc.height = 2.4f; cc.radius = 0.45f; cc.center = new Vector3(0f, 1.2f, 0f);
            player.AddComponent<PlayerController>();

            // --- Camera ---
            var camGo = new GameObject("IsoCam");
            camGo.tag = "MainCamera";
            var cam = camGo.AddComponent<Camera>();
            cam.orthographic = true;
            cam.orthographicSize = 10.5f;
            cam.nearClipPlane = -50f;   // ortho: include geometry behind position along view dir
            cam.farClipPlane = 200f;
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.05f, 0.045f, 0.06f);
            var iso = camGo.AddComponent<IsoCamera>();
            iso.target = player.transform;
            camGo.AddComponent<AudioListener>();

            // --- Lighting ---
            var envGo = new GameObject("Environment");
            var light = envGo.AddComponent<Light>();
            light.type = LightType.Directional;
            light.intensity = 1.0f;
            light.color = new Color(1f, 0.96f, 0.88f);
            light.shadows = LightShadows.Soft;
            light.transform.rotation = Quaternion.Euler(50f, -30f, 0f);
            // Flat ambient so the roofless shelter interior is readable
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat;
            RenderSettings.ambientLight = new Color(0.42f, 0.41f, 0.40f);

            // --- Shelter ---
            // Load T2 core GLB as GameObject - refresh assets first so the GLB is imported
            AssetDatabase.Refresh(ImportAssetOptions.ForceUpdate);
            var coreMeshAsset = AssetDatabase.LoadAssetAtPath<Mesh>("Assets/Models/Core3D/core_engine.obj");
            GameObject corePrefab = null;
            if (coreMeshAsset != null)
            {
                corePrefab = new GameObject("CoreMeshHolder");
                var mf = corePrefab.AddComponent<MeshFilter>();
                mf.sharedMesh = coreMeshAsset;
                corePrefab.AddComponent<MeshRenderer>();
            }
            Debug.Log("[PatientZero] coreOBJ mesh=" + (coreMeshAsset != null) +
                      " verts=" + (coreMeshAsset != null ? coreMeshAsset.vertexCount : 0));

            var shelterGo = new GameObject("Shelter");
            var sb = shelterGo.AddComponent<ShelterBuilder>();
            sb.coreMesh = corePrefab;
            sb.coreTexture = AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Models/Core3D/core_tex.png");
            sb.floorTexture = AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Models/Core3D/floor_tex.png");
            sb.wallTexture = AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Models/Core3D/wall_tex.png");
            Debug.Log("[PatientZero] coreTex=" + (sb.coreTexture != null));
            sb.wallMat = MakeMat(new Color(0.28f, 0.25f, 0.23f));
            sb.floorMat = MakeMat(new Color(0.32f, 0.3f, 0.27f));
            sb.propMat = MakeMat(new Color(0.45f, 0.4f, 0.35f));

            // --- HUD ---
            var hudGo = new GameObject("HUD");
            var hud = hudGo.AddComponent<GameHUD>();
            hud.player = player.GetComponent<PlayerController>();

            // --- Survival sistemleri (gece maratonu) ---
            player.AddComponent<InteractionSystem>();
            player.AddComponent<MeleeCombat>();
            var survGo = new GameObject("SurvivalManager");
            var surv = survGo.AddComponent<SurvivalManager>();
            surv.player = player.GetComponent<PlayerController>();
            new GameObject("MutantSpawner").AddComponent<MutantSpawner>();
            new GameObject("RuralBuilder").AddComponent<RuralBuilder>();
            Debug.Log("[PatientZero] survival+rural+combat wired");

            // --- Pause menu (ESC) ---
            new GameObject("PauseMenu").AddComponent<PauseMenu>();

            // --- Animator setup from imported Idle/Walking clips ---
            // Model WITHOUT animation is fine for now (user approved).
            // Strip FBX Animator to prevent root-motion drift (Idle clip has root translation).
            var fbxAnim = player.GetComponent<Animator>();
            if (fbxAnim != null) Object.DestroyImmediate(fbxAnim);
            var legacy = player.GetComponentInChildren<Animation>();
            if (legacy != null) legacy.Stop();

            // Save scene
            var scene = UnityEngine.SceneManagement.SceneManager.GetActiveScene();
            EditorSceneManager_Save(scene);

            Debug.Log("[PatientZero] Scene bootstrapped OK");
        }

        // --- Kirsal dis alan: helicopter crash area + agaclar + besin ---
        static void BuildRuralScene()
        {
            var scene = UnityEditor.SceneManagement.EditorSceneManager.NewScene(
                UnityEditor.SceneManagement.NewSceneSetup.EmptyScene,
                UnityEditor.SceneManagement.NewSceneMode.Single);

            // karanlik-sonrasi gun isigi (soluk, overcast)
            var lightGo = new GameObject("RuralLight");
            var l = lightGo.AddComponent<Light>();
            l.type = LightType.Directional;
            l.color = new Color(0.75f, 0.72f, 0.62f);
            l.intensity = 0.9f;
            lightGo.transform.rotation = Quaternion.Euler(45f, 30f, 0f);
            RenderSettings.ambientLight = new Color(0.4f, 0.42f, 0.45f);
            RenderSettings.fog = true;
            RenderSettings.fogColor = new Color(0.35f, 0.37f, 0.38f);
            RenderSettings.fogDensity = 0.015f;

            // kamera (izometrik ayni aci)
            var camGo = new GameObject("IsoCam");
            camGo.tag = "MainCamera";
            var cam = camGo.AddComponent<Camera>();
            cam.orthographic = true;
            cam.orthographicSize = 10.5f;
            cam.nearClipPlane = -50f;
            camGo.AddComponent<AudioListener>();
            cam.transform.position = new Vector3(6f, 18f, 6f);
            cam.transform.rotation = Quaternion.LookRotation(new Vector3(-6f, -18f, -6f), Vector3.up);

            // zemin: buyuk yesil-gri duzlem
            var ground = GameObject.CreatePrimitive(PrimitiveType.Plane);
            ground.name = "Ground";
            ground.transform.localScale = new Vector3(12f, 1f, 12f); // 120x120 birim
            var gmat = new Material(Shader.Find("Standard") ?? Shader.Find("Legacy Shaders/Diffuse"));
            gmat.color = new Color(0.28f, 0.34f, 0.22f);
            ground.GetComponent<Renderer>().material = gmat;

            // --- HELICOPTER CRASH AREA (merkezde) ---
            var wreck = new GameObject("HeliWreck");
            wreck.transform.position = new Vector3(0f, 0f, 0f);

            // govde: yatik buyuk silindir
            var fuselage = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            fuselage.name = "Fuselage";
            fuselage.transform.SetParent(wreck.transform, false);
            fuselage.transform.localScale = new Vector3(2.2f, 5f, 2.2f);
            fuselage.transform.localPosition = new Vector3(0f, 1.1f, 0f);
            fuselage.transform.rotation = Quaternion.Euler(90f, 25f, 12f);
            var fmat = new Material(Shader.Find("Standard") ?? Shader.Find("Legacy Shaders/Diffuse"));
            fmat.color = new Color(0.22f, 0.24f, 0.20f);
            fmat.SetFloat("_Metallic", 0.7f);
            fmat.SetFloat("_Glossiness", 0.25f);
            fuselage.GetComponent<Renderer>().material = fmat;

            // kuyruk: ince uzun kutu
            var tail = GameObject.CreatePrimitive(PrimitiveType.Cube);
            tail.name = "Tail";
            tail.transform.SetParent(wreck.transform, false);
            tail.transform.localScale = new Vector3(0.35f, 0.35f, 4.5f);
            tail.transform.localPosition = new Vector3(-2.8f, 1.4f, -2.2f);
            tail.transform.rotation = Quaternion.Euler(-10f, -40f, 8f);
            tail.GetComponent<Renderer>().material = fmat;

            // rotor: kirilmis pervane (iki uzun ince kutu capraz)
            for (int i = 0; i < 2; i++)
            {
                var blade = GameObject.CreatePrimitive(PrimitiveType.Cube);
                blade.name = "RotorBlade_" + i;
                blade.transform.SetParent(wreck.transform, false);
                blade.transform.localScale = new Vector3(7f, 0.08f, 0.4f);
                blade.transform.localPosition = new Vector3(0.3f, 2.3f, 0.2f);
                blade.transform.rotation = Quaternion.Euler(0f, i * 75f + 15f, i * 8f - 4f);
                blade.GetComponent<Renderer>().material = fmat;
            }

            // yanip sonen yangin isi (flicker)
            var fireGo = new GameObject("FireLight");
            fireGo.transform.SetParent(wreck.transform, false);
            fireGo.transform.localPosition = new Vector3(0.5f, 1.2f, 0.3f);
            var fl = fireGo.AddComponent<Light>();
            fl.type = LightType.Point;
            fl.color = new Color(1f, 0.55f, 0.2f);
            fl.range = 9f;
            fl.intensity = 2f;
            wreck.AddComponent<PZFireFlicker>().lightRef = fl;

            // --- AGACLAR (30 adet, rastgele, crash area'ya cok yakin olmasin) ---
            var trunkMat = new Material(Shader.Find("Standard") ?? Shader.Find("Legacy Shaders/Diffuse"));
            trunkMat.color = new Color(0.32f, 0.22f, 0.12f);
            var leafMat = new Material(Shader.Find("Standard") ?? Shader.Find("Legacy Shaders/Diffuse"));
            leafMat.color = new Color(0.18f, 0.32f, 0.14f);
            int trees = 0;
            var rng = new System.Random(777);
            while (trees < 30)
            {
                float x = (float)(rng.NextDouble() * 100 - 50);
                float z = (float)(rng.NextDouble() * 100 - 50);
                if (Mathf.Sqrt(x * x + z * z) < 12f) continue; // crash alanina girme

                var tree = new GameObject("Tree_" + trees);
                tree.transform.position = new Vector3(x, 0f, z);
                float hgt = 2.2f + (float)rng.NextDouble() * 1.6f;

                var trunk = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                trunk.name = "Trunk";
                trunk.transform.SetParent(tree.transform, false);
                trunk.transform.localScale = new Vector3(0.35f, hgt / 2f, 0.35f);
                trunk.transform.localPosition = new Vector3(0f, hgt / 2f, 0f);
                trunk.GetComponent<Renderer>().material = trunkMat;

                var crown = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                crown.name = "Crown";
                crown.transform.SetParent(tree.transform, false);
                crown.transform.localScale = new Vector3(1.7f, 1.9f, 1.7f);
                crown.transform.localPosition = new Vector3(0f, hgt + 0.7f, 0f);
                crown.GetComponent<Renderer>().material = leafMat;

                // odun hasari icin tag
                tree.tag = "Untagged";
                var marker = tree.AddComponent<PZHarvestable>();
                marker.resourceType = PZHarvestable.ResType.Wood;
                marker.hitsLeft = 3;

                trees++;
            }

            // --- BESIN CALILARI (15 adet) ---
            for (int i = 0; i < 15; i++)
            {
                float x = (float)(rng.NextDouble() * 90 - 45);
                float z = (float)(rng.NextDouble() * 90 - 45);
                if (Mathf.Sqrt(x * x + z * z) < 10f) { i--; continue; }

                var bush = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                bush.name = "BerryBush_" + i;
                bush.transform.position = new Vector3(x, 0.35f, z);
                bush.transform.localScale = new Vector3(0.8f, 0.55f, 0.8f);
                bush.GetComponent<Renderer>().material = leafMat;

                var hb = bush.AddComponent<PZHarvestable>();
                hb.resourceType = PZHarvestable.ResType.Food;
                hb.hitsLeft = 1;
            }

            // --- SU BIRIKINTISI (2 adet mavi daire) ---
            for (int i = 0; i < 2; i++)
            {
                var water = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                water.name = "WaterPuddle_" + i;
                water.transform.position = new Vector3(i == 0 ? -18f : 22f, 0.02f, i == 0 ? 14f : -20f);
                water.transform.localScale = new Vector3(3.5f, 0.02f, 2.6f);
                var wmat = new Material(Shader.Find("Standard") ?? Shader.Find("Legacy Shaders/Diffuse"));
                wmat.color = new Color(0.15f, 0.35f, 0.55f);
                wmat.SetFloat("_Glossiness", 0.9f);
                water.GetComponent<Renderer>().material = wmat;
                var wh = water.AddComponent<PZHarvestable>();
                wh.resourceType = PZHarvestable.ResType.Water;
                wh.hitsLeft = 999; // sonsuz su
            }

            // --- SIGINAKA DONUS NOKTASI (kuzey kenarda isaretli alan) ---
            var exit = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            exit.name = "ShelterExit";
            exit.transform.position = new Vector3(0f, 0.03f, 48f);
            exit.transform.localScale = new Vector3(2.5f, 0.02f, 2.5f);
            var emat = new Material(Shader.Find("Standard") ?? Shader.Find("Legacy Shaders/Diffuse"));
            emat.color = new Color(0.9f, 0.6f, 0.15f);
            emat.SetColor("_EmissionColor", new Color(0.9f, 0.55f, 0.1f) * 1.2f);
            emat.EnableKeyword("_EMISSION");
            exit.GetComponent<Renderer>().material = emat;
            exit.AddComponent<PZExitPortal>();

            // oyuncu spawn: crash area yaninda
            SpawnPlayerAt(new Vector3(4f, 1.5f, 5f));
            if (!Directory.Exists("Assets/Scenes")) Directory.CreateDirectory("Assets/Scenes");
            UnityEditor.SceneManagement.EditorSceneManager.SaveScene(scene, "Assets/Scenes/Rural.unity");
            Debug.Log("[PatientZero] Rural scene built & saved");
        }

        // --- Ana menü sahnesi: kamera + isik + MainMenu GUI ---
        static void BuildMenuScene()
        {
            var camGo = new GameObject("MenuCam");
            camGo.tag = "MainCamera";
            var cam = camGo.AddComponent<Camera>();
            cam.orthographic = false;
            cam.fieldOfView = 50f;
            cam.nearClipPlane = 0.1f;
            cam.farClipPlane = 120f;
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.02f, 0.02f, 0.03f);
            cam.transform.position = new Vector3(0f, 1.2f, -3.4f);
            cam.transform.rotation = Quaternion.Euler(10f, 0f, 0f);
            camGo.AddComponent<AudioListener>();

            var lightGo = new GameObject("MenuLight");
            var light = lightGo.AddComponent<Light>();
            light.type = LightType.Directional;
            light.intensity = 0.8f;
            light.color = new Color(1f, 0.85f, 0.7f);
            light.transform.rotation = Quaternion.Euler(40f, 25f, 0f);
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat;
            RenderSettings.ambientLight = new Color(0.26f, 0.23f, 0.21f);

            var menuGo = new GameObject("MainMenu");
            menuGo.AddComponent<MainMenu>();

            var scene = UnityEngine.SceneManagement.SceneManager.GetActiveScene();
            if (!Directory.Exists("Assets/Scenes")) Directory.CreateDirectory("Assets/Scenes");
            UnityEditor.SceneManagement.EditorSceneManager.SaveScene(scene, "Assets/Scenes/Menu.unity");
            Debug.Log("[PatientZero] Menu scene built & saved");
        }

        static void SpawnPlayerAt(Vector3 pos)
        {
            var player = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            player.name = "Player";
            player.tag = "Player";
            player.GetComponent<Renderer>().material.color = new Color(0.85f, 0.75f, 0.6f);
            player.transform.localScale = Vector3.one * 2.6f;
            player.transform.position = pos;
            var cc = player.AddComponent<CharacterController>();
            cc.height = 2.2f; cc.radius = 0.5f; cc.center = new Vector3(0f, 0f, 0f);
            var pc = player.AddComponent<PlayerController>();
            pc.moveSpeed = 6f; pc.sprintSpeed = 10f;
            player.AddComponent<PZInteractor>();


            // kamera takip
            var camGo = new GameObject("IsoCamera");
            var cam = camGo.AddComponent<Camera>();
            cam.orthographic = true;
            cam.nearClipPlane = -50f;
            camGo.AddComponent<IsoCamera>();
            camGo.AddComponent<AudioListener>();
            var iso = camGo.GetComponent<IsoCamera>();
            iso.target = player.transform;
            iso.orthoSize = 10.5f;
        }

        static void SetupAnimator(GameObject player)
        {
            var idle = AssetDatabase.LoadAssetAtPath<AnimationClip>("Assets/Models/Idle.fbx");
            var walk = AssetDatabase.LoadAssetAtPath<AnimationClip>("Assets/Models/Walking.fbx");

            var ac = new UnityEditor.Animations.AnimatorController();
            ac.name = "PlayerAC";
            ac.AddLayer("Base Layer");
            var root = ac.layers[0].stateMachine;
            var idleState = root.AddState("Idle");
            idleState.motion = idle;
            root.defaultState = idleState;

            if (walk != null)
            {
                var walkState = root.AddState("Walking");
                walkState.motion = walk;
                ac.AddParameter("MoveX", AnimatorControllerParameterType.Float);
                ac.AddParameter("Dodging", AnimatorControllerParameterType.Bool);

                var toWalk = idleState.AddTransition(walkState);
                toWalk.hasExitTime = false;
                toWalk.duration = 0.15f;
                toWalk.AddCondition(UnityEditor.Animations.AnimatorConditionMode.Greater, 0.55f, "MoveX");

                var toIdle = walkState.AddTransition(idleState);
                toIdle.hasExitTime = false;
                toIdle.duration = 0.15f;
                toIdle.AddCondition(UnityEditor.Animations.AnimatorConditionMode.Less, 0.55f, "MoveX");
            }

            AssetDatabase.CreateAsset(ac, "Assets/PlayerAC.controller");

            var animator = player.GetComponent<Animator>();
            if (animator == null) animator = player.AddComponent<Animator>();
            animator.runtimeAnimatorController = ac;
            animator.applyRootMotion = false; // CRITICAL: script controls movement
            Debug.Log($"[PatientZero] rootMotion={animator.applyRootMotion}");

            // Force humanoid rig mapping if the importer says humanoid
            Debug.Log($"[PatientZero] Animator ready. Idle={(idle!=null)} Walk={(walk!=null)}");
        }

        static Material MakeMat(Color c)
        {
            var shader = Shader.Find("Standard");
            var m = new Material(shader != null ? shader : Shader.Find("Legacy Shaders/Diffuse"));
            m.color = c;
            return m;
        }

        static void EditorSceneManager_Save(UnityEngine.SceneManagement.Scene scene)
        {
            if (!Directory.Exists("Assets/Scenes")) Directory.CreateDirectory("Assets/Scenes");
            UnityEditor.SceneManagement.EditorSceneManager.SaveScene(scene, "Assets/Scenes/Shelter.unity");
        }

        // Headless entry: bootstrap scene then build Windows exe.
        public static void BootstrapAndBuild()
        {
            // 1) Ana menü sahnesi (Assets/Scenes/Menu.unity)
            UnityEditor.SceneManagement.EditorSceneManager.NewScene(
                UnityEditor.SceneManagement.NewSceneSetup.EmptyScene,
                UnityEditor.SceneManagement.NewSceneMode.Single);
            BuildMenuScene();

            // 3) Kirsal dis alan (Assets/Scenes/Rural.unity)
            BuildRuralScene();

            // 2) Shelter oynanis sahnesi (Assets/Scenes/Shelter.unity)
            UnityEditor.SceneManagement.EditorSceneManager.NewScene(
                UnityEditor.SceneManagement.NewSceneSetup.EmptyScene,
                UnityEditor.SceneManagement.NewSceneMode.Single);
            BuildScene(); // saves Assets/Scenes/Shelter.unity

            var buildOptions = new BuildPlayerOptions
            {
                scenes = new[] { "Assets/Scenes/Menu.unity", "Assets/Scenes/Shelter.unity", "Assets/Scenes/Rural.unity" },
                locationPathName = "C:/AI/PZBuild/PATIENT_ZERO_Unity.exe",
                target = BuildTarget.StandaloneWindows64,
                options = BuildOptions.None
            };
            var report = BuildPipeline.BuildPlayer(buildOptions);
            Debug.Log("[PatientZero] Build result: " + report.summary.result + " size=" + report.summary.totalSize);
        }
    }
}
