/*
| Classic (non-module) script.
| Module scripts are blocked on file:// pages, so app.js never runs.
| This file still runs there and tells the user how to open the tool.
*/
(function () {

    'use strict';

    if (window.location.protocol !== 'file:') {
        return;
    }

    document.addEventListener('DOMContentLoaded', function () {

        var errorMessage = document.getElementById('errorMessage');

        if (!errorMessage) {
            return;
        }

        errorMessage.textContent =
            'This tool cannot run from a local file (file://). ' +
            'Open it through a web server, for example http://localhost/Face-deduction-tool/index.html';

        errorMessage.hidden = false;
    });
})();
