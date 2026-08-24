using UnityEngine;

namespace PatientZero
{
    // Uretim masasi: E ile craft menusunu acar (menuyu GameHUD cizer).
    public class CraftStation : Interactable
    {
        public override string Prompt() { return "[E] Uretim masasini ac"; }
        public override void Interact(PlayerController p)
        {
            CraftingMenuUI.Open = true;
        }
    }
}
