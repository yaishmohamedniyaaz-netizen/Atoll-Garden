# Gaadiyaa repaint

## Handle perspective follow-up

The far handle now reads shorter and higher on all five carts at 874 × 402. The draw code adjusts only the exposed far handle at image load. Its joint, the near handle, the tray, and both wheel contacts retain their positions.

- [Five-cart comparison](cart-before-after.png) against the previous repaint, with matching planted cells and the Hendhunu background.
- [Refreshed iPhone board](../pvz-feel-gemini/iphone-874x402.png), 874 × 402 viewport at 3×.
- [844 × 390 board comparison against `live-2026-12-08b`](../rig-output/cart-main-tag-844x390.png). Local review output.

This pass changes `src/world3d.js`, the two screenshots, and this report. The handle spacing is clearest in the crop. The art is for Yaish’s review.

All five requested checks passed. The rig check’s slowest sampled desktop frame was 5.90 ms.

## Original repaint

Built-in ImageGen repainted the wooden cart with both handles reaching left toward the porch. The near wheel is low in front and the farther wheel sits up and to the right. I keyed out the magenta background, including the gaps between spokes, and fitted the cutout to the original 372 × 172 canvas. The draw code places the new tire over the existing near-wheel ground contact. The fallback tiller points left too.

The repaint looks slightly brighter and the far wheel reads smaller at phone size. The art is for Yaish’s review.

The original game changes were in `assets/gaadiyaa-painted.png` and `src/world3d.js`.

All five requested checks passed. The first parallel run of the rig timing check exceeded its 8 ms frame limit. It passed when run alone, with a 5.40 ms maximum.

<details>
<summary>Final ImageGen prompt</summary>

Image 1 is the original gaadiyaa, the reference for the EXACT fixed board camera, contours, stroke weight and palette. Image 2 is an attempted repaint with correct handle direction but a camera error. Correct image 2 so it uses the original camera. It is critical that the far wheel appears approximately 8% of the overall cart width to the RIGHT of the near wheel center and about 40% of the image height higher on screen. Move the far wheel distinctly right and make it slightly smaller. Shift the far corners of the deck right, too. The near side's left deck corner must be further left than the far side's left corner. The short edges of the deck must slope strongly from lower-left (near) to upper-right (far), exactly like image 1. We should clearly see the wooden left short end as well as the near long side and bed top. Draw this same low Maldivian slatted wooden coconut cart, not mirrored. Put both handle tips at the left edge extending left from the two left corners, bed on the right. For a 100 by 46 thumbnail, the layout is: near wheel center x=68 y=33, far wheel center x=76 y=14, near-left bed corner x=44 y=26, far-left bed corner x=53 y=15, near-right bed corner x=95 y=26, far-right bed corner x=99 y=15. Two handles extend from the near-left and far-left corners to x=1, nearly horizontal, with one clearly above the other. Keep honey-brown planks and peg heads, dark brown ink, dark wood wheels with clean open spokes, and the small pile of shiny green coconuts in that same upper-left lit glossy painted cartoon style as image 1. Frame a single cart, full wheels and both complete handles, with some padding. Perfectly flat bright #FF00FF background including open gaps through spokes. No cast shadows, scene, text, or other objects.

</details>
