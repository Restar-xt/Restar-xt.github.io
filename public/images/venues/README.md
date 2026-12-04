# PAL venue artwork

`pal-vocab.json` contains an exact `venueNorm` mapping for all 20 sources. The shared
`PalVenueCover` uses paper title artwork, then venue artwork, then a readable text
fallback. DOI, existing article URLs and Google Patents links are shared across cards
and the details drawer. No unrelated publisher's image is substituted.

The Optics Express and IEEE TIM WebP files are resized copies of the journal artwork
already checked into `public/images/journals/`. Original colors are preserved.
Other sources currently use a neutral fallback (`assetStatus: awaiting-official-art`);
its color does not claim to be an official brand color. Official downloads could not
be completed in the restricted network environment.

To add artwork, save the official publication/university/office logo as WebP or SVG
under this directory (64–96px high, <=30KB), record its official source URL and
`image` path in `venues`, and change `assetStatus` to `official-art`. Do not recolor
or substitute a generic Optica logo for a journal-specific masthead. Then run:

```sh
npm install --no-save --package-lock=false sharp
node scripts/pal-venue-colors.mjs
```

Review the extracted background against the original artwork before committing.
All image pixels retain their original colors; only print output uses grayscale.
Per-paper PDF strips remain optional and are not generated without source PDFs.
