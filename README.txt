AYUSH’S ROAD TRIP — COUNTDOWN VERSION

Open index.html in a modern browser to preview. The 3D scene uses the included Three.js file in vendor/.

ROUTE
Flower field → spooky lakeside → moonlit mountain lookout → seaside sunrise → fairground → hot-air balloon ride → bouquet stop → cake and birthday message.

GRAPHICS
All textures and models are generated in the browser by gfx.js, so there are no extra image files. If a device runs slowly, the page lowers its sharpness first and then turns shadows off.

DRIVER'S SEAT, SOUND AND ENDING
cockpit.js draws the first-person view (wheel, gloved hands, gauges, screen, mirror). fx.js generates all sound in the browser and runs the fireworks, name in lights and petal burst. Sound starts after pressing "Start the road trip"; the speaker button mutes it. On an iPhone, turn silent mode off to hear it.

SEASIDE SUNRISE
details.js adds the extra set-dressing to each stop (roadside poles and signs, windmill and butterflies, lake dock and bats, sand message and crabs, fair carts and carousel, party banner and gifts). Its signs and the sand message use friendName from config.js.

stops.js builds the fairground and the balloon ride; games.js holds the three fairground mini-games (ring toss, duck pond, high striker; each gets easier after a miss, so they can't be lost). Winning all three tickets unlocks the prize stall. In the balloon, hold the Burner button (or the Space bar) to rise and tap the glowing pins over the five places you visited. Edit all the wording under "fair" and "balloon" in config.js.

sea.js builds the beach stop between the lookout and the bouquet: four message bottles and one golden wish bottle. Edit the notes and wish wording under "sea" in config.js. Typed wishes are not saved or sent anywhere.

LOOKOUT
Five ringed, twinkling stars each open a birthday note and light up one letter of AYUSH. Edit the hint, button label and notes under "lookout" in config.js. The constellation letters themselves are drawn in app.js (GLYPHS).

PREVIEW BEFORE 19 DECEMBER
In your own local copy only, set countdownUnlock in config.js to a past date such as "2020-01-01T00:00:00Z", open index.html, then change it back to "2026-12-19T00:00:00Z" before publishing.

COUNTDOWN
The page counts down to 19 December 2026 at 00:00  . The birthday experience stays hidden and inactive until then. In December 2026, Morocco’s legal time is UTC, so the target instant in config.js is 2026-12-19T00:00:00Z.

To change the date, edit countdownUnlock in config.js using an ISO timestamp ending in Z (UTC), and update countdownLabel so the on-page date matches. The flowers and birthday messages remain editable in the same file.

ADD YOUR BOUQUET PHOTO
Put a portrait photo of red flowers with black wrapping in images/ and name it bouquet.jpg. The placeholder will be replaced automatically. Or change bouquetImage in config.js to your photo’s path.

PUBLISH ON NETLIFY
1. Unzip the download if needed.
2. Open https://app.netlify.com/drop.
3. Drag the whole unzipped folder (the one that directly contains index.html) onto the drop area. Keep index.html, config.js, gfx.js, post.js, cockpit.js, fx.js, sea.js, stops.js, details.js, games.js, app.js, vendor/, and images/ together; uploading only index.html will break the 3D scenes.
4. Netlify gives you a public preview URL to share. You can drag the folder again later to publish updates.

Netlify’s instructions: https://docs.netlify.com/deploy/create-deploys/


LITE MODE
A small "Lite" button sits under the sound button. Pressing it slightly reduces the graphics for slower computers (lower resolution, softer shadows, no contact shadows or sun rays, lighter anti-aliasing). The choice is remembered on that device. You can also start in Lite mode by setting lite: true in config.js, or by opening the site with ?lite on the end of the address.


FINAL VIDEO
The final card has a "One more thing…" button that opens a short funny clip (video/birthday.mp4, with video/birthday.webm as a backup). To use a different clip, replace those two files (or only the mp4) and keep the names. Edit the button and title text under finalVideo in config.js, or set file to "" to remove the button.
