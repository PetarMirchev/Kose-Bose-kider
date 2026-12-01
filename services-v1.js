/* =====================================================================
   Kose Bose – Services page redesign (services-v1)
   Page-specific behaviour, plain JavaScript (no libraries needed here).
   Everything runs inside one IIFE: no globals. Replaces, for this page
   only, what js/main.js did on the original (sticky-header shadow,
   back-to-top), adds an accessible mobile menu and a scroll-spy for the
   service jump links, without touching js/main.js itself.
   ===================================================================== */
(function () {
    "use strict";

    var doc = document;
    var root = doc.documentElement;
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- Sticky header shadow + back-to-top visibility ---------- */
    var header = doc.querySelector("[data-kb-header]");
    var topBtn = doc.querySelector("[data-kb-top]");
    var ticking = false;

    function onScroll() {
        var y = window.pageYOffset || root.scrollTop;
        if (header) header.classList.toggle("is-scrolled", y > 8);
        if (topBtn) topBtn.classList.toggle("is-visible", y > 500);
        ticking = false;
    }

    window.addEventListener("scroll", function () {
        if (!ticking) {
            window.requestAnimationFrame(onScroll);
            ticking = true;
        }
    }, { passive: true });
    onScroll();

    if (topBtn) {
        topBtn.addEventListener("click", function (e) {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
            // Move focus to the start of the content for keyboard users
            var main = doc.getElementById("kb-main");
            if (main) {
                main.setAttribute("tabindex", "-1");
                main.focus({ preventScroll: true });
            }
        });
    }

    /* ---------- Mobile menu ---------- */
    var menuBtn = doc.querySelector("[data-kb-menu-btn]");
    var nav = doc.querySelector("[data-kb-nav]");

    function setMenu(open) {
        if (!menuBtn || !nav) return;
        menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
        nav.classList.toggle("is-open", open);
    }

    if (menuBtn && nav) {
        menuBtn.addEventListener("click", function () {
            setMenu(menuBtn.getAttribute("aria-expanded") !== "true");
        });

        // Close with Escape and return focus to the toggle
        doc.addEventListener("keydown", function (e) {
            if ((e.key === "Escape" || e.key === "Esc") && nav.classList.contains("is-open")) {
                setMenu(false);
                menuBtn.focus();
            }
        });

        // Close after choosing a link or clicking outside
        nav.addEventListener("click", function (e) {
            if (e.target.closest("a")) setMenu(false);
        });
        doc.addEventListener("click", function (e) {
            if (nav.classList.contains("is-open") && !nav.contains(e.target) && !menuBtn.contains(e.target)) {
                setMenu(false);
            }
        });

        // Reset when the viewport grows to desktop
        var desktop = window.matchMedia("(min-width: 992px)");
        var onBreakpoint = function () { if (desktop.matches) setMenu(false); };
        if (desktop.addEventListener) desktop.addEventListener("change", onBreakpoint);
        else if (desktop.addListener) desktop.addListener(onBreakpoint);
    }

    /* ---------- Service index: highlight the section in view ---------- */
    var indexList = doc.querySelector("[data-kb-index-list]");
    var sections = doc.querySelectorAll("[data-kb-svc]");

    function setCurrent(id) {
        if (!indexList) return;
        var active = null;
        Array.prototype.forEach.call(indexList.querySelectorAll("a"), function (a) {
            var on = a.getAttribute("href") === "#" + id;
            if (on) {
                a.setAttribute("aria-current", "true");
                active = a;
            } else {
                a.removeAttribute("aria-current");
            }
        });
        // keep the active chip visible inside the horizontally scrolling bar
        if (active && indexList.scrollWidth > indexList.clientWidth) {
            var left = active.offsetLeft - (indexList.clientWidth - active.offsetWidth) / 2;
            if (indexList.scrollTo) indexList.scrollTo({ left: left, behavior: reduceMotion ? "auto" : "smooth" });
            else indexList.scrollLeft = left;
        }
    }

    // fade the bar's edge only when its links don't all fit
    function checkOverflow() {
        if (!indexList) return;
        indexList.classList.remove("is-overflowing");
        indexList.classList.toggle("is-overflowing", indexList.scrollWidth > indexList.clientWidth + 1);
    }
    checkOverflow();
    window.addEventListener("resize", checkOverflow);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(checkOverflow);

    if (indexList && sections.length && "IntersectionObserver" in window) {
        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) setCurrent(entry.target.id);
            });
        }, { rootMargin: "-45% 0px -50% 0px" });
        Array.prototype.forEach.call(sections, function (s) { spy.observe(s); });

        // clear the highlight above the first service
        window.addEventListener("scroll", function () {
            var first = sections[0].getBoundingClientRect().top;
            if (first > window.innerHeight * 0.5) setCurrent("");
        }, { passive: true });
    }
})();
