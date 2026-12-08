# ADAS Studio

An offline-capable Progressive Web App for vehicle sensor layout and nominal horizontal coverage. All assets are bundled. The app has no build step or external runtime dependencies.

## Create a diagram

Start in **Map**. Tap **Near** for a 10 m reference radius and **All** to fit the visible sensors. **Add sensor** lets you browse by technology or search for a specific profile or mounting point. Choose **Sensors** to edit existing coverage. Drag a selected sensor’s wedge or aim arrow to rotate it. Adjust coverage width in the sensor editor. Range is fixed by the selected model. Use **Beam opacity** in the style panel to fade or strengthen coverage on the map and in PNGs. The style control switches between outlines, fills, overlap and single-sensor views. Use **Placement** for physical mounting diagrams, then tap **PNG** to export either view with its current framing and a legend with the complete sensor names.

## Install on iPhone

1. Open the published HTTPS address in Safari.
2. Tap Share, then **Add to Home Screen**. If available, turn on **Open as Web App**, then tap **Add**.
3. Open the icon online once. Wait for **Offline ready** before disconnecting.
4. Use **Options → Export garage** to keep a separate backup of designs.

[Apple installation guidance](https://support.apple.com/en-au/guide/iphone/iph42ab2f3a7/ios)

## Publish the ZIP on Cloudflare Pages

1. In the Cloudflare dashboard choose **Workers & Pages → Create application → Pages → Use direct upload**.
2. Create a project and upload the ZIP. Its root contains `index.html`, `app.webmanifest`, `sw.js` and the bundled assets.
3. Choose **Deploy site** and open the resulting HTTPS `.pages.dev` address.

A hosting account is needed to publish. Players can use the published static files without an app account. App installations and saved designs are scoped to the web address.

[Cloudflare Pages direct upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)

## Develop or update

Serve the extracted files over HTTP on localhost for development or HTTPS for installation. For example, run `python3 -m http.server 8080` from the extracted folder and open `http://localhost:8080`. A local file URL cannot register the service worker.

When releasing a revised build, change the `VERSION` in `sw.js` and update its bundled resource list if files are added or removed. Upload the entire static directory together. A waiting update appears under **Options**. The garage uses IndexedDB with a local-storage fallback. The cache version is separate from the garage schema.

From v6, export the design JSON in the old simulator, then import it from **Options**. Coordinates, direction and field of view are preserved. Installed range is taken from the selected model, including when opening older designs. Mounts are inferred from nearby v6 positions. The old schema did not preserve mounting-zone identity or custom labels in standard exports.

## Reading the diagrams

- Placement uses illustrative angles and physical mounting perspectives. Drag in Top view to freely position sensors in both horizontal axes.
- Coverage projects equal metres on both axes. Stacked markers are graphical clusters. Their sensors keep their actual origins.
- Overlap counts use geometric membership sampled at the current scale. The vehicle silhouette masks the overlap display.
- Sensor coverage is nominal. Elevation, body occlusion, target reflectivity, lighting, weather and perception software can change real detection.
- Product references and supplier test conditions are available in **Options → References**. Generic presets and camera ranges are design assumptions.

## Verification

Chromium browser checks covered five iPhone-sized portrait widths (320–440 CSS pixels), landscape and desktop. The checks exercised nine bodies, seven perspectives, nine starter designs, shared mounts, graphical editing, assemblies, four coverage modes, 64 installed cameras, v6 migration and export generation. A subsequent cache-only launch, edit and reload passed while the test origin's application assets were unavailable. An opt-in service worker update preserved the saved garage.

Independent checks covered 1° to 360° geometry, angle wrapping, off-centre origins, 0.1–600 m ranges, coincident geometry, storage fallback and corrupt data. WebKit, physical iPhone installation, the native iOS share sheet and the authenticated production install flow were unavailable for verification.

### Safari recovery

If Safari reports a service worker redirect error, visit `repair.html` on the published site in Safari while online. Use **Open ADAS Studio** after the update completes, or **Open ADAS Studio online** if the update is still running. This refreshes the app cache without deleting the saved garage.
