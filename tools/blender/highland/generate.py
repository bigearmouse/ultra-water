"""Run in a fresh Blender background process with --factory-startup --python-exit-code 1."""
import sys
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
import terrain, landmarks, objects
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
terrain.build()
landmarks.build()
objects.build()
