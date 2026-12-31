<?php
/**
 * Karira cloud sync configuration.
 *
 * On your hosting (InfinityFree): client area → MySQL Databases → create a
 * database, then copy the credentials below. api.php creates its table
 * automatically on first use — no phpMyAdmin setup needed.
 */
return [
    // 'mysql'  = production (InfinityFree). 'sqlite' = local testing without MySQL.
    'driver' => 'mysql',

    'mysql' => [
        // From the hosting panel — usually sqlXXX.epizy.com / sqlXXX.byethost.com,
        // NOT localhost.
        'host' => 'sqlXXX.epizy.com',
        'name' => 'epiz_XXXXXX_karira',
        'user' => 'epiz_XXXXXX_karira',
        'pass' => '',
    ],

    'sqlite' => [
        // Local testing only: a SQLite file outside the web root.
        'path' => dirname(__DIR__) . '/.karira.sqlite',
    ],

    // Optional shared secret protecting the API. Leave '' to disable.
    // If set, put the same value in Admin → Data & backup → Cloud database → API key.
    'apiKey' => '',
];
