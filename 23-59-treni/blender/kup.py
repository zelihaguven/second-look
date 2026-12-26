"""Blender -> .glb -> tarayıcı yolunu deneyen küp.

Çalıştırma: blender -b -P blender/kup.py   (ya da `pip install bpy` olan bir Python ile)
"""
from pathlib import Path

import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cube_add(size=1)  # 1 birim = 1 metre
kup = bpy.context.object
kup.name = "Kup"

bevel = kup.modifiers.new("Yuvarlat", "BEVEL")
bevel.width = 0.08
bevel.segments = 3

malzeme = bpy.data.materials.new("Kirmizi")
malzeme.use_nodes = True
# #e5383b, doğrusal renk uzayında
malzeme.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.783, 0.040, 0.044, 1)
kup.data.materials.append(malzeme)

hedef = Path(__file__).resolve().parent.parent / "public" / "modeller" / "kup.glb"
bpy.ops.export_scene.gltf(filepath=str(hedef), export_format="GLB", export_apply=True)
print("Yazıldı:", hedef)
