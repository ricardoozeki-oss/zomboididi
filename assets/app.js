(function () {
    "use strict";

    var pages = Array.prototype.slice.call(document.querySelectorAll(".wiki-page"));
    var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav-link[data-page]"));
    var searchInput = document.getElementById("wikiSearch");
    var searchClear = document.getElementById("searchClear");
    var searchKbd = document.getElementById("searchKbd");
    var searchPanel = document.getElementById("searchPanel");
    var searchResults = document.getElementById("searchResults");
    var sidebar = document.getElementById("sidebar");
    var backdrop = document.getElementById("sidebarBackdrop");
    var menuToggle = document.getElementById("menuToggle");
    var backToTop = document.getElementById("backToTop");
    var toast = document.getElementById("toastMsg");
    var mobileTitle = document.getElementById("mobileTitle");

    var pageOrder = pages.map(function (el) {
        return {
            id: el.id,
            title: el.getAttribute("data-title") || el.id,
            keywords: (el.getAttribute("data-keywords") || "").toLowerCase(),
            text: (el.textContent || "").replace(/\s+/g, " ").trim()
        };
    });

    function showToast(msg) {
        if (!toast) return;
        toast.textContent = msg;
        toast.classList.add("show");
        window.clearTimeout(showToast._t);
        showToast._t = window.setTimeout(function () {
            toast.classList.remove("show");
        }, 2000);
    }

    function setDrawer(open) {
        if (!sidebar || !backdrop) return;
        sidebar.classList.toggle("open", open);
        backdrop.classList.toggle("open", open);
    }

    function buildPager(activeId) {
        var idx = -1;
        for (var i = 0; i < pageOrder.length; i++) {
            if (pageOrder[i].id === activeId) {
                idx = i;
                break;
            }
        }
        var pager = document.getElementById("pagePager");
        if (!pager || idx < 0) return;

        var html = "";
        if (idx > 0) {
            var prev = pageOrder[idx - 1];
            html += '<a class="pager-link prev" href="#' + prev.id + '">' +
                '<span class="pager-label">Anterior</span>' +
                '<span class="pager-title">' + prev.title + '</span>' +
                '</a>';
        }
        if (idx < pageOrder.length - 1) {
            var next = pageOrder[idx + 1];
            html += '<a class="pager-link next" href="#' + next.id + '">' +
                '<span class="pager-label">Próxima</span>' +
                '<span class="pager-title">' + next.title + '</span>' +
                '</a>';
        }
        pager.innerHTML = html;
    }

    function activatePage(pageId, scrollTop) {
        var found = false;
        pages.forEach(function (el) {
            var active = (el.id === pageId);
            el.classList.toggle("active", active);
            if (active) found = true;
        });

        if (!found) {
            pageId = pageOrder[0].id;
            pages[0].classList.add("active");
        }

        navLinks.forEach(function (link) {
            link.classList.toggle("active", link.getAttribute("data-page") === pageId);
        });

        var current = pageOrder.find(function (p) { return p.id === pageId; });
        if (mobileTitle && current) {
            mobileTitle.textContent = current.title;
        }
        if (current) {
            document.title = current.title + " - Wiki ZomboiDidi";
        }

        buildPager(pageId);
        setDrawer(false);

        if (scrollTop !== false) {
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    }

    function routeFromHash() {
        var hash = (window.location.hash || "").replace(/^#/, "").trim();
        activatePage(hash || "inicio", hash !== "");
    }

    function normalize(str) {
        return (str || "").toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }

    function escapeHtml(str) {
        return (str || "").replace(/[&<>"']/g, function (ch) {
            return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch];
        });
    }

    function makeSnippet(text, rawQuery) {
        var normText = normalize(text);
        var normQ = normalize(rawQuery);
        var pos = normText.indexOf(normQ);
        if (pos < 0) return text.slice(0, 140) + (text.length > 140 ? "..." : "");
        var start = Math.max(0, pos - 48);
        var end = Math.min(text.length, pos + rawQuery.length + 92);
        return (start > 0 ? "..." : "") + text.slice(start, end) + (end < text.length ? "..." : "");
    }

    function runSearch() {
        var q = (searchInput.value || "").trim();
        var hasQ = q.length > 0;
        searchClear.style.display = hasQ ? "block" : "none";
        searchKbd.style.display = hasQ ? "none" : "block";

        if (!hasQ) {
            searchPanel.classList.remove("visible");
            navLinks.forEach(function (link) {
                link.style.display = "";
            });
            return;
        }

        var nq = normalize(q);
        var matches = [];

        pageOrder.forEach(function (p) {
            var hitTitle = normalize(p.title).indexOf(nq) >= 0;
            var hitKey = normalize(p.keywords).indexOf(nq) >= 0;
            var hitText = normalize(p.text).indexOf(nq) >= 0;
            if (hitTitle || hitKey || hitText) {
                matches.push({
                    id: p.id,
                    title: p.title,
                    snippet: makeSnippet(p.text, q)
                });
            }
        });

        navLinks.forEach(function (link) {
            var id = link.getAttribute("data-page");
            var matched = matches.some(function (m) { return m.id === id; });
            link.style.display = matched ? "" : "none";
        });

        if (matches.length === 0) {
            searchResults.innerHTML = '<p style="margin:0;color:var(--text-muted);font-size:0.9rem;">Nenhum resultado encontrado para "' +
                escapeHtml(q) + '".</p>';
        } else {
            searchResults.innerHTML = matches.map(function (m) {
                return '<a class="search-result" href="#' + m.id + '">' +
                    '<div class="search-result-title">' + escapeHtml(m.title) + '</div>' +
                    '<div class="search-result-snippet">' + escapeHtml(m.snippet) + '</div>' +
                    '</a>';
            }).join("");
        }

        searchPanel.classList.add("visible");
    }

    if (searchInput) {
        searchInput.addEventListener("input", runSearch);
    }

    if (searchClear) {
        searchClear.addEventListener("click", function () {
            searchInput.value = "";
            runSearch();
            searchInput.focus();
        });
    }

    if (searchResults) {
        searchResults.addEventListener("click", function (ev) {
            var target = ev.target.closest("a.search-result");
            if (target) {
                searchPanel.classList.remove("visible");
            }
        });
    }

    document.querySelectorAll(".toc-btn[data-jump]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            var targetId = btn.getAttribute("data-jump");
            var target = targetId && document.getElementById(targetId);
            if (target) {
                target.scrollIntoView({ behavior: "smooth", block: "start" });
            }
        });
    });

    if (backToTop) {
        backToTop.addEventListener("click", function () {
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    }

    document.addEventListener("keydown", function (ev) {
        if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "k") {
            ev.preventDefault();
            if (searchInput) searchInput.focus();
        } else if (ev.key === "/" && document.activeElement !== searchInput) {
            ev.preventDefault();
            if (searchInput) searchInput.focus();
        } else if (ev.key === "Escape") {
            setDrawer(false);
            if (document.activeElement === searchInput) {
                searchInput.blur();
            }
        }
    });

    if (menuToggle) {
        menuToggle.addEventListener("click", function () {
            setDrawer(!sidebar.classList.contains("open"));
        });
    }

    if (backdrop) {
        backdrop.addEventListener("click", function () {
            setDrawer(false);
        });
    }

    document.querySelectorAll(".copy-link-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
            var pageId = btn.getAttribute("data-copy");
            var url = window.location.href.split("#")[0] + "#" + pageId;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(url).then(function () {
                    showToast("Link da seção copiado.");
                }).catch(function () {
                    showToast("Copie pela barra de endereço.");
                });
            } else {
                showToast("Copie pela barra de endereço.");
            }
        });
    });

    window.addEventListener("hashchange", routeFromHash);
    routeFromHash();
})();
