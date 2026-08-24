using UnityEngine;

namespace PatientZero
{
    // Main menu scene controller.
    public class MainMenu : MonoBehaviour
    {
        void Start()
        {
            Time.timeScale = 1f;
            Cursor.lockState = CursorLockMode.None;
            Cursor.visible = true;
        }

        void OnGUI()
        {
            float bw = 320f, bh = 340f;
            var box = new Rect((Screen.width - bw) / 2f, (Screen.height - bh) / 2f - 40f, bw, bh);

            GUI.Box(new Rect(box.x - 20, box.y - 70, bw + 40, bh + 110), "");
            var titleStyle = new GUIStyle(GUI.skin.label);
            titleStyle.fontSize = 42; titleStyle.alignment = TextAnchor.MiddleCenter;
            titleStyle.normal.textColor = new Color(0.75f, 0.08f, 0.05f);
            GUI.Label(new Rect(box.x - 20, box.y - 60, bw + 40, 60), "PATIENT ZERO", titleStyle);

            var subStyle = new GUIStyle(GUI.skin.label);
            subStyle.fontSize = 13; subStyle.alignment = TextAnchor.MiddleCenter;
            subStyle.normal.textColor = new Color(0.6f, 0.55f, 0.45f);
            GUI.Label(new Rect(box.x - 20, box.y - 5, bw + 40, 25), "survive the night - stay human", subStyle);

            var btn = new GUIStyle(GUI.skin.button);
            btn.fontSize = 18;
            if (GUI.Button(new Rect(box.x + 40, box.y + 35, bw - 80, 50), "NEW GAME", btn))
            {
                Inventory.WipeSave();
                Inventory.Reset();
                UnityEngine.SceneManagement.SceneManager.LoadScene("Shelter");
            }
            bool hasSave = System.IO.File.Exists(System.IO.Path.Combine(Application.persistentDataPath, "pz_save.json"));
            if (hasSave && GUI.Button(new Rect(box.x + 40, box.y + 100, bw - 80, 50), "CONTINUE", btn))
            {
                SurvivalManager.ContinuePending = true;
                UnityEngine.SceneManagement.SceneManager.LoadScene("Shelter");
            }
            if (GUI.Button(new Rect(box.x + 40, box.y + 170, bw - 80, 50), "QUIT", btn))
            {
                Application.Quit();
#if UNITY_EDITOR
                UnityEditor.EditorApplication.isPlaying = false;
#endif
            }
        }
    }
}
