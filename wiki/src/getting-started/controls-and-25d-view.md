# Controls & 2.5D Tilted View

Kepler Station combines classic Space Station 13 controls with the shared `civ13-core` **2.5D `free_view` camera system**, letting you switch between traditional top-down 2D and a rotatable 2.5D tilted perspective at any time.

## Core Controls

Enable **Hotkey Mode** (<kbd>Tab</kbd> toggles hotkey mode vs. chat input) for responsive movement and combat.

### Movement & Hands

| Input | Action |
|---|---|
| <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or Arrow Keys | Move character |
| <kbd>X</kbd> | Swap active hand (left / right) |
| <kbd>Q</kbd> | Drop held item |
| <kbd>E</kbd> | Equip held item to the matching slot |
| <kbd>Z</kbd> | Activate / use item in active hand |
| <kbd>R</kbd> | Toggle **Throw** mode |
| <kbd>B</kbd> | Resist (break grabs, exit lockers, stop drop and roll) |
| <kbd>F</kbd> / <kbd>G</kbd> | Cycle **Intent** (Help, Disarm, Grab, Harm) |

### Interaction & Targeting

| Input | Action |
|---|---|
| **Left Click** | Interact with object, attack, or use held item |
| **Shift + Click** | Examine object, machine, or person (shows status, power settings, or stability readouts) |
| **Ctrl + Click** | Pull / drag an object or mob |
| **Alt + Click** | Context action (open adjacent turf menu, quick-toggle machinery, etc.) |
| **Middle Click** | Swap hands (or quick-use depending on client prefs) |

### Communication

| Input | Action |
|---|---|
| <kbd>T</kbd> | **Say** (in-character speech; prefix with `;` for common radio or `:letter` for department/faction radio) |
| <kbd>M</kbd> | **Me** (in-character emote) |
| <kbd>O</kbd> | **OOC** (out-of-character global chat) |
| <kbd>Y</kbd> | **Whisper** (quiet local speech) |

---

## 2.5D Tilted View (`free_view`)

Adopted from `valzargaming/civ13-core` in **PR #64**, Kepler Station includes an arbitrary-angle **2.5D view renderer** wired directly into the game's plane masters, dynamic lighting, and multi-Z structure helpers.

### Camera Verbs (OOC Tab)

Open the **OOC** tab in your command panel (or bind them in macros) to control the 2.5D view:

| Verb Name | Category | Effect |
|---|---|---|
| **Toggle 2.5D Tilted View** (`toggle_tilted_view`) | `OOC` | Switches between classic flat 2D view and tilted 2.5D perspective. |
| **Turn View Left** (`turn_view_left`) | `OOC` | Rotates the camera counter-clockwise by **45°**. |
| **Turn View Right** (`turn_view_right`) | `OOC` | Rotates the camera clockwise by **45°**. |
| **Reset View North** (`square_view`) | `OOC` | Snaps the camera back to standard North-up alignment. |

<div class="callout callout-info">
  <p class="callout-title">How 2.5D Geometry &amp; Lighting Work</p>
  <p>When tilted view is enabled, Kepler's <code>/datum/free_view/kepler</code> adapter raises walls, doors, windows, furniture, and upright creatures onto the dedicated <code>FREE_VIEW_TILT_PLANE</code> while keeping HUD and fullscreen overlays crisp and unrotated.</p>
</div>

### Supported 2.5D World Elements

- **Walls & Openings:** Closed wall turfs, dense doors, and window frames project upward with proper occlusion and lighting tint sampled from tile lighting corners.
- **Furniture & Structures:** Tables, chairs, beds, and closets render with 3D-style solid shapes (`TILT_SHAPE_TABLE`, `TILT_SHAPE_CHAIR`, `TILT_SHAPE_BOX`).
- **Stairs & Ladders:** Multi-Z stairs and ladders project directional climb geometry (`TILT_SHAPE_CLIMB`) so elevation transitions between bunker levels and surface exits read clearly.
- **Creature Depth Ordering:** Mobs and characters automatically re-sort by camera angle (`creature_depth`) so sprites overlap naturally as you rotate the viewport in 45° increments.
- **Automatic Movement Alignment:** Client direction updates automatically as you cross cardinal quadrants so directional movement stays intuitive when the map is rotated.
