extends CharacterBody3D
class_name IsoCharacter

@export var move_speed: float = 6.0
@export var sprint_speed: float = 10.0
@export var dodge_speed: float = 18.0
@export var dodge_duration: float = 0.25
@export var dodge_cooldown: float = 1.0
@export var attack_cooldown: float = 0.6
@export var attack_range: float = 1.8
@export var attack_damage: int = 15
@export var max_health: int = 100
@export var max_stamina: int = 100
@export var stamina_regen: float = 15.0
@export var sprint_cost: float = 20.0
@export var dodge_cost: float = 25.0
@export var attack_cost: float = 10.0
@export var knockback_resistance: float = 0.5

@onready var animation_sprite: AnimatedSprite3D = $AnimatedSprite3D
@onready var collision_shape: CollisionShape3D = $CollisionShape3D
@onready var attack_area: Area3D = $AttackArea
@onready var interaction_area: Area3D = $InteractionArea

var health: int = 100
var stamina: float = 100.0
var is_dodging = false
var is_attacking = false
var is_sprinting = false
var dodge_timer = 0.0
var dodge_cooldown_timer = 0.0
var attack_timer = 0.0
var last_move_direction = Vector2.ZERO
var dodge_direction = Vector2.ZERO

# Signals
signal health_changed(current, max)
signal stamina_changed(current, max)
signal mutation_changed(level, phase)
signal dodge_started()
signal dodge_ended()
signal attack_started()
signal attack_ended()
signal direction_changed(direction)
signal damage_taken(amount, source)
signal stamina_exhausted()
signal interacted(target)

# Constants
const DIRECTIONS_8 = ["down", "down_right", "right", "up_right", "up", "up_left", "left", "down_left"]
const ANIM_STATES = ["idle", "walk", "sprint", "attack", "dodge", "hurt", "die"]

func _ready():
	health = max_health
	stamina = max_stamina
	attack_area.connect("body_entered", _on_attack_area_body_entered)
	interaction_area.connect("body_entered", _on_interaction_area_body_entered)
	interaction_area.connect("body_exited", _on_interaction_area_body_exited)
	
	health_changed.emit(health, max_health)
	stamina_changed.emit(stamina, max_stamina)

func _physics_process(delta: float):
	_handle_timers(delta)
	_handle_input(delta)
	_handle_movement(delta)
	_update_animation()
	move_and_slide()

func _handle_timers(delta: float):
	if dodge_timer > 0:
		dodge_timer -= delta
		if dodge_timer <= 0:
			is_dodging = false
			dodge_ended.emit()
	
	if dodge_cooldown_timer > 0:
		dodge_cooldown_timer -= delta
	
	if attack_timer > 0:
		attack_timer -= delta
		if attack_timer <= 0:
			is_attacking = false
			attack_ended.emit()

func _handle_input(delta: float):
	var input_dir = Vector2.ZERO
	
	if Input.is_action_pressed("move_up"):
		input_dir.y -= 1
	if Input.is_action_pressed("move_down"):
		input_dir.y += 1
	if Input.is_action_pressed("move_left"):
		input_dir.x -= 1
	if Input.is_action_pressed("move_right"):
		input_dir.x += 1
	
	input_dir = input_dir.normalized() if input_dir.length() > 0 else Vector2.ZERO
	
	# Sprint
	is_sprinting = Input.is_action_pressed("sprint") and stamina > 0 and input_dir != Vector2.ZERO and not is_dodging
	
	# Dodge
	if Input.is_action_just_pressed("dodge") and dodge_cooldown_timer <= 0 and not is_dodging and stamina >= dodge_cost and input_dir != Vector2.ZERO:
		_start_dodge(input_dir)
		return
	
	# Attack
	if Input.is_action_just_pressed("attack") and attack_timer <= 0 and not is_dodging and stamina >= attack_cost:
		_start_attack()
		return
	
	# Interact
	if Input.is_action_just_pressed("interact"):
		_try_interact()
	
	# Flashback
	if Input.is_action_just_pressed("flashback"):
		_trigger_flashback()

func _start_dodge(input_dir: Vector2):
	if input_dir == Vector2.ZERO:
		input_dir = last_move_direction
	
	if input_dir == Vector2.ZERO:
		return
	
	is_dodging = true
	dodge_timer = dodge_duration
	dodge_cooldown_timer = dodge_cooldown
	stamina -= dodge_cost
	stamina_changed.emit(stamina, max_stamina)
	last_move_direction = input_dir
	dodge_direction = input_dir
	dodge_started.emit()

func _start_attack():
	is_attacking = true
	attack_timer = attack_cooldown
	stamina -= attack_cost
	stamina_changed.emit(stamina, max_stamina)
	attack_area.monitoring = true
	attack_started.emit()

func _try_interact():
	var bodies = interaction_area.get_overlapping_bodies()
	for body in bodies:
		if body.has_method("interact"):
			body.interact(self)
			interacted.emit(body)
			return

func _trigger_flashback():
	# Triggered by mutation system / memory system
	pass

func _handle_movement(delta: float):
	var input_dir = Vector2.ZERO
	
	if Input.is_action_pressed("move_up"):
		input_dir.y -= 1
	if Input.is_action_pressed("move_down"):
		input_dir.y += 1
	if Input.is_action_pressed("move_left"):
		input_dir.x -= 1
	if Input.is_action_pressed("move_right"):
		input_dir.x += 1
	
	input_dir = input_dir.normalized() if input_dir.length() > 0 else Vector2.ZERO
	
	if Input.is_action_just_pressed("dodge") and dodge_cooldown_timer <= 0 and not is_dodging and stamina >= dodge_cost and input_dir != Vector2.ZERO:
		_start_dodge(input_dir)
		return
	
	# Convert screen-space input to world-space using the active camera
	var world_dir := Vector2.ZERO
	var cam := get_viewport().get_camera_3d()
	if cam:
		var f: Vector3 = -cam.global_transform.basis.z
		f.y = 0.0
		f = f.normalized()
		var r: Vector3 = cam.global_transform.basis.x
		r.y = 0.0
		r = r.normalized()
		var v3: Vector3 = r * input_dir.x + f * (-input_dir.y)
		world_dir = Vector2(v3.x, v3.z)
	else:
		world_dir = input_dir
	
	if is_dodging:
		velocity.x = move_speed * 2.5 * last_move_direction.x
		velocity.z = move_speed * 2.5 * last_move_direction.y
	else:
		if world_dir != Vector2.ZERO:
			last_move_direction = world_dir
		
		var current_speed = move_speed
		if is_sprinting and stamina > 0:
			current_speed = sprint_speed
			stamina = max(0, stamina - sprint_cost * delta)
			stamina_changed.emit(stamina, max_stamina)
			if stamina <= 0:
				stamina_exhausted.emit()
		else:
			stamina = min(max_stamina, stamina + stamina_regen * delta)
			stamina_changed.emit(stamina, max_stamina)
		
		velocity.x = current_speed * world_dir.x
		velocity.z = current_speed * world_dir.y
	
	velocity.y = 0

func _update_animation():
	if not animation_sprite or animation_sprite.frames == null:
		return
	
	var speed = velocity.length()
	var dir = Vector2(velocity.x, velocity.z).normalized()
	
	# Determine base animation
	var anim_base = "idle"
	if is_dodging:
		anim_base = "dodge"
	elif is_attacking:
		anim_base = "attack"
	elif speed > 3.0:
		anim_base = "sprint" if is_sprinting else "walk"
	
	# Determine facing direction for isometric (8 directions)
	if last_move_direction != Vector2.ZERO:
		var angle = atan2(last_move_direction.x, last_move_direction.y)
		var dir_index = int((angle + PI * 7/8) / (PI / 4)) % 8
		var dir_suffix = DIRECTIONS_8[dir_index]
		
		var full_anim = anim_base + "_" + dir_suffix
		
		if animation_sprite.frames.has_animation(full_anim):
			animation_sprite.play(full_anim)
		elif animation_sprite.frames.has_animation(anim_base):
			animation_sprite.play(anim_base)
	else:
		if animation_sprite.frames.has_animation(anim_base + "_down"):
			animation_sprite.play(anim_base + "_down")
		elif animation_sprite.frames.has_animation(anim_base):
			animation_sprite.play(anim_base)

func _on_attack_area_body_entered(body):
	if body.is_in_group("enemy") and body != self:
		body.take_damage(attack_damage, global_position)

func _on_interaction_area_body_entered(body):
	# Track interactable objects
	pass

func _on_interaction_area_body_exited(body):
	pass

func take_damage(amount: int, source_pos: Vector3):
	if is_dodging:
		return  # Invincibility during dodge
	
	health = max(0, health - amount)
	health_changed.emit(health, max_health)
	damage_taken.emit(amount, source_pos)
	
	if health <= 0:
		die()
	else:
		# Knockback
		var knock_dir = (global_position - source_pos).normalized()
		velocity += knock_dir * 5.0
		animation_sprite.play("hurt_down")

func heal(amount: int):
	health = min(max_health, health + amount)
	health_changed.emit(health, max_health)

func die():
	animation_sprite.play("die_down")
	set_physics_process(false)
	set_process_input(false)

func get_move_direction() -> Vector2:
	return Vector2(velocity.x, velocity.z).normalized()

func knockback(direction: Vector3, force: float):
	velocity += direction * force * knockback_resistance

func get_facing_direction() -> int:
	if last_move_direction == Vector2.ZERO:
		return 0
	var angle = atan2(last_move_direction.x, last_move_direction.y)
	return int((angle + PI * 7/8) / (PI / 4)) % 8