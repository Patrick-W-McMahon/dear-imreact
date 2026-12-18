# Diagram Canvas

An editable diagram surface for controlled positions and directed edges. Supply
stable unique node and edge IDs, logical positions in CSS pixels, and optional
selection. Keep state in the app and apply each `onMove` callback; the widget
shows a temporary preview during a drag and commits one movement on drop.
Dropped or keyboard-moved nodes remain inside the specified surface. A grid
spacing of 0 disables snapping; keyboard movement then uses a 4-pixel step.

Nodes are native buttons. Click or use Enter to select; arrows move the focused
node, and Shift+arrows move farther. The connection disclosure lists the source,
destination and supplied name for every valid edge. Diagram edges are visual
only. There is no graph execution, connection editor, pan/zoom, or persistence.
