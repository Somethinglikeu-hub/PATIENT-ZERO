extends Node

func _ready():
	# Create the world scene programmatically
	var world_scene = Node3D.new()
	world_scene.name = "World"
	
	# Ground
	var ground = StaticBody3D.new()
	ground.name = "Ground"
	ground.position = Vector3(0, 0, 0)
	
	var collision = CollisionShape3D.new()
	var box_shape = BoxShape3D.new()
	box_shape.size = Vector3(200, 1, 200)
	collision.shape = box_shape
	ground.add_child(collision)
	
	var mesh_instance = MeshInstance3D.new()
	var plane_mesh = PlaneMesh.new()
	plane_mesh.size = Vector2(200, 200)
	plane_mesh.subdivide_depth = 20
	plane_mesh.subdivide_width = 20
	mesh_instance.mesh = plane_mesh
	
	var material = StandardMaterial3D.new()
	material.albedo_color = Color(0.25, 0.3, 0.2, 1)
	material.roughness = 0.9
	material.metallic = 0.0
	mesh_instance.material_override = material
	
	ground.add_child(mesh_instance)
	ground.add_child(collision)
	get_tree().current_scene.add_child(ground)
	
	# Camera
	var camera = Camera3D.new()
	camera.name = "IsoCamera"
	var camera_script = preload("res://scripts/components/iso_camera.gd").new()
	camera.script = camera_script
	get_tree().current_scene.add_child(camera)
	
	# Save scene
	var err = ResourceSaver.save(get_tree().current_scene, "res://scenes/world/world.tscn")
	if err == OK:
		print("World scene saved successfully!")
	else:
		print("Failed to save world scene: ", err)
	
	# Quit
	get_tree().quit()