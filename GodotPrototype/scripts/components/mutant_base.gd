extends CharacterBody3D
class_name MutantBase

@export var move_speed: float = 5.0
@export var chase_speed: float = 8.0
@export var attack_damage: int = 20
@export var attack_range: float = 2.0
@export var attack_cooldown: float = 1.5
@export var detection_range: float = 12.0
@export var patrol_radius: float = 15.0
@export var max_health: int = 80
@export var xp_reward: int = 50

@onready var animation_sprite: AnimatedSprite3D = $AnimatedSprite3D
@onready var collision_shape: CollisionShape3D = $CollisionShape3D
@onready var detection_area: Area3D = $DetectionArea
@onready var attack_area: Area3D = $AttackArea

var health: int = 80
var state: int = 0
var target: Node3D = null
var patrol_center: Vector3
var patrol_target: Vector3 = Vector3.ZERO
var patrol_wait_timer: float = 0.0
var attack_timer: float = 0.0
var last_move_direction = Vector2.ZERO

signal health_changed(current, max)
signal died(xp_reward, position)
signal player_detected(player)
signal player_lost()

enum State { PATROL, CHASE, ATTACK, STUNNED, DEAD }

func _ready():
	health = max_health
	patrol_center = global_position
	detection_area.connect("body_entered", _on_detection_body_entered)
	detection_area.connect("body_exited", _on_detection_body_exited)
	attack_area.connect("body_entered", _on_attack_area_body_entered)
	
	health_changed.emit(health, max_health)
	_set_random_patrol_target()

func _physics_process(delta: float):
	if state == State.DEAD:
		return
	
	_handle_timers(delta)
	
	match state:
		State.PATROL:
			_handle_patrol(delta)
		State.CHASE:
			_handle_chase(delta)
		State.ATTACK:
			_handle_attack(delta)
		State.STUNNED:
			velocity = Vector3.ZERO
	
	_update_animation()
	move_and_slide()

func _handle_timers(delta: float):
	if attack_timer > 0:
		attack_timer -= delta

func _set_random_patrol_target():
	var angle = randf() * PI * 2
	var distance = randf() * patrol_radius
	patrol_target = patrol_center + Vector3(cos(angle) * distance, 0, sin(angle) * distance)

func _handle_patrol(delta: float):
	if patrol_target == Vector3.ZERO or global_position.distance_to(patrol_target) < 1.0:
		patrol_wait_timer += delta
		if patrol_wait_timer >= 3.0:
			_set_random_patrol_target()
			patrol_wait_timer = 0.0
		return
	
	patrol_wait_timer = 0.0
	var dir = (patrol_target - global_position).normalized()
	velocity.x = move_speed * dir.x
	velocity.z = move_speed * dir.z
	velocity.y = 0
	last_move_direction = Vector2(dir.x, dir.z)

func _handle_chase(delta: float):
	if not target or not is_instance_valid(target):
		state = State.PATROL
		return
	
	var distance = global_position.distance_to(target.global_position)
	
	if distance > detection_range * 1.5:
		state = State.PATROL
		return
	
	if distance <= attack_range:
		state = State.ATTACK
		return
	
	var dir = (target.global_position - global_position).normalized()
	velocity.x = chase_speed * dir.x
	velocity.z = chase_speed * dir.z
	velocity.y = 0
	last_move_direction = Vector2(dir.x, dir.z)

func _handle_attack(delta: float):
	if not target or not is_instance_valid(target):
		state = State.CHASE
		return
	
	var distance = global_position.distance_to(target.global_position)
	
	if distance > attack_range:
		state = State.CHASE
		return
	
	velocity = Vector3.ZERO
	
	if attack_timer <= 0:
		attack_timer = 1.5
		animation_sprite.play("attack_" + dir_suffix())
		# Attack dealt via attack area

func _update_animation():
	if not animation_sprite or animation_sprite.frames == null:
		return
	
	var speed = velocity.length()
	var anim_base = "idle"
	
	if state == State.CHASE:
		anim_base = "walk"
	elif state == State.ATTACK:
		anim_base = "attack"
	elif state == State.STUNNED:
		anim_base = "hurt"
	elif velocity.length() > 1.0:
		anim_base = "walk"
	
	if last_move_direction != Vector2.ZERO:
		var dir_suffix = dir_suffix()
		var full_anim = anim_base + "_" + dir_suffix()
		
		if animation_sprite.frames.has_animation(full_anim):
			animation_sprite.play(full_anim)
		elif animation_sprite.frames.has_animation(anim_base):
			animation_sprite.play(anim_base)

func dir_suffix() -> String:
	if last_move_direction == Vector2.ZERO:
		return "down"
	var angle = atan2(last_move_direction.x, last_move_direction.y)
	var dir_index = int((angle + PI * 7/8) / (PI / 4)) % 8
	var dirs = ["down", "down_right", "right", "up_right", "up", "up_left", "left", "down_left"]
	return dirs[dir_index]

func _on_detection_body_entered(body):
	if body.is_in_group("player"):
		target = body
		state = State.CHASE
		player_detected.emit(body)

func _on_detection_body_exited(body):
	if body == target:
		target = null
		player_lost.emit()

func _on_attack_area_body_entered(body):
	if body.is_in_group("player"):
		body.take_damage(attack_damage, global_position)

func take_damage(amount: int, source_pos: Vector3):
	health = max(0, health - amount)
	health_changed.emit(health, max_health)
	
	if health <= 0:
		die()
	else:
		state = State.STUNNED
		var knock_dir = (global_position - source_pos).normalized()
		velocity += knock_dir * 5.0
		animation_sprite.play("hurt_" + dir_suffix())
		# Brief stun
		var timer = Timer.new()
		timer.wait_time = 0.5
		timer.one_shot = true
		timer.connect("timeout", Callable(self, "_on_stun_end"))
		add_child(timer)
		timer.start()

func _on_stun_end():
	if state != State.DEAD:
		state = State.CHASE

func die():
	state = State.DEAD
	animation_sprite.play("die_" + dir_suffix())
	set_physics_process(false)
	set_process_input(false)
	died.emit(xp_reward, global_position)
	queue_free()