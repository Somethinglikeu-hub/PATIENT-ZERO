extends Node3D

func _ready():
	_build_ground()
	_set_camera()

func _build_ground():
	var ground = StaticBody3D.new()
	ground.name = "Ground"
	ground.position = Vector3(0, 0, 0)
	
	var collision = CollisionShape3D.new()
	var box_shape = BoxShape3D.new()
	box_shape.size = Vector3(100, 1, 100)
	collision.shape = box_shape
	ground.add_child(collision)
	
	var mesh_instance = MeshInstance3D.new()
	var plane_mesh = PlaneMesh.new()
	plane_mesh.size = Vector2(100, 100)
	plane_mesh.subdivide_depth = 10
	plane_mesh.subdivide_width = 10
	mesh_instance.mesh = plane_mesh
	
	var material = StandardMaterial3D.new()
	material.albedo_color = Color(0.3, 0.35, 0.25, 1)
	material.roughness = 0.9
	material.metallic = 0.0
	mesh_instance.material_override = material
	
	ground.add_child(mesh_instance)
	ground.add_child(collision)
	add_child(ground)

func _set_camera():
	# The camera is already in the scene as a child node
	# We just need to make sure it's positioned correctly
	pass