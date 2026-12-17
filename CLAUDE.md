# Atoll Garden

@AGENTS.md

For motion work, follow **Animation work (including Claude)** in AGENTS.md first. Start in the motion lab, locate the gameplay event, and tune the shared profile before adding custom acting. Keep the existing art and approved gameplay intact unless the brief explicitly changes them.

The source of truth for abilities is src/data.js plus game.js. The reusable timing layer lives in src/motion.js. Test the real board with opus-test/check-motion.cjs and the two existing project checks. Show Yaish the result at phone size and leave merging to him.

For mobile controls, read **Board interaction and game flow** in AGENTS.md. Run `node opus-test/check-touch.cjs` after changing input, the camera, deck, tile guides or layout. Keep the moving art independent of the projected tile. Check changes on both sides of a tile boundary and after a reversal.

For new character prompts and revisions, follow [CHARACTERS.md](CHARACTERS.md). Use the prompt builder in `tools/plant-studies.html`. Keep the default garden available during a trial. Dhiggaa and Kattala are enabled by default. Use `?study=off` to compare the older roster.

For title routes, levels, seed banks and terrain, follow **Adding a crossing** in AGENTS.md. Run the island checks and the default seven-packet campaign after changing the shared board.
