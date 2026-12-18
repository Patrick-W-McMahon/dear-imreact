# Canvas2D

Canvas2D draws a host-owned list of sprites into logical scene coordinates. It
fits the scene proportionally inside the CSS box, accounts for device pixel
ratio with a backing-size cap, and clips to the scene bounds. Pass a loaded
image, generated canvas or another CanvasImageSource; the widget never
downloads assets. It redraws on prop or size changes and source load events.
For mutable sources, change `revision` whenever a repaint is needed.

Higher `layer` values draw in front; equal layers preserve array order. Use a
`crop` for an atlas cell or a named `animation` matching the sprite's
`animations` map. Pausing, a hidden document, and reduced-motion preferences
stop animation frames; static scenes don't run a frame loop. Switching the
named animation restarts it, and non-looping animations hold their last frame.

Opt in with `interactive: true` and an `onHit` handler. Clicks report the
frontmost eligible sprite and logical coordinates. Hit testing uses destination
rectangles, not transparent pixels. The canvas is a named image, not a keyboard
control; expose the same actions via ordinary controls as shown in the demo.
No editor, physics, remote asset pipeline or accessibility layers are built in.
