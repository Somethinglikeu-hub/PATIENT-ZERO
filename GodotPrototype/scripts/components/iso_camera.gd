extends Camera3D
class_name IsoCamera

@export var follow_target: Node3D = null
@export var follow_speed: float = 10.0
@export var ortho_size: float = 12.0
@export var camera_angle_x: float = -45.0
@export var camera_angle_y: float = 45.0
@export var min_bounds: Vector2 = Vector2(-100, -100)
@export var max_bounds: Vector2 = Vector2(100, 100)
@export var smooth_rotation: bool = false

var _target_position: Vector3 = Vector3.ZERO

const CAM_OFFSET := Vector3(10, 14, 10)  # true isometric offset

func _ready():
	projection = PROJECTION_ORTHOGONAL
	size = ortho_size
	# Look down at 45 degrees like classic iso (angle measured from horizon)
	rotation = Vector3(deg_to_rad(-45.0), deg_to_rad(45.0), 0)
	
	if follow_target:
		_target_position = follow_target.global_position
		global_position = _target_position + CAM_OFFSET

func _physics_process(delta: float):
	if not follow_target:
		return
	
	var target_pos = follow_target.global_position
	_target_position.x = clamp(target_pos.x, min_bounds.x, max_bounds.x)
	_target_position.z = clamp(target_pos.z, min_bounds.y, max_bounds.y)
	_target_position.y = target_pos.y
	
	global_position = global_position.lerp(_target_position + CAM_OFFSET, follow_speed * delta)

func set_target(target: Node3D):
	follow_target = target
	if target:
		_target_position = target.global_position

func set_bounds(min: Vector2, max: Vector2):
	min_bounds = min
	max_bounds = max

func set_ortho_size(new_size: float):
	ortho_size = new_size
	size = new_size

func zoom(delta: float):
	ortho_size = clamp(ortho_size + delta, 5.0, 25.0)
	size = ortho_size