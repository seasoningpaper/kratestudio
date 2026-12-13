# Character merge v0.7.2_r12

## Scope

Only the game is redesigned. The first existing placeholder in /works/ is filled with a game link, keeping the same article count, wrapper, search and gallery layout. All other page HTML is checked against 9e09649e98925fc5fae64028d8f2f9abd810b48b, permitting only r11 to r12 release-label changes. Site CSS, navigation JS, works CSS and other applications are unchanged. The game reuses the exact existing works header markup and site assets.

Removed the decorative bottom shadow, both side panels, collection text, tips, slogan and standalone footer. Only score, next, pause and speed remain in the playing HUD. Sound, help, fullscreen, best and restart live in the pause/start menu. Icons are vendored Lucide sources with their license; circle-help.svg is sourced from Lucide's circle-question-mark.svg. No custom inline icon paths remain in the game controls.

## Reference inspection and limitation

Reference: https://tkgames.jp/holo_watermelon.html

The entry page and Play Game link were opened in the browser. The Unity child tab repeatedly failed with Page.enable timeouts, including the documented alternate screenshot API. Therefore original gameplay was NOT successfully played, and no claim of playing multiple rounds is made.

Publicly retrieved index.html (6,926 bytes), TemplateData/style.css, fullscreen.js (907 bytes), and Build/melon.loader.js (20,672 bytes). The public loader uses Unity WebGL with separate melon.data, melon.framework.js and melon.wasm, with a 480x640 canvas. fullscreen.js fits its 3:4 aspect ratio to the viewport, subtracting 50 pixels from desktop height. CSS centers the desktop container and uses a fixed mobile container. These are public loading/display techniques; C# gameplay source, physics coefficients and Unity project assets are not available from that HTML, and are not claimed to have been recovered. Reference gameplay layout is compared against the user's supplied complete screenshot. No reference game art, binaries or analytics are shipped.

## Physics

Matter.js 0.20.0, vendored with MIT license. Replaced the previous infinite-inertia lock with 32-sided finite-inertia bodies. Evenly distributed flat support avoids the small-circle polygon's unstable initial vertex contact, while offset impacts produce actual angular velocity and rotation. Renderer uses body.angle directly. Merge preserves part of incoming linear and angular motion. World is 480x640, spawn y130, overflow y205, floor y620. Fixed 120 Hz steps, bounded frame time, body claims prevent duplicate merges. Newly dropped bodies have grace before stable overflow can cause loss.

## Display and QA

Canvas scales by available viewport size without the 400px cap. At 3840x2160 preview it measured approximately 1551x2068 before the final header-margin adjustment. Backing resolution follows displayed size and device pixel ratio, capped at 5x logical dimensions. The header-margin adjustment removes the 6px document overflow found in the 4K preview. 320/390/768 previews were inspected; phone game is aligned below the existing navigation. The earlier duplicate accessible title accidentally displayed beside the game was corrected with scoped screen-reader-only styles. Gameplay drops, off-centre rotation, score increments, pause and mobile start were checked through native browser input. Physical iPhone testing was not performed.

Tests cover four-body merge claims, bounds, cooldown, pause/reset, overflow grace, final-tier continuation, finite stress, pointer cancel, held key input, saved best, strict page scope, and real off-centre rotation while straight drops settle without drift.

## Original art

characters-r12.webp and paper-r12.webp were created using built-in image generation, not CLI and not human-commissioned illustration. Character brief deliberately uses simple ink lines, flat colors and small expressive eyes. r13 replaces atlas rectangle rendering with nine isolated transparent PNG sprites and sprites-r13.mjs dimensions. scripts/extract-merge-sprites.py reproducibly assigns the existing alpha components to their own character; --check verifies every emitted pixel and dimension. Canvas sprites and the NEXT preview use the same isolated files, preserve aspect ratio and centre the full bounds. No artwork is regenerated. This is a stylistic change, not a claim that generated artwork is hand drawn. Old characters.webp is removed.

Character generation prompt:
Production game sprite atlas, transparent background, one perfectly square image with EXACT 3 x 3 equally sized cells. Nine ORIGINAL different super-deformed anime girl HEAD ONLY sprites, centered one per cell, each fits within 75% of cell with transparent gaps. Visual direction: extremely simple charming Japanese doujin game doodles drawn in a computer painting app with a dry ink pen. Bold slightly irregular dark navy outlines, two or three FLAT colors per character, matte flat fills, NO shading gradients, NO rendering, NO glossy highlights, NO elaborate hair strands. Very small simple eyes (tiny ovals or wedges), funny asymmetric mouth expressions, large roughly drawn hair silhouette. NOT polished generic cute AI anime, not detailed sparkling eyes, not glossy hair, not 3D, not smooth vector geometric faces. Intentionally pared down, expressive, lively individual shapes, playful sketchy game stickers. Row-major characters: 1 mint bob with leaf clip, yellow small eyes, open happy mouth; 2 peach double-bun with pink ribbons, squinting happy eyes; 3 lavender short bob moon clip, sleepy purple eyes; 4 blue twin tails with white ribbons, excited blue eyes; 5 rose bob ruby eyes and tiny frown; 6 yellow fluffy bob flower clip smug expression; 7 dark navy shaggy bob yellow star clip surprised teal eyes; 8 silver bob and black cat ears with closed smiling eyes; 9 ice blue messy bob and blue cat ears purple ribbon with confident turquoise eyes. All faces front facing. Keep ears and hair within each cell. No necks, no bodies, no circles, no badges, no grid lines, no labels, no symbols outside heads, no text, no watermark. True transparent background.

Paper generation prompt: Asset type: softly hand drawn paper background texture for a Japanese doujin puzzle game. Portrait 5:8 composition. Very pale warm white textured drawing paper with oversized loose gingham/plaid checks in light sky blue, mint and a tiny bit of pale lavender. Uneven dry crayon strokes and translucent watercolor overlap, hand-painted uneven edges. Large checks, airy restrained pattern, VERY LOW contrast so game sprites and dark blue text remain readable. Most center area almost white, more painted checks at edges and corners. No characters, no objects, no interface frames, no buttons, no circles, no text, no numbers, no logos, no stars, no watermark. It is only background paper, not a mockup.

## Focus, pause visibility and subpixel seam review

Cloud Chrome successfully reconnected for this review. Reproduced a persistent 3px canvas focus-visible outline by pressing Space and then clicking the canvas: the browser kept its keyboard focus-visible state after the cancelled pointer default. Canvas input modality now hides this outline only for pointer input; keyboard/Tab focus still retains a visible outline. Verified both desktop and a 390px iframe.

Pause/start panels now use an opaque pale lavender fill with a darker scrim. Only rendered, already-dropped sprites receive a 0.45 logical-pixel edge bleed, scaled around the existing mass centre. Aim previews, source PNGs, core collision shapes, timing and scoring remain unchanged; this is antialias seam compensation, not a change to gameplay or a guarantee that natural hair concavities disappear.

The QA-only `/qa/merge-input/` harness records RAF deltas and HUD mutation counts. In a 390px iframe, 160 native cloud-browser clicks produced about 59.5 FPS over 26.9s, p95 16.7ms, max 66.7ms, two frames over 50ms. Pause image rebuilds, redundant next-image URL writes and canvas backing-store resets were all zero. This is desktop cloud Chrome at mobile layout width, not a physical iPhone/Android touch-performance measurement. The QA route is excluded from ordinary builds.

## r14 start/pause and requested splash

Removed the purple panel fill, border/outline and radius. Ready-state overlay is transparent; paused-state content stays unboxed over a pale wash. The opening image fades in and out over a total CSS duration of 0.5s. The user explicitly requested the Made With Unity graphic after being told that the game remains Canvas/Matter.js. This is a cosmetic splash only; it does not migrate the engine. Reduced-motion and image-error paths finish the intro without starting physics or blocking the Start control.

The unmodified transparent 415x100 graphic was downloaded from Unity's branding page asset: https://cdn.sanity.io/images/fuvbjjlp/production/ed8ae4aba799bd64a04b6dee9e9f4eaee5735bc6-415x100.png .

Reference check: opened https://tkgames.jp/holo_watermelon.html#google_vignette and clicked Play Game. The resulting Unity tab again failed browser attachment/screenshot with Page.enable timeout, so an actual original-game playthrough was not completed. Read its public index.html, TemplateData/style.css and fullscreen.js. These expose the Unity WebGL loader and compiled melon.data/framework.js/wasm paths, not original C# gameplay source or pause-screen implementation. No original game's character assets or binaries were copied.

Cloud preview verified transparent panel background, 0px border and no outline in ready/paused states. This session's cloud RAF sampling varied around 30–36 FPS in both the r13 baseline and r14 preview; it must not be presented as a new stable-60-FPS result.

## r15 scoped visual adjustment

Opening duration is 1.5s, including fades and a 30–70% full-opacity hold. The original 415x100 Unity image remains unchanged; rendering avoids unnecessary desktop enlargement and uses contrast-preserving interpolation where supported. No higher-resolution source was obtained, so this is not a new high-resolution asset.

The ready-state game title reuses the news heading's inherited font, 900 weight, white fill, #3273c4 stroke and #1bb6d8 offset. Paused content restores a #e1f1fa panel with a small radius, zero border, no outline or shadow. Only the merge-page navigation changes to black text and #20b9e6 hover, matching the footer. Existing selected navigation behavior is retained. Gameplay, physics, audio and other page layouts are unchanged. Cloud previews verified the 390px pause panel and desktop navigation colors.
