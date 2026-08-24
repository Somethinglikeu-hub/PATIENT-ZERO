extends Node3D

@export var shelter_radius: float = 15.0
@export var wall_height: float = 4.0
@export var wall_thickness: float = 0.5
@export var door_width: float = 2.0
@export var door_height: float = 2.5

const PLAYER_SCENE = preload("res://scenes/player/player.tscn")
const UI_SCENE = preload("res://scenes/ui/game_ui.tscn")

func _ready():
	_build_shelter()
	_setup_lighting()
	_setup_collision()
	_spawn_player_and_ui()

func _spawn_player_and_ui():
	# Player spawns near the main core (center of shelter)
	var player = PLAYER_SCENE.instantiate()
	player.name = "Player"
	player.position = Vector3(0, 1.0, 2.0)
	add_child(player)
	
	# Camera follows player
	var cam = player.get_node_or_null("IsoCamera")
	if cam and cam.has_method("set_target"):
		cam.set_target(player)
	
	# HUD
	var ui = UI_SCENE.instantiate()
	ui.name = "GameUI"
	add_child(ui)
	
	# Wire player signals -> UI if both exist
	if player.has_signal("health_changed") and ui.has_method("set_health"):
		player.health_changed.connect(ui.set_health)
	if player.has_signal("stamina_changed") and ui.has_method("set_stamina"):
		player.stamina_changed.connect(ui.set_stamina)
	print("[ShelterLevel] Player + UI spawned OK")

func _build_shelter():
	_create_outer_walls()
	_create_floor()
	_create_ceiling()
	_create_main_core()
	_create_bedroom()
	_create_front_core()
	_create_entrance()
	_create_internal_doors()
	_add_props()

func _create_outer_walls():
	var walls = Node3D.new()
	walls.name = "OuterWalls"
	add_child(walls)
	var segments = 16
	var angle_step = TAU / segments
	var entrance_start = segments - 2
	for i in range(segments):
		if i >= entrance_start:
			continue
		var angle = i * angle_step
		var next_angle = (i + 1) * angle_step
		var start_pos = Vector3(cos(angle) * shelter_radius, 0, sin(angle) * shelter_radius)
		var end_pos = Vector3(cos(next_angle) * shelter_radius, 0, sin(next_angle) * shelter_radius)
		var wall = StaticBody3D.new()
		wall.name = "WallSegment_%d" % i
		var mesh = MeshInstance3D.new()
		var box = BoxMesh.new()
		var segment_length = (end_pos - start_pos).length()
		box.size = Vector3(segment_length, wall_height, wall_thickness)
		mesh.mesh = box
		var material = StandardMaterial3D.new()
		material.albedo_color = Color(0.25, 0.22, 0.2, 1)
		material.roughness = 0.9
		material.metallic = 0.1
		mesh.material_override = material
		wall.add_child(mesh)
		var center = (start_pos + end_pos) * 0.5
		wall.position = center
		wall.rotation.y = angle + PI/2
		var collision = CollisionShape3D.new()
		var col_shape = BoxShape3D.new()
		col_shape.size = Vector3(segment_length, wall_height, wall_thickness)
		collision.shape = col_shape
		wall.add_child(collision)
		walls.add_child(wall)

func _create_floor():
	var floor = StaticBody3D.new()
	floor.name = "Floor"
	var mesh = MeshInstance3D.new()
	var cylinder = CylinderMesh.new()
	cylinder.height = 0.2
	cylinder.top_radius = shelter_radius
	cylinder.bottom_radius = shelter_radius
	cylinder.radial_segments = 32
	mesh.mesh = cylinder
	var material = StandardMaterial3D.new()
	material.albedo_color = Color(0.18, 0.18, 0.16, 1)
	material.roughness = 0.95
	material.metallic = 0.05
	mesh.material_override = material
	floor.add_child(mesh)
	var collision = CollisionShape3D.new()
	var col_shape = CylinderShape3D.new()
	col_shape.height = 0.2
	col_shape.radius = shelter_radius
	collision.shape = col_shape
	floor.add_child(collision)
	floor.position = Vector3(0, -0.1, 0)
	add_child(floor)

func _create_ceiling():
	# Top-down isometric camera: skip solid ceiling so interior stays visible
	return
	var ceiling = Node3D.new()
	ceiling.name = "Ceiling"
	var mesh = MeshInstance3D.new()
	var cylinder = CylinderMesh.new()
	cylinder.height = 0.15
	cylinder.top_radius = shelter_radius
	cylinder.bottom_radius = shelter_radius
	cylinder.radial_segments = 32
	mesh.mesh = cylinder
	var material = StandardMaterial3D.new()
	material.albedo_color = Color(0.15, 0.13, 0.12, 1)
	material.roughness = 0.9
	material.metallic = 0.1
	mesh.material_override = material
	ceiling.add_child(mesh)
	ceiling.position = Vector3(0, wall_height, 0)
	add_child(ceiling)

func _create_main_core():
	var core = Node3D.new()
	core.name = "MainCore"
	core.set_meta("room_type", "main_core")
	var generator = StaticBody3D.new()
	generator.name = "Generator"
	var mesh = MeshInstance3D.new()
	var box = BoxMesh.new()
	box.size = Vector3(3.0, 3.5, 3.0)
	mesh.mesh = box
	var material = StandardMaterial3D.new()
	material.albedo_color = Color(0.3, 0.25, 0.15, 1)
	material.roughness = 0.7
	material.metallic = 0.6
	mesh.material_override = material
	generator.add_child(mesh)
	var collision = CollisionShape3D.new()
	var col_shape = BoxShape3D.new()
	col_shape.size = Vector3(3.0, 3.5, 3.0)
	collision.shape = col_shape
	generator.add_child(collision)
	var core_light = OmniLight3D.new()
	core_light.name = "CoreLight"
	core_light.light_color = Color(1.0, 0.6, 0.2)
	core_light.light_energy = 2.0
	core_light.omni_range = 8.0
	core_light.omni_attenuation = 1.5
	core_light.position = Vector3(0, 2.0, 0)
	generator.add_child(core_light)
	var pulse_script = GDScript.new()
	pulse_script.source_code = "extends OmniLight3D
func _process(delta):
	light_energy = 2.0 + sin(time * 3.0) * 0.5
"
	core_light.script = pulse_script
	core.add_child(generator)
	var fuel_cans = Node3D.new()
	fuel_cans.name = "FuelCans"
	for i in range(4):
		var angle = i * PI/2
		var can = StaticBody3D.new()
		can.name = "FuelCan_%d" % i
		var can_mesh = MeshInstance3D.new()
		var can_cyl = CylinderMesh.new()
		can_cyl.height = 0.5
		can_cyl.top_radius = 0.2
		can_cyl.bottom_radius = 0.2
		can_mesh.mesh = can_cyl
		var can_mat = StandardMaterial3D.new()
		can_mat.albedo_color = Color(0.4, 0.35, 0.2, 1)
		can_mat.roughness = 0.6
		can_mesh.material_override = can_mat
		can.add_child(can_mesh)
		can.position = Vector3(cos(angle) * 2.0, 0.25, sin(angle) * 2.0)
		var can_coll = CollisionShape3D.new()
		var can_col = CylinderShape3D.new()
		can_col.height = 0.5
		can_col.radius = 0.2
		can_coll.shape = can_col
		can.add_child(can_coll)
		fuel_cans.add_child(can)
	core.add_child(fuel_cans)
	var injection = StaticBody3D.new()
	injection.name = "InjectionMachine"
	var inj_mesh = MeshInstance3D.new()
	var inj_box = BoxMesh.new()
	inj_box.size = Vector3(1.2, 1.5, 0.8)
	inj_mesh.mesh = inj_box
	var inj_mat = StandardMaterial3D.new()
	inj_mat.albedo_color = Color(0.25, 0.2, 0.3, 1)
	inj_mat.roughness = 0.5
	inj_mat.metallic = 0.4
	inj_mesh.material_override = inj_mat
	injection.add_child(inj_mesh)
	injection.position = Vector3(2.5, 0.75, 2.5)
	var inj_coll = CollisionShape3D.new()
	var inj_col = BoxShape3D.new()
	inj_col.size = Vector3(1.2, 1.5, 0.8)
	inj_coll.shape = inj_col
	injection.add_child(inj_coll)
	var inj_light = OmniLight3D.new()
	inj_light.light_color = Color(0.2, 0.8, 1.0)
	inj_light.light_energy = 1.5
	inj_light.omni_range = 3.0
	inj_light.position = Vector3(0, 1.2, 0)
	injection.add_child(inj_light)
	core.add_child(injection)
	var workbench = StaticBody3D.new()
	workbench.name = "Workbench"
	var wb_mesh = MeshInstance3D.new()
	var wb_box = BoxMesh.new()
	wb_box.size = Vector3(3.0, 0.9, 1.2)
	wb_mesh.mesh = wb_box
	var wb_mat = StandardMaterial3D.new()
	wb_mat.albedo_color = Color(0.22, 0.2, 0.18, 1)
	wb_mat.roughness = 0.8
	wb_mesh.material_override = wb_mat
	workbench.add_child(wb_mesh)
	workbench.position = Vector3(-4.0, 0.45, -3.0)
	var wb_coll = CollisionShape3D.new()
	var wb_col = BoxShape3D.new()
	wb_col.size = Vector3(3.0, 0.9, 1.2)
	wb_coll.shape = wb_col
	workbench.add_child(wb_coll)
	core.add_child(workbench)
	core.position = Vector3(0, 0, 0)
	add_child(core)

func _create_bedroom():
	var room = Node3D.new()
	room.name = "Bedroom"
	room.set_meta("room_type", "bedroom")
	var bedroom_radius = 4.5
	var bedroom_center = Vector3(-shelter_radius * 0.5, 0, shelter_radius * 0.3)
	var back_wall = StaticBody3D.new()
	back_wall.name = "BackWall"
	var bw_mesh = MeshInstance3D.new()
	var bw_cyl = CylinderMesh.new()
	bw_cyl.height = wall_height
	bw_cyl.top_radius = bedroom_radius
	bw_cyl.bottom_radius = bedroom_radius
	bw_cyl.radial_segments = 16
	bw_mesh.mesh = bw_cyl
	var bw_mat = StandardMaterial3D.new()
	bw_mat.albedo_color = Color(0.22, 0.2, 0.18, 1)
	bw_mat.roughness = 0.9
	bw_mesh.material_override = bw_mat
	back_wall.add_child(bw_mesh)
	back_wall.position = bedroom_center
	var bw_coll = CollisionShape3D.new()
	var bw_col = BoxShape3D.new()
	bw_col.size = Vector3(bedroom_radius * 2, wall_height, bedroom_radius * 2)
	bw_coll.shape = bw_col
	back_wall.add_child(bw_coll)
	room.add_child(back_wall)
	for bed_idx in range(2):
		var bed = StaticBody3D.new()
		bed.name = "BunkBed_%d" % bed_idx
		var bed_mesh = MeshInstance3D.new()
		var bed_box = BoxMesh.new()
		bed_box.size = Vector3(2.0, 1.0, 1.0)
		bed_mesh.mesh = bed_box
		var bed_mat = StandardMaterial3D.new()
		bed_mat.albedo_color = Color(0.18, 0.16, 0.14, 1)
		bed_mat.roughness = 0.9
		bed_mesh.material_override = bed_mat
		bed.add_child(bed_mesh)
		bed.position = Vector3(bedroom_center.x + (-1.0 + bed_idx * 2.0), 0.5, bedroom_center.z - 2.0)
		var bed_coll = CollisionShape3D.new()
		var bed_col = BoxShape3D.new()
		bed_col.size = Vector3(2.0, 1.0, 1.0)
		bed_coll.shape = bed_col
		bed.add_child(bed_coll)
		room.add_child(bed)
	for i in range(2):
		var stand = StaticBody3D.new()
		stand.name = "Nightstand_%d" % i
		var s_mesh = MeshInstance3D.new()
		var s_box = BoxMesh.new()
		s_box.size = Vector3(0.5, 0.7, 0.5)
		s_mesh.mesh = s_box
		var s_mat = StandardMaterial3D.new()
		s_mat.albedo_color = Color(0.2, 0.18, 0.16, 1)
		s_mesh.material_override = s_mat
		stand.add_child(s_mesh)
		stand.position = Vector3(bedroom_center.x + (-1.25 + i * 2.5), 0.35, bedroom_center.z - 3.5)
		var s_coll = CollisionShape3D.new()
		var s_col = BoxShape3D.new()
		s_col.size = Vector3(0.5, 0.7, 0.5)
		stand.add_child(s_coll)
		var lamp = OmniLight3D.new()
		lamp.light_color = Color(1.0, 0.7, 0.3)
		lamp.light_energy = 0.8
		lamp.omni_range = 2.5
		lamp.position = Vector3(0, 0.7, 0)
		stand.add_child(lamp)
		room.add_child(stand)
	var table = StaticBody3D.new()
	table.name = "CenterTable"
	var t_mesh = MeshInstance3D.new()
	var t_box = BoxMesh.new()
	t_box.size = Vector3(1.2, 0.8, 1.2)
	t_mesh.mesh = t_box
	var t_mat = StandardMaterial3D.new()
	t_mat.albedo_color = Color(0.2, 0.18, 0.16, 1)
	t_mesh.material_override = t_mat
	table.add_child(t_mesh)
	table.position = Vector3(bedroom_center.x, 0.4, bedroom_center.z - 1.0)
	var t_coll = CollisionShape3D.new()
	var t_col = BoxShape3D.new()
	t_col.size = Vector3(1.2, 0.8, 1.2)
	t_coll.shape = t_col
	table.add_child(t_coll)
	room.add_child(table)
	var items = [
		{"name": "FirstAidKit", "size": Vector3(0.3, 0.2, 0.2), "color": Color(0.9, 0.2, 0.2), "pos": Vector3(-0.3, 0.9, -0.2)},
		{"name": "Flashlight", "size": Vector3(0.15, 0.15, 0.4), "color": Color(0.3, 0.3, 0.3), "pos": Vector3(0.2, 0.9, 0.1)},
		{"name": "Radio", "size": Vector3(0.3, 0.2, 0.25), "color": Color(0.25, 0.25, 0.25), "pos": Vector3(0.0, 0.9, 0.3)},
	]
	for item in items:
		var obj = StaticBody3D.new()
		obj.name = item["name"]
		var o_mesh = MeshInstance3D.new()
		var o_box = BoxMesh.new()
		o_box.size = item["size"]
		o_mesh.mesh = o_box
		var o_mat = StandardMaterial3D.new()
		o_mat.albedo_color = item["color"]
		o_mat.roughness = 0.7
		o_mesh.material_override = o_mat
		obj.add_child(o_mesh)
		obj.position = table.position + item["pos"]
		var o_coll = CollisionShape3D.new()
		var o_col = BoxShape3D.new()
		o_col.size = item["size"]
		o_coll.shape = o_col
		obj.add_child(o_coll)
		room.add_child(obj)
	room.position = Vector3(0, 0, 0)
	add_child(room)

func _create_front_core():
	var core = Node3D.new()
	core.name = "FrontCore"
	core.set_meta("room_type", "front_core")
	var storage = Node3D.new()
	storage.name = "Storage"
	for shelf_idx in range(3):
		var shelf = StaticBody3D.new()
		shelf.name = "Shelf_%d" % shelf_idx
		var s_mesh = MeshInstance3D.new()
		var s_box = BoxMesh.new()
		s_box.size = Vector3(2.5, 0.3, 1.0)
		s_mesh.mesh = s_box
		var s_mat = StandardMaterial3D.new()
		s_mat.albedo_color = Color(0.2, 0.18, 0.16, 1)
		s_mesh.material_override = s_mat
		shelf.add_child(s_mesh)
		shelf.position = Vector3(0, 0.8 + shelf_idx * 1.0, shelter_radius - 2.5)
		var s_coll = CollisionShape3D.new()
		var s_col = BoxShape3D.new()
		s_col.size = Vector3(2.5, 0.3, 1.0)
		s_coll.shape = s_col
		shelf.add_child(s_coll)
		storage.add_child(shelf)
		for item_idx in range(3):
			var item = StaticBody3D.new()
			item.name = "StorageItem_%d_%d" % [shelf_idx, item_idx]
			var i_mesh = MeshInstance3D.new()
			var i_box = BoxMesh.new()
			i_box.size = Vector3(0.4, 0.4, 0.3)
			i_mesh.mesh = i_box
			var i_mat = StandardMaterial3D.new()
			i_mat.albedo_color = Color(0.3 + shelf_idx * 0.1, 0.25, 0.2)
			i_mesh.material_override = i_mat
			item.add_child(i_mesh)
			item.position = Vector3(-1.0 + item_idx * 1.0, 1.1 + shelf_idx * 1.0, shelter_radius - 2.5)
			var i_coll = CollisionShape3D.new()
			var i_col = BoxShape3D.new()
			i_col.size = Vector3(0.4, 0.4, 0.3)
			i_coll.shape = i_col
			item.add_child(i_coll)
			storage.add_child(item)
	core.add_child(storage)
	var monitor = StaticBody3D.new()
	monitor.name = "RadiationMonitor"
	var m_mesh = MeshInstance3D.new()
	var m_box = BoxMesh.new()
	m_box.size = Vector3(1.0, 1.2, 0.3)
	m_mesh.mesh = m_box
	var m_mat = StandardMaterial3D.new()
	m_mat.albedo_color = Color(0.15, 0.15, 0.2, 1)
	m_mat.roughness = 0.4
	m_mat.metallic = 0.3
	m_mesh.material_override = m_mat
	monitor.add_child(m_mesh)
	monitor.position = Vector3(0, 0.6, shelter_radius - 3.5)
	var m_coll = CollisionShape3D.new()
	var m_col = BoxShape3D.new()
	m_col.size = Vector3(1.0, 1.2, 0.3)
	m_coll.shape = m_col
	monitor.add_child(m_coll)
	var screen_light = OmniLight3D.new()
	screen_light.light_color = Color(0.2, 1.0, 0.3)
	screen_light.light_energy = 0.5
	screen_light.omni_range = 2.0
	screen_light.position = Vector3(0, 0.6, 0.2)
	monitor.add_child(screen_light)
	core.add_child(monitor)
	core.position = Vector3(0, 0, 0)
	add_child(core)

func _create_entrance():
	var entrance_area = Node3D.new()
	entrance_area.name = "Entrance"
	var left = StaticBody3D.new()
	left.name = "LeftFrame"
	var l_mesh = MeshInstance3D.new()
	var l_box = BoxMesh.new()
	l_box.size = Vector3(wall_thickness, wall_height, 1.0)
	l_mesh.mesh = l_box
	var l_mat = StandardMaterial3D.new()
	l_mat.albedo_color = Color(0.25, 0.22, 0.2, 1)
	l_mesh.material_override = l_mat
	left.add_child(l_mesh)
	left.position = Vector3(-door_width/2 - wall_thickness/2, wall_height/2, shelter_radius)
	var l_coll = CollisionShape3D.new()
	var l_col = BoxShape3D.new()
	l_col.size = Vector3(wall_thickness, wall_height, 1.0)
	l_coll.shape = l_col
	left.add_child(l_coll)
	entrance_area.add_child(left)
	var right = StaticBody3D.new()
	right.name = "RightFrame"
	var r_mesh = MeshInstance3D.new()
	var r_box = BoxMesh.new()
	r_box.size = Vector3(wall_thickness, wall_height, 1.0)
	r_mesh.mesh = r_box
	r_mesh.material_override = l_mat
	right.add_child(r_mesh)
	right.position = Vector3(door_width/2 + wall_thickness/2, wall_height/2, shelter_radius)
	var r_coll = CollisionShape3D.new()
	var r_col = BoxShape3D.new()
	r_col.size = Vector3(wall_thickness, wall_height, 1.0)
	right.add_child(r_coll)
	entrance_area.add_child(right)
	var top = StaticBody3D.new()
	top.name = "TopFrame"
	var t_mesh = MeshInstance3D.new()
	var t_box = BoxMesh.new()
	t_box.size = Vector3(door_width + wall_thickness * 2, wall_thickness, 1.0)
	t_mesh.mesh = t_box
	t_mesh.material_override = l_mat
	top.add_child(t_mesh)
	top.position = Vector3(0, wall_height + wall_thickness/2, shelter_radius)
	var t_coll = CollisionShape3D.new()
	var t_col = BoxShape3D.new()
	t_col.size = Vector3(door_width + wall_thickness * 2, wall_thickness, 1.0)
	top.add_child(t_coll)
	entrance_area.add_child(top)
	var blast_door = StaticBody3D.new()
	blast_door.name = "BlastDoor"
	blast_door.set_meta("interactable", true)
	blast_door.set_meta("interaction_text", "Open Blast Door (E)")
	var d_mesh = MeshInstance3D.new()
	var d_box = BoxMesh.new()
	d_box.size = Vector3(door_width, door_height, wall_thickness * 2)
	d_mesh.mesh = d_box
	var d_mat = StandardMaterial3D.new()
	d_mat.albedo_color = Color(0.3, 0.25, 0.2, 1)
	d_mat.roughness = 0.4
	d_mat.metallic = 0.8
	d_mesh.material_override = d_mat
	blast_door.add_child(d_mesh)
	blast_door.position = Vector3(0, door_height/2, shelter_radius)
	var d_coll = CollisionShape3D.new()
	var d_col = BoxShape3D.new()
	d_col.size = Vector3(door_width, door_height, wall_thickness * 2)
	blast_door.add_child(d_coll)
	var door_script = GDScript.new()
	door_script.source_code = "extends StaticBody3D
@export var is_open: bool = false
@onready var mesh: MeshInstance3D = $MeshInstance3D

func _ready():
	set_process(false)

func interact(player):
	if is_open:
		return
	is_open = true
	set_process(true)

func _process(delta):
	var target_rot = PI/2 if is_open else 0
	rotation.y = lerp_angle(rotation.y, target_rot, delta * 3.0)
	if abs(rotation.y - target_rot) < 0.01:
		rotation.y = target_rot
		set_process(false)
"
	blast_door.script = door_script
	entrance_area.add_child(blast_door)
	for side in [-1, 1]:
		var light = OmniLight3D.new()
		light.light_color = Color(1.0, 0.2, 0.1)
		light.light_energy = 1.0
		light.omni_range = 3.0
		light.position = Vector3(side * (door_width/2 + 0.5), wall_height - 0.5, shelter_radius)
		var blink = GDScript.new()
		blink.source_code = "extends OmniLight3D
func _process(delta):
	visible = fmod(time, 1.0) < 0.5
"
		light.script = blink
		entrance_area.add_child(light)
	entrance_area.position = Vector3(0, 0, 0)
	add_child(entrance_area)

func _create_internal_doors():
	var door1 = StaticBody3D.new()
	door1.name = "Door_FrontToMain"
	door1.set_meta("interactable", true)
	door1.set_meta("interaction_text", "Open Door (E)")
	var d1_mesh = MeshInstance3D.new()
	var d1_box = BoxMesh.new()
	d1_box.size = Vector3(1.5, door_height, wall_thickness)
	d1_mesh.mesh = d1_box
	var d1_mat = StandardMaterial3D.new()
	d1_mat.albedo_color = Color(0.3, 0.25, 0.2, 1)
	d1_mesh.material_override = d1_mat
	door1.add_child(d1_mesh)
	door1.position = Vector3(0, door_height/2, shelter_radius * 0.2)
	var d1_coll = CollisionShape3D.new()
	var d1_col = BoxShape3D.new()
	d1_col.size = Vector3(1.5, door_height, wall_thickness)
	d1_coll.shape = d1_col
	door1.add_child(d1_coll)
	var door1_script = GDScript.new()
	door1_script.source_code = "extends StaticBody3D
@export var is_open: bool = false
func _ready(): set_process(false)
func interact(player):
	if not is_open:
		is_open = true
		set_process(true)
func _process(delta):
	var target = PI/2 if is_open else 0
	rotation.y = lerp_angle(rotation.y, target, delta * 3.0)
	if abs(rotation.y - target) < 0.01:
		rotation.y = target
		set_process(false)
"
	door1.script = door1_script
	add_child(door1)
	var door2 = StaticBody3D.new()
	door2.name = "Door_MainToBedroom"
	door2.set_meta("interactable", true)
	door2.set_meta("interaction_text", "Open Door (E)")
	var d2_mesh = MeshInstance3D.new()
	var d2_box = BoxMesh.new()
	d2_box.size = Vector3(1.2, door_height, wall_thickness)
	d2_mesh.mesh = d2_box
	d2_mesh.material_override = d1_mat
	door2.add_child(d2_mesh)
	door2.position = Vector3(-shelter_radius * 0.35, door_height/2, shelter_radius * 0.3)
	door2.rotation.y = -PI/2
	var d2_coll = CollisionShape3D.new()
	var d2_col = BoxShape3D.new()
	d2_col.size = Vector3(1.2, door_height, wall_thickness)
	d2_coll.shape = d2_col
	door2.add_child(d2_coll)
	var door2_script = GDScript.new()
	door2_script.source_code = "extends StaticBody3D
@export var is_open: bool = false
func _ready(): set_process(false)
func interact(player):
	if not is_open:
		is_open = true
		set_process(true)
func _process(delta):
	var target = PI/2 if is_open else 0
	rotation.y = lerp_angle(rotation.y, target, delta * 3.0)
	if abs(rotation.y - target) < 0.01:
		rotation.y = target
		set_process(false)
"
	door2.script = door2_script
	add_child(door2)

func _add_props():
	var vents = Node3D.new()
	vents.name = "Ventilation"
	for i in range(8):
		var angle = i * PI/4
		var vent = StaticBody3D.new()
		vent.name = "Vent_%d" % i
		var v_mesh = MeshInstance3D.new()
		var v_box = BoxMesh.new()
		v_box.size = Vector3(1.5, 0.3, 0.5)
		v_mesh.mesh = v_box
		var v_mat = StandardMaterial3D.new()
		v_mat.albedo_color = Color(0.2, 0.18, 0.16, 1)
		v_mesh.material_override = v_mat
		vent.add_child(v_mesh)
		vent.position = Vector3(cos(angle) * (shelter_radius - 1.0), wall_height - 0.15, sin(angle) * (shelter_radius - 1.0))
		vent.rotation.y = angle
		var v_coll = CollisionShape3D.new()
		var v_col = BoxShape3D.new()
		v_col.size = Vector3(1.5, 0.3, 0.5)
		v_coll.shape = v_col
		vent.add_child(v_coll)
		vents.add_child(vent)
	add_child(vents)
	var pipes = Node3D.new()
	pipes.name = "Pipes"
	for i in range(4):
		var angle = i * PI/2
		var pipe = StaticBody3D.new()
		pipe.name = "Pipe_%d" % i
		var p_mesh = MeshInstance3D.new()
		var p_cyl = CylinderMesh.new()
		p_cyl.height = wall_height - 0.5
		p_cyl.top_radius = 0.08
		p_cyl.bottom_radius = 0.08
		p_mesh.mesh = p_cyl
		var p_mat = StandardMaterial3D.new()
		p_mat.albedo_color = Color(0.35, 0.3, 0.25, 1)
		p_mat.roughness = 0.3
		p_mat.metallic = 0.7
		p_mesh.material_override = p_mat
		pipe.add_child(p_mesh)
		pipe.position = Vector3(cos(angle) * (shelter_radius - 0.3), (wall_height - 0.5)/2, sin(angle) * (shelter_radius - 0.3))
		pipes.add_child(pipe)
	add_child(pipes)
	var gear = [
		{"name": "GasMask", "pos": Vector3(-2.0, 0.2, 1.5), "size": Vector3(0.3, 0.3, 0.2), "color": Color(0.2, 0.2, 0.2)},
		{"name": "WaterFilter", "pos": Vector3(2.5, 0.3, -1.0), "size": Vector3(0.4, 0.5, 0.3), "color": Color(0.2, 0.3, 0.4)},
		{"name": "RadDetector", "pos": Vector3(-3.0, 0.2, -2.0), "size": Vector3(0.2, 0.3, 0.2), "color": Color(0.8, 0.6, 0.1)},
	]
	for g in gear:
		var obj = StaticBody3D.new()
		obj.name = g["name"]
		var o_mesh = MeshInstance3D.new()
		var o_box = BoxMesh.new()
		o_box.size = g["size"]
		o_mesh.mesh = o_box
		var o_mat = StandardMaterial3D.new()
		o_mat.albedo_color = g["color"]
		o_mat.roughness = 0.7
		o_mesh.material_override = o_mat
		obj.add_child(o_mesh)
		obj.position = g["pos"]
		var o_coll = CollisionShape3D.new()
		var o_col = BoxShape3D.new()
		o_col.size = g["size"]
		o_coll.shape = o_col
		obj.add_child(o_coll)
		add_child(obj)

func _setup_lighting():
	# Bright ambient so the shelter interior is readable
	var env = WorldEnvironment.new()
	var e = Environment.new()
	e.background_mode = Environment.BG_COLOR
	e.background_color = Color(0.08, 0.07, 0.09)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color(0.75, 0.72, 0.7)
	e.ambient_light_energy = 1.0
	env.environment = e
	add_child(env)
	var ambient = DirectionalLight3D.new()
	ambient.name = "AmbientLight"
	ambient.light_color = Color(1.0, 0.95, 0.85, 1)
	ambient.light_energy = 0.8
	ambient.rotation = Vector3(-PI/4, PI/4, 0)
	add_child(ambient)
	var accent_lights = [
		{"pos": Vector3(-3, 2, 3), "color": Color(0.2, 0.4, 0.8), "energy": 0.5, "range": 4},
		{"pos": Vector3(3, 2, -3), "color": Color(0.8, 0.3, 0.1), "energy": 0.4, "range": 4},
		{"pos": Vector3(0, 2, -4), "color": Color(0.1, 0.6, 0.2), "energy": 0.3, "range": 3},
	]
	for l in accent_lights:
		var light = OmniLight3D.new()
		light.light_color = l["color"]
		light.light_energy = l["energy"]
		light.omni_range = l["range"]
		light.position = l["pos"]
		light.omni_attenuation = 2.0
		add_child(light)

func _setup_collision():
	pass

func lerp_angle(from: float, to: float, weight: float) -> float:
	var diff = fmod(to - from + PI, TAU) - PI
	return from + diff * weight

