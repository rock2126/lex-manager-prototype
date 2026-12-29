(function () {
    const nav = document.getElementById('startupMenu');
    const query = new URLSearchParams(location.search);
    if (query.has('c') || (query.has('g') && !query.get('g').includes('1'))) nav.hidden = true;

    function select(event) {
        const toggle = event.target.closest('.sitemapPlusMinusLink');
        if (toggle) {
            const list = toggle.closest('li').lastElementChild;
            const open = list.style.display !== 'none';
            list.style.display = open ? 'none' : '';
            toggle.firstElementChild.className = open ? 'sitemapPlus' : 'sitemapMinus';
            return;
        }
        const link = event.target.closest('.sitemapPageLink');
        if (!link) return;
        const url = new URL(location.href);
        url.searchParams.delete('id');
        url.searchParams.set('p', link.getAttribute('nodeUrl').slice(0, -5));
        history.replaceState(null, '', url);
        nav.querySelector('.sitemapHighlight')?.classList.remove('sitemapHighlight');
        link.closest('.sitemapHover').classList.add('sitemapHighlight');
        nav.querySelector('output').textContent = link.textContent;
    }

    nav.addEventListener('click', select);
    nav.addEventListener('keydown', event => {
        if (event.key === 'Enter') select(event);
    });
})();
