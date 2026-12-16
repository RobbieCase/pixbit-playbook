# PixBit Playbook

Playbook renders 64 × 32 cards for the living-room PixBit. The Oracle worker rotates the Los Angeles skyline clock, Sawtelle weather, and scores for the NFL, college football, NBA and MLB. It includes the current three-game weekend rotation and close-finish takeovers.

![Playbook clock, weather and scoreboard examples](preview.png)

## Preview and test offline

Download [Playbook-Screenbook.html](Playbook-Screenbook.html) and open it in a browser to explore 115 sample screens. The interactive preview uses sample data and works without a PixBit or credentials.

With Node.js 22 or newer, run the app tests and rebuild the screenbook from this repository. These commands do not contact the display.

```sh
npm test
npm run screenbook
```

The worker uses theScore on Oracle. See [settings.json](settings.json) for favorites, [rotation.mjs](rotation.mjs) for prioritization, [deck.mjs](deck.mjs) for timing, and [city.mjs](city.mjs) for the clock and weather artwork.

## Existing Oracle installation

This is the update package for an existing Playbook user service on Ubuntu. It assumes the service, Node runtime and private PixBit environment file are already configured on the VM. A Git push does not update the display.

To deploy from a Mac, set these values in your local shell. Use the same display ID as the private configuration on Oracle.

```sh
export PLAYBOOK_SSH_HOST='ubuntu@your-host'
export PLAYBOOK_SSH_KEY='/path/to/your/private-key'
export PIXBIT_DEVICE_ID='pixbit-your-id'
```

Keep the API token on the VM. The updater verifies the expected display, leaves unrelated scenes in place and opens no network ports.

## Push

Keep the display online. Leave the old Mac worker stopped. Run `zsh Push.command` from this folder in Terminal. The updater checks the existing installation, resources, data feeds, sleep window and Focus state. It stops if the feed trial is still open or another app has Focus. It can activate the currently muted Oracle Playbook once. After activation the worker respects subsequent dashboard mutes.

Keep Terminal open through the first rotation. Wait for the final LIVE message. That message means Oracle's service is active and the panel has reported a matching or newer configuration with a Playbook scene selected. A visual check is still needed for the physical logo colors and transitions. If the connection drops during installation, check the Oracle service before repeating the update.

## Display behavior

The normal minute has a 20-second LA clock, 10 seconds of current Sawtelle weather, a 10-second outlook for tomorrow through the following two days, and 20 seconds of sports. Game takeovers still use up to three consecutive 16-second sports cards. Kickoff and tip-off times are Pacific. The day, time and league share the footer so the records have room for a tie. The installer leaves unrelated scenes in place.

Open-Meteo provides modeled current temperature, daily high and low, local sunrise and sunset and the maximum hourly precipitation probability for each date at 34.04, -118.44. Current conditions refresh about every 15 minutes when the worker is active. Daytime hourly codes determine the outlook icon, with priority for storms, snow and sustained rain. The National Weather Service point forecast is the backup. Missing readings show dashes. After sunset the backup may only have future days. Forecasts expire after six hours and current readings after 30 minutes. The clock uses an estimated local solar calculation when dated solar data is absent. Sunrise and sunset each run from 25 minutes before to 25 minutes after the solar event. The morning golden hour runs from 25 to 85 minutes after sunrise. The evening golden hour runs from 85 to 25 minutes before sunset. The worker blends the sky and city colors on each minute refresh. The digits change between light and dark when the other color gives better contrast. City lights change at sunrise and sunset on the next clock refresh. Network or panel lag can delay the change.

The worker rasterizes text before sending packed RGB565 sprites. Each complete card, including both motion frames if present, is capped at 2,000 JSON bytes. The worker switches to stills below 24,000 bytes of reported free heap or with missing heap telemetry. A restart or less than 18,000 bytes triggers 15 minutes of simpler scenes and initials. Unknown marks also use an initial. These are conservative application thresholds. The display may still show Loading on refresh. The service waits on slow panel acknowledgements. Existing sleep and manual Focus controls still apply. To pause, mute one of the Playbook scenes in PixBit. To resume a stopped worker use Push.command with the panel awake.

## Roll back

Run `zsh Rollback.command` from this folder with the SSH variables above. The updater backs up the prior service and Playbook slots privately on Oracle. Rollback keeps unrelated scenes and checks the owning build. It also runs automatically if startup or panel verification fails after the service switch. If Oracle cannot reach PixBit at rollback, retry the command when connectivity returns. Keep the Mac worker off.

## Checks

Run `npm test` with Node 22 or newer. The included logo data is derived from the reviewed Playbook catalog. Artwork belongs to the respective teams. Team sources include ESPN and the Dodgers cap mark from MLB. The logos are bundled locally so the Oracle VM does not need to request them during live updates.
