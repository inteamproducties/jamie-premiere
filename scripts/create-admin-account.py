#!/usr/bin/env python3
"""Maak private Script Properties-configuratie; wachtwoord wordt nooit opgeslagen."""
import getpass
import hashlib
import json
import os
import secrets
import sys
from pathlib import Path

username = input('Gebruikersnaam: ').strip()
if not username or len(username) > 100:
    raise SystemExit('Ongeldige gebruikersnaam.')
password = getpass.getpass('Wachtwoord: ')
if not password:
    raise SystemExit('Een wachtwoord is vereist.')
salt = secrets.token_hex(32)
proof = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt.encode('utf-8'), 600000, 32).hex()
verifier = hashlib.sha256(('jamie-admin-login-v1\n' + salt + '\n' + proof).encode('utf-8')).hexdigest()
config = {'version': 1, 'username': username, 'salt': salt, 'iterations': 600000, 'hash': verifier}
output = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('/tmp/jamie-admin-account.json')
fd = os.open(output, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
with os.fdopen(fd, 'w') as f:
    json.dump(config, f, separators=(',', ':'))
print('Private accountconfiguratie aangemaakt. Bewaar deze buiten de repository.')
