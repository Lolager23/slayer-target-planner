# User-guide images

The PNGs are screenshots of the production app with synthetic `Example`
character data. Numbered boxes and labels are documentation overlays, not app
controls. The installation SVG is a diagram, not a screenshot of Windows or
GitHub. Each figure has equivalent written instructions and descriptive alt text.

`manifest.json` records the application version and labels for each capture.
Regenerate from the repository root after building:

```powershell
& '.\node_modules\electron\dist\electron.exe' '.\tools\docs\capture-user-guide.cjs'
```

The tool creates disposable user data under `.desktop-build/docs-guide/`, mocks
only the export/update boundary, and drives the real application controls. It
does not read real account exports, personal app storage or the Desktop copy.
Forecasts use 500 seeded trials, no blocks and the fixture's planning timings;
they are examples of the display rather than performance recommendations.
Import screens use a partial export with level-85 base skills; hunt/gear screens
use a separate full-access practice scenario with a small recorded bank. These
are synthetic examples of different workflows, not one player's session.

Review all images after regeneration. Dialog annotations must be inside the
dialog's top layer, and sticky toolbars need clear space above labelled fields.
The capture waits for equipment results and completed rendering before saving.

These images include the project's existing creature/item artwork. Attribution
and third-party terms remain in [THIRD_PARTY_NOTICES.txt](../../THIRD_PARTY_NOTICES.txt).
