extends Control

@onready var health_bar: ProgressBar = get_node_or_null("HUD/HealthBar")
@onready var stamina_bar: ProgressBar = get_node_or_null("HUD/StaminaBar")
@onready var mutation_bar: ProgressBar = get_node_or_null("HUD/MutationBar")
@onready var health_label: Label = get_node_or_null("HUD/HealthBar/HealthLabel")
@onready var stamina_label: Label = get_node_or_null("HUD/StaminaBar/StaminaLabel")
@onready var mutation_label: Label = get_node_or_null("HUD/MutationBar/MutationLabel")
@onready var phase_label: Label = get_node_or_null("HUD/PhaseLabel")
@onready var ability_slots: HBoxContainer = get_node_or_null("HUD/AbilityBar/Slots")

func _ready():
	_on_mutation_changed(0, 0, 0.0)

func set_health(cur: int, mx: int):
	if health_bar:
		health_bar.max_value = mx
		health_bar.value = cur
	if health_label:
		health_label.text = "HP: %d / %d" % [cur, mx]

func set_stamina(cur: float, mx: float):
	if stamina_bar:
		stamina_bar.max_value = mx
		stamina_bar.value = cur
	if stamina_label:
		stamina_label.text = "SP: %d / %d" % [int(cur), int(mx)]

func _on_mutation_changed(level: int, phase: int, percent: float):
	if mutation_bar:
		mutation_bar.value = percent * 100.0
	if mutation_label:
		mutation_label.text = "Mutation: %d / 100" % level
	if phase_label:
		phase_label.text = "Phase: Human"
	_update_ability_bar()

func _update_ability_bar():
	if not ability_slots:
		return
	for child in ability_slots.get_children():
		child.queue_free()
	for ability in ["Attack [E/LMB]", "Dodge [Space]", "Sprint [Shift]"]:
		var slot := Button.new()
		slot.custom_minimum_size = Vector2(120, 44)
		slot.text = ability
		slot.disabled = true
		ability_slots.add_child(slot)
