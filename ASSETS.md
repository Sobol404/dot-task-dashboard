# Assets and dependencies

- `worker/assets/rooms.webp`: original generated illustration of four generic rooms; no images of people, logos, external characters, source-site URLs, or identifying EXIF data. This is the default room art. The optional sample pack at `examples/neutral-theme/` contains sixteen original geometric robot WebP images (two characters × eight poses), locally generated for this public template. No third-party character art is bundled; import other art only if you have permission.
- `worker/mascots.js`: self-contained vector illustrations of generic original robots and an optional generic human character, with a neutral roster. Shapes, colors, and animation written directly in code. No copied character images, sprites, trademarked designs or external asset loading.
- UI icons: vector paths embedded in the template.
- Runtime: standard platform APIs, Node's built-in SQLite for local tests, supported Sites Worker/D1/MCP for hosting. No third-party npm package dependencies or externally loaded fonts.

Asset inspection found no visible third-party logos or characters. The owner authorized the [MIT License](LICENSE) for the original code and assets, including commercial reuse, to the extent of the copyright holder’s rights. Preserve the license notice. No third-party rights are claimed or granted.
