/* Kepler Station (KSCC13) Wiki navigation enhancements.
   Runs cleanly on stock mdBook without a vendored index.hbs template. */
(function () {
  var main = document.querySelector("#content > main");
  if (main && !document.querySelector(".sidetoc")) {
    var sidetoc = document.createElement("div");
    sidetoc.className = "sidetoc";
    var nav = document.createElement("nav");
    nav.className = "pagetoc";
    nav.setAttribute("aria-label", "On this page");
    sidetoc.appendChild(nav);
    main.insertBefore(sidetoc, main.firstChild);
  }
  if (main && !document.getElementById("subpage-footer")) {
    var footer = document.createElement("footer");
    footer.id = "subpage-footer";
    var label = document.createElement("p");
    label.textContent = "In this section";
    footer.appendChild(label);
    main.parentElement.appendChild(footer);
  }
})();

function updateActiveToc() {
  var activeHeader = null;
  var headers = document.getElementsByClassName("header");
  Array.prototype.forEach.call(headers, function (el) {
    if (el.href && window.pageYOffset + 90 >= el.offsetTop) {
      activeHeader = el;
    }
  });

  var pagetoc = document.getElementsByClassName("pagetoc")[0];
  if (!pagetoc) return;
  var links = pagetoc.querySelectorAll("a");
  links.forEach(function (link) {
    link.classList.remove("active");
    if (activeHeader && activeHeader.href === link.href) {
      link.classList.add("active");
    }
  });
}

window.addEventListener("load", function () {
  var active = document.querySelector(".chapter li a.active");
  if (active) {
    active.scrollIntoView({
      behavior: "auto",
      block: "center",
      inline: "nearest",
    });
  }

  /* Make sidebar part titles clickable links to each section's first page. */
  var partPages = {
    "Getting Started": "getting-started/how-to-play.html",
    "The World & Setting": "world/lore-and-overview.html",
    "Core Gameplay & Survival": "mechanics/sociostatic-stability.html",
    "Development & Community": "dev/contributing.html",
  };
  var root = typeof path_to_root === "string" ? path_to_root : "";
  document.querySelectorAll("#sidebar li.part-title").forEach(function (title) {
    var target = partPages[title.textContent.trim()];
    if (!target || title.querySelector("a")) return;
    var link = document.createElement("a");
    link.href = root + target;
    link.textContent = title.textContent.trim();
    title.textContent = "";
    title.appendChild(link);
  });

  /* Visible search trigger at the top of the sidebar. */
  var scrollbox = document.querySelector("#sidebar .sidebar-scrollbox");
  var toggle = document.getElementById("search-toggle");
  if (scrollbox && toggle && !document.querySelector(".wiki-sidebar-search")) {
    var searchBtn = document.createElement("button");
    searchBtn.type = "button";
    searchBtn.className = "wiki-sidebar-search";
    searchBtn.textContent = "Search the wiki";
    var hint = document.createElement("kbd");
    hint.textContent = "S";
    searchBtn.appendChild(hint);
    searchBtn.addEventListener("click", function () {
      var wrapper = document.getElementById("search-wrapper");
      if (wrapper && wrapper.classList.contains("hidden")) toggle.click();
      var bar = document.getElementById("searchbar");
      if (bar) bar.focus();
    });
    scrollbox.insertBefore(searchBtn, scrollbox.firstChild);
  }

  /* Breadcrumb trail ("You are here") derived from the sidebar structure. */
  var main = document.querySelector("#content > main");
  var home = document.querySelector(".chapter > li.chapter-item > a");
  if (active && main && home && active !== home && !document.querySelector(".wiki-trail")) {
    var currentItem = active.closest("li.chapter-item");
    var partTitle = null;
    if (currentItem) {
      var prev = currentItem.previousElementSibling;
      while (prev) {
        if (prev.classList.contains("part-title")) {
          partTitle = prev;
          break;
        }
        prev = prev.previousElementSibling;
      }
    }

    var trail = document.createElement("nav");
    trail.className = "wiki-trail";
    trail.setAttribute("aria-label", "You are here");

    var homeLink = document.createElement("a");
    homeLink.href = home.href;
    homeLink.textContent = home.textContent.trim();
    trail.appendChild(homeLink);

    var addDivider = function () {
      var div = document.createElement("span");
      div.className = "wiki-trail-divider";
      div.setAttribute("aria-hidden", "true");
      div.textContent = "\u203A";
      trail.appendChild(div);
    };

    if (partTitle) {
      addDivider();
      var partLink = partTitle.querySelector("a");
      if (partLink) {
        var pl = document.createElement("a");
        pl.href = partLink.href;
        pl.textContent = partLink.textContent.trim();
        trail.appendChild(pl);
      } else {
        var ps = document.createElement("span");
        ps.textContent = partTitle.textContent.trim();
        trail.appendChild(ps);
      }
    }

    addDivider();
    var here = document.createElement("span");
    here.setAttribute("aria-current", "page");
    here.textContent = active.textContent.trim();
    trail.appendChild(here);

    var sidetoc = main.querySelector(":scope > .sidetoc");
    main.insertBefore(trail, sidetoc ? sidetoc.nextSibling : main.firstChild);
  }

  /* Section sibling footer. */
  var footer = document.getElementById("subpage-footer");
  if (footer) {
    footer.style.display = "none";
    if (active && home && active !== home) {
      var li = active.closest("li.chapter-item");
      var sectionTitle = "Related guides";
      var siblings = [];
      if (li) {
        var cursor = li.previousElementSibling;
        while (cursor && !cursor.classList.contains("part-title")) {
          cursor = cursor.previousElementSibling;
        }
        if (cursor && cursor.classList.contains("part-title")) {
          sectionTitle = "More in " + cursor.textContent.trim();
          var next = cursor.nextElementSibling;
          while (next && !next.classList.contains("part-title")) {
            var a = next.querySelector(":scope > a");
            if (a) siblings.push(a);
            next = next.nextElementSibling;
          }
        }
      }
      if (siblings.length > 1) {
        var ol = document.createElement("ol");
        siblings.forEach(function (srcLink) {
          var item = document.createElement("li");
          var a = document.createElement("a");
          a.href = srcLink.href;
          a.textContent = srcLink.textContent.trim();
          if (srcLink === active) {
            a.setAttribute("aria-current", "page");
          }
          item.appendChild(a);
          ol.appendChild(item);
        });
        footer.querySelector("p").textContent = sectionTitle;
        footer.appendChild(ol);
        footer.style.display = "block";
      }
    }
  }

  /* Populate right-hand page table of contents. */
  var pagetoc = document.getElementsByClassName("pagetoc")[0];
  if (!pagetoc) return;

  var headers = document.getElementsByClassName("header");
  if (headers.length < 2) return;

  var tocHeading = document.createElement("div");
  tocHeading.className = "pagetoc-title";
  tocHeading.textContent = "On this page";
  pagetoc.appendChild(tocHeading);

  Array.prototype.forEach.call(headers, function (el) {
    if (!el.parentElement || el.parentElement.tagName === "H1") return;
    var link = document.createElement("a");
    var indent = "8px";
    switch (el.parentElement.tagName) {
      case "H3":
        indent = "20px";
        break;
      case "H4":
        indent = "32px";
        break;
      default:
        break;
    }
    if (el.text !== undefined && el.href !== undefined) {
      link.textContent = el.text;
      link.style.paddingLeft = indent;
      link.href = el.href;
      pagetoc.appendChild(link);
    }
  });

  updateActiveToc();
});

window.addEventListener("scroll", updateActiveToc, { passive: true });
