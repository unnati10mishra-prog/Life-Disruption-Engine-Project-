# Custom Blender (.glb) 3D Assets

Place exported `.glb` (glTF Binary) building models in this folder (`frontend/public/models/`), then reference them in LDE's **Assets** or **Edit Layout** inspector as:

```text
/models/your_building.glb
```

### Recommended Blender Export Settings
1. **Scale & Units:** `1 Blender unit = 1 meter`, `Y-Up` (glTF export default), origin placed at the **bottom center** of the building plinth (`Z=0` in Blender).
2. **Materials:** Use standard Principled BSDF (concrete, brick, steel, glass) and avoid overly saturated/neon emissives to preserve the architectural twin look.
3. **Export:** `File -> Export -> glTF 2.0 (.glb)`, check `Apply Modifiers` and `Include -> Selected Objects` (if exporting a single asset).
4. **Fallback Safety:** If a referenced `.glb` path is missing or fails to load, LDE automatically falls back to the building's procedural architectural massing without crashing.
