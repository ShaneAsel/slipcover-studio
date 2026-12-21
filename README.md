# Slipcover

A cover editor for the shelf. Drop artwork onto a panel, position the type and export a PDF to print at actual size.

[Try the editor](https://shaneasel.github.io/slipcover-studio/)

![The cover editor with a VHS layout](docs/editor.png)

The editor includes VHS sleeves and face labels, DVD and Blu-ray wraps, cassette J-cards and labels, and CD disc labels, inserts and tray cards. Artwork stays in the browser. The editor requests web fonts from Google Fonts.

## Printing a sleeve

A VHS sleeve is 9.25 × 7.5 inches after trimming. The file includes another ⅛ inch on each edge for bleed, making a 9.5 × 7.75 inch PDF. Pink guides stay in the preview. The optional grid is part of the background and will print when enabled. Choose **Actual size** in the print dialog. Check a plain paper proof against your case before using card stock.

The [format table](src/formats.ts) holds physical measurements in inches. The renderer works at 300 pixels per inch. Use PDF for paper dimensions and PNG for a raster copy.

## Development

```sh
bun install --frozen-lockfile
bun run dev
```

Run `bun test`, `bun run lint` and `bun run build` before shipping.

Inspired by the [VHS slipcover maker](https://vhs.texs.org/en/slipcover).
