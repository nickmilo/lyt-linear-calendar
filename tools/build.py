#!/usr/bin/env python3
"""The build is tools/build.mjs (Node, no dependencies), so Obsidian's review can rebuild main.js with `npm run build`.
This stays so `python3 tools/build.py` keeps working (the web app's sync-core.sh calls it)."""
import pathlib, subprocess, sys
sys.exit(subprocess.call(['node', str(pathlib.Path(__file__).resolve().parent / 'build.mjs')]))
