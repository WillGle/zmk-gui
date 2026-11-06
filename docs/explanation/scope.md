# Product and documentation scope

Status: Current. The editor is a web fork of ZMK Studio, primarily used with
Curve E. Other keyboards can work when firmware and the browser provide
compatible Studio capabilities. Layouts and behaviors come from firmware, so UI
changes should preserve the metadata-driven flow rather than hard-code one board.

The existing live-edit/explicit-Save boundary matters: a UI preview is not an
offline editing session. Firmware changes belong to the separate firmware repo.
Licensing and attribution remain in LICENSE, NOTICE and [FORK.md](../../FORK.md).

The documentation system separates instructions from evidence so that an old
passing build or completed audit is not mistaken for current device acceptance.
The [protocol](../PROTOCOL.md) is adapted from `open-branch`; this smaller repo
does not need its database inventories, multi-chapter SRS, sprint history or
release gates copied over. Add those structures only when there is actual work
requiring them. Existing fork history remains at its original path.
