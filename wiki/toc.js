// Populate the sidebar
//
// This is a script, and not included directly in the page, to control the total size of the book.
// The TOC contains an entry for each page, so if each page includes a copy of the TOC,
// the total size of the page becomes O(n**2).
class MDBookSidebarScrollbox extends HTMLElement {
    constructor() {
        super();
    }
    connectedCallback() {
        this.innerHTML = '<ol class="chapter"><li class="chapter-item affix "><a href="index.html">Kepler Station Wiki</a></li><li class="chapter-item affix "><li class="part-title">Getting Started</li><li class="chapter-item "><a href="getting-started/how-to-play.html">How to Play &amp; Connect</a></li><li class="chapter-item "><a href="getting-started/controls-and-25d-view.html">Controls &amp; 2.5D Tilted View</a></li><li class="chapter-item "><a href="getting-started/tgui5-interface.html">TGUI 5 Interface Guide</a></li><li class="chapter-item affix "><li class="part-title">The World &amp; Setting</li><li class="chapter-item "><a href="world/lore-and-overview.html">Lore &amp; Overview</a></li><li class="chapter-item "><a href="world/romulus-facility.html">Romulus Facility Guide</a></li><li class="chapter-item "><a href="world/factions-and-roles.html">Factions, Roles &amp; Departments</a></li><li class="chapter-item affix "><li class="part-title">Core Gameplay &amp; Survival</li><li class="chapter-item "><a href="mechanics/character-and-skills.html">Character Creation, Origins &amp; Soft Skills</a></li><li class="chapter-item "><a href="mechanics/sociostatic-stability.html">Sociostatic Stability &amp; Bleach Protocol</a></li><li class="chapter-item "><a href="mechanics/outpost-systems.html">Outpost Systems &amp; Strategic Machinery</a></li><li class="chapter-item "><a href="mechanics/dealernet-and-economy.html">Dealernet, Dead Drops &amp; Economy</a></li><li class="chapter-item "><a href="mechanics/dynamic-director.html">Dynamic Director &amp; Outpost Modifiers</a></li><li class="chapter-item affix "><li class="part-title">Development &amp; Community</li><li class="chapter-item "><a href="dev/contributing.html">Contributing &amp; Developer Links</a></li></ol>';
        // Set the current, active page, and reveal it if it's hidden
        let current_page = document.location.href.toString().split("#")[0].split("?")[0];
        if (current_page.endsWith("/")) {
            current_page += "index.html";
        }
        var links = Array.prototype.slice.call(this.querySelectorAll("a"));
        var l = links.length;
        for (var i = 0; i < l; ++i) {
            var link = links[i];
            var href = link.getAttribute("href");
            if (href && !href.startsWith("#") && !/^(?:[a-z+]+:)?\/\//.test(href)) {
                link.href = path_to_root + href;
            }
            // The "index" page is supposed to alias the first chapter in the book.
            if (link.href === current_page || (i === 0 && path_to_root === "" && current_page.endsWith("/index.html"))) {
                link.classList.add("active");
                var parent = link.parentElement;
                if (parent && parent.classList.contains("chapter-item")) {
                    parent.classList.add("expanded");
                }
                while (parent) {
                    if (parent.tagName === "LI" && parent.previousElementSibling) {
                        if (parent.previousElementSibling.classList.contains("chapter-item")) {
                            parent.previousElementSibling.classList.add("expanded");
                        }
                    }
                    parent = parent.parentElement;
                }
            }
        }
        // Track and set sidebar scroll position
        this.addEventListener('click', function(e) {
            if (e.target.tagName === 'A') {
                sessionStorage.setItem('sidebar-scroll', this.scrollTop);
            }
        }, { passive: true });
        var sidebarScrollTop = sessionStorage.getItem('sidebar-scroll');
        sessionStorage.removeItem('sidebar-scroll');
        if (sidebarScrollTop) {
            // preserve sidebar scroll position when navigating via links within sidebar
            this.scrollTop = sidebarScrollTop;
        } else {
            // scroll sidebar to current active section when navigating via "next/previous chapter" buttons
            var activeSection = document.querySelector('#sidebar .active');
            if (activeSection) {
                activeSection.scrollIntoView({ block: 'center' });
            }
        }
        // Toggle buttons
        var sidebarAnchorToggles = document.querySelectorAll('#sidebar a.toggle');
        function toggleSection(ev) {
            ev.currentTarget.parentElement.classList.toggle('expanded');
        }
        Array.from(sidebarAnchorToggles).forEach(function (el) {
            el.addEventListener('click', toggleSection);
        });
    }
}
window.customElements.define("mdbook-sidebar-scrollbox", MDBookSidebarScrollbox);
