#!/usr/bin/env python3
"""Leid het zelfstandige beheer af van hetzelfde beheertemplate als de Sheet."""
from pathlib import Path
root = Path(__file__).resolve().parents[1]
source = (root / 'apps-script/Admin.html').read_text()
source = source.replace("let ADMIN_SESSION='<?= session ?>';", "let ADMIN_SESSION='';")
source = source.replace('<script>\n', '<script src="config.js"></script><script>window.JAMIE_ADMIN_STANDALONE=true;</script>\n<script>\n', 1)
(root / 'beheer-standalone.html').write_text(source)
(root / 'beheer.html').write_text(source)
print('Zelfstandig beheer gegenereerd op de vaste beheerlink en de alternatieve route.')
