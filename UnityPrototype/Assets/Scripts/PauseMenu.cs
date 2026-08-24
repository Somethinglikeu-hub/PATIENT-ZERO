using UnityEngine;

namespace PatientZero
{
    public class PauseMenu : MonoBehaviour
    {
        public static bool IsPaused;
        private bool _show;

        void Update()
        {
            if (Input.GetKeyDown(KeyCode.Escape))
            {
                _show = !_show;
                IsPaused = _show;
                Time.timeScale = _show ? 0f : 1f;
                Cursor.visible = _show;
            }
        }

        void OnGUI()
        {
            if (!_show) return;
            float bw = 280f, bh = 200f;
            var box = new Rect((Screen.width - bw) / 2f, (Screen.height - bh) / 2f, bw, bh);
            GUI.Box(box, "PAUSED");

            if (GUI.Button(new Rect(box.x + 40, box.y + 45, bw - 80, 42), "RESUME"))
            {
                _show = false; IsPaused = false; Time.timeScale = 1f;
            }
            if (GUI.Button(new Rect(box.x + 40, box.y + 105, bw - 80, 42), "MAIN MENU"))
            {
                Time.timeScale = 1f; IsPaused = false;
                UnityEngine.SceneManagement.SceneManager.LoadScene("MainMenu");
            }
        }
    }
}
