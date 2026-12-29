(() => {
    'use strict';
    const picker = document.querySelector('.picker');
    const select = document.getElementById('choose');
    const pages = Array.from(document.querySelectorAll('.sheets article'));
    const status = document.getElementById('announce');
    if (!pages.length || pages.length !== select.options.length) return;
    let current = 0;
    function open(index, announce = true) {
        current = (index + pages.length) % pages.length;
        select.selectedIndex = current;
        pages.forEach((page, n) => page.hidden = n !== current);
        const page = pages[current];
        page.querySelector('img').loading = 'eager';
        if (announce) {
            status.textContent = select.options[current].text + '. ' + page.querySelector('h3').textContent + '. ' + page.querySelector('p').textContent;
        }
    }
    function start() {
        const requested = pages.findIndex(page => page.id === location.hash.slice(1));
        if (requested >= 0) {
            open(requested, false);
            picker.scrollIntoView({block: 'start', behavior: 'instant'});
        } else if (!location.hash) open(0, false);
    }
    function change(index) {
        open(index);
        history.replaceState(null, '', '#' + pages[current].id);
    }
    document.getElementById('next').addEventListener('click', () => change(current + 1));
    document.getElementById('previous').addEventListener('click', () => change(current - 1));
    select.addEventListener('change', () => change(select.selectedIndex));
    picker.addEventListener('keydown', event => {
        if (event.target === select || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            change(current + (event.key === 'ArrowLeft' ? -1 : 1));
        }
    });
    open(0, false);
    picker.hidden = false;
    start();
    window.addEventListener('hashchange', start);
})();
