/* MT - Sample Menus: open each full menu in its native <dialog> (Esc and focus return are handled by the browser). */
(function () {
    'use strict';

    function onClick(e) {
        var opener = e.target.closest('[data-sm-open]');
        if (opener) {
            var dialog = document.getElementById(opener.getAttribute('data-sm-open'));
            if (dialog && typeof dialog.showModal === 'function') {
                e.preventDefault();
                dialog.showModal();
                var close = dialog.querySelector('[data-sm-close]');
                if (close) { close.focus(); }
            }
            return;
        }
        var closer = e.target.closest('[data-sm-close]');
        if (closer) {
            var d = closer.closest('dialog');
            if (d) { d.close(); }
            return;
        }
        // click on the backdrop (the dialog element itself, outside the panel) closes it
        if (e.target.matches && e.target.matches('dialog.mtfe-sm__dialog')) {
            e.target.close();
        }
    }

    document.addEventListener('click', onClick);
})();
