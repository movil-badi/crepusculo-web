# Derived classic identity assets

Canonical master (untouched, byte-for-byte):
- `../masters/rmc-classic-master-r01.5.11.svg`
- Expected SHA-256: `22bd9118d0ae79af5a9b1a6fc975ea26fd6716e6cb92c0e9d8ad4feb6987d18a`

Derived reversible asset:
- `rmc-classic-medallion-favicon.svg`: cropped circular `viewBox="74 68 462 462"` derivation of the canonical master SVG used solely as the browser favicon (`<link rel="icon">`). The underlying vector paths, gradients, and filters remain intact, and the public site itself displays the full canonical master SVG directly in the hero and footer.
