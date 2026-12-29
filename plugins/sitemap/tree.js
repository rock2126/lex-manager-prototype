function renderSitemapTree(nodes, depth = 0) {
    const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
    return nodes.map(node => {
        const folder = node.type === 'Folder';
        const branch = node.children && node.children.length > 0;
        const indent = (branch ? 9 : 19) + depth * 17;
        const icon = folder ? ' sitemapFolderIcon' : node.type === 'Flow' ? ' sitemapFlowIcon' : '';
        const label = '<span class="sitemapPageIcon' + icon + '"></span><span class="sitemapPageName">' + escape(node.pageName) + '</span>';
        const page = folder ? label : '<a class="sitemapPageLink" role="link" tabindex="0" nodeUrl="' + escape(node.url) + '">' + label + '</a>';
        const arrow = '<span class="sitemapMinus"></span>';
        const toggle = !branch ? '' : folder ? arrow : '<a class="sitemapPlusMinusLink">' + arrow + '</a>';
        const children = branch ? '<ul>' + renderSitemapTree(node.children, depth + 1) + '</ul>' : '';
        return '<li class="sitemapNode ' + (branch ? 'sitemapExpandableNode' : 'sitemapLeafNode') + '">' +
            '<div class="sitemapHover"><div class="sitemapPageLinkContainer' + (folder && branch ? ' sitemapPlusMinusLink' : '') +
            '" style="margin-left:' + indent + 'px">' + toggle + page + '</div></div>' + children + '</li>';
    }).join('');
}
