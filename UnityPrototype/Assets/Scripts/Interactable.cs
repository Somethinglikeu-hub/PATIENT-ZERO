using UnityEngine;

namespace PatientZero
{
    // E ile etkilesilebilir her seyin temel sinifi.
    public abstract class Interactable : MonoBehaviour
    {
        public virtual bool Enabled { get { return true; } }
        public abstract string Prompt();
        public abstract void Interact(PlayerController player);
    }
}
