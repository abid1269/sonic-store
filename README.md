# Sonic — Sound & workspace

[Hosted application](https://abid-hussain-tokyo.prosperousebony1025.chatgpt.site/apps/sonic-store/)

## Local setup

Install PHP 8.2+ with pdo_mysql. Create an empty MySQL database (sonic) and a user with CREATE, INSERT, SELECT and UPDATE on that database. In a POSIX terminal set the connection variables, then run the local server.

    export SHOP_DSN='mysql:host=127.0.0.1;dbname=sonic;charset=utf8mb4'
    export SHOP_USER=sonic
    read -rs SHOP_PASS
    export SHOP_PASS
    php -S 127.0.0.1:8000 -t public router.php

The checkout records demo orders for pickup. No payment is taken. Orders are attached to the PHP session.

Open http://127.0.0.1:8000/ in a current browser. Run servers locally for development. For independent production hosting provide HTTPS, request limits and appropriate access controls.

## Acceptance check

Add an item, switch to Japanese, adjust quantity, confirm pickup and reload the receipt.

## Data

Browser session · Demo data only. The hosted variant uses a JavaScript Worker with D1. This repository runs the native backend locally. Browser cookies identify isolated demo workspaces. Use fictional entries only.

Fonts are bundled under public/OFL.txt.
