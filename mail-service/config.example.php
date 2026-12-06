<?php
// Copy to private/config.php ON THE SERVER ONLY. Never commit the real config.
return [
    'enabled' => false,
    'secret' => '', // At least 32 cryptographically random characters, shared with Apps Script.
    'admin_enabled' => false,
    'admin_origins' => ['https://inteamproducties.github.io'],
    'apps_script_url' => '', // Published /exec URL; no account-specific /u/ path.
    'admin_bridge_secret' => '', // Separate random secret; ADMIN_BRIDGE_SECRET in Apps Script.
    'daily_limit' => 100, // Conservative local ceiling, not a guarantee of one.com's allowance.
];
