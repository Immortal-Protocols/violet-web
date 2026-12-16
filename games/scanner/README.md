# Violet Scanner

[Try Scanner](https://violet-phone-studio.leanderlorenzo.chatgpt.site/scanner/) or download [index.html](index.html) and open it in a browser. The included cereal demo works offline. The video shows a photographed carton turning toward the viewer. Scanner reads its printed UPC from the video frames.

## Using the camera

Tap **Camera** and allow access. Center the barcode in the sketched corners. Tap **Camera** again to stop. Scanner releases the camera when it reads a code or when the page goes into the background. For live camera access use HTTPS or localhost.

Drag the handle to expand the result. Switch between one serving and 100 g or 100 ml when a serving is available. Open **Additives & flavors** to see what the ingredients list says. Community product records can be incomplete. Check the packaging for allergens and current ingredients.

Video frames stay on your device. The browser decodes EAN-8, EAN-13, UPC-A and UPC-E locally. For products other than the sample it looks up the barcode through Open Food Facts and may fetch a product image. The grid opens Violet’s public app collection.

## Building and testing

Run these commands in the scanner directory with Node 22 and npm.

```sh
npm ci
npm run build
npm test
```

The build embeds the decoder, fonts and demo media in one HTML file. The tests use an installed Chrome browser, generated barcode frames and a video stream. No physical camera or account is needed. To run the demo and controls test in WebKit, install Playwright WebKit and run `KIT=1 node test/scanner.cjs`.

- [scanner.js](src/scanner.js) manages camera lifetime, barcode lock, gestures and motion.
- [barcode.js](src/barcode.js) runs the decoder in a worker.
- [foods.js](src/foods.js) and [additives.js](src/additives.js) render serving sizes, nutrient values and label details.
- [marks.js](src/marks.js) and [sight.js](src/sight.js) draw the pen marks and moving viewfinder.

## Sources

The demo uses Amazon.com photographs of item B08222JNGD from [Amazon Berkeley Objects](https://registry.opendata.aws/amazon-berkeley-objects/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The images were cropped and applied to a 3D carton for the video. See [source photos](src/photos.json) and the [32 g serving label](https://amazon-berkeley-objects.s3.amazonaws.com/images/original/3f/3f27eb5f.jpg).

[Open Food Facts](https://world.openfoodfacts.org/data) supplies community product records and the additive taxonomy under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Product images use CC BY-SA. See [credits](src/CREDITS.txt), [Inter](src/inter-license.txt), [ZXing-WASM](src/ZXING-WASM-LICENSE.txt) and [ZXing-C++](src/ZXING-CPP-LICENSE.txt) for third-party notices.
