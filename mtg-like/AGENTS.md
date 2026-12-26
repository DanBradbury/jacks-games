# Hearthbound card creation

Use this folder for the Little Champions family card set. Open `gallery/index.html` directly in a browser to see the cards at reading size. The three sheets in `art/color/` are the visual references for new work. Use the ink sheets in `art/ink/` for printable editions.

## Paint a moment the card can play

Choose one action that shows the ability at work. In Doorstep Guardian, a toddler plants both boots on a stone step with a round shield nearly as big as she is. In Cradle Witch, a mother pulls a nightmare from the air while her child sleeps. Give each variant its own gesture, prop, and setting. Keep faces, hands, and the prop readable at trading-card size.

Paint in traditional storybook gouache with visible brushwork, warm skin tones, jewel-toned cloth, and one strong light source. Torchlight on oak, moonlight on a map, and lightning behind a running figure belong in this world. Let the background explain the action. Keep the illustration free of lettering and frames. Card text and borders belong to the layout.

- **Lyla, age two.** Round toddler cheeks, curly brown pigtails, purple tunic. Give her the delight of figuring something out, an unexpectedly strong move, or a joke only she saw coming.
- **Jack, age five.** Tousled chestnut hair and green scarf. His speed and strength show in his whole body. Hearing Mommy call can matter just as much as winning a race.
- **Brianna, early thirties.** Brunette mother with a softly tapered jaw, chestnut waves or braids, and an oak-leaf clasp. Draw a freely imagined storybook character. Vary spectacles by scene. Her current role is a fiercely protective witch. Show who she protects and what her magic does for them. Salt at the threshold, a thread tied to a mitten, and a curse sent back by owl are good reference points.

## Assemble the gallery

The existing character sheets are 1536 × 1024 pixels, each with three columns and two rows of touching square illustrations. Read left to right, top to bottom. The first five panels are playable variants. The sixth is spare art. Match panel order across the color master, ink master, gallery JPEG, and card data. Keep faces and proportions intact when fitting new art.

`gallery/gallery.js` contains the card records and renderer. Each record holds hero, title, cost, ability name, rules, quote, power, toughness, frame tint, and optional type (defaults to Warrior / Fighter). The renderer currently assumes five consecutive records per hero and one JPEG per hero. For additional heroes or a different set size, update the filter and tile mapping together. Open the gallery, filter by character, and enlarge each new card to check its artwork, quote, and rules.

Write rules that name the trigger, target, effect, and duration where relevant. Prefer a short quote that sounds like the speaker. Keep “Yes mom.” on Doorstep Guardian and Homeward Hero, and “I’m not your secretary” on Hexmender when reissuing them. Keep the family’s original set names, symbols, and illustrations.

## Prepare print cards

Redraw the same scenes in black ink on white. Use clear outer contours, sparse hatching, white interiors, and simpler backgrounds. Keep expressions and protective gestures visible after reduction. Doorstep Guardian has a separate landscape ink master for its print card. Set titles, cost, type, rules, quote, and stats as sharp text separate from the illustration.

Use 63 × 88 mm cut dimensions for standard Magic sleeves. On US Letter, a centered three-by-three grid holds nine cards. Use fine shared cut lines, keep text inside the trim, and print at Actual Size (100%). For a one-of-each set, include each playable variant once. Render and review every PDF page before delivery.

## Files and editions

- `art/color/` and `art/ink/` hold full-resolution masters. `gallery/` holds the lightweight, self-contained browser edition.
- `print/` contains the current one-of-each collection, the five-card witch sheet, and the single-card and nine-up Doorstep Guardian editions.
- `archive/brianna/` preserves the previous queen designs, card text, and the three-copy playset that used those designs. Use the current witch sheets as Brianna’s default reference.
- The hosted gallery has a separate Sites checkout. Edit collection files here and sync the gallery files to the Site when publishing an update.
