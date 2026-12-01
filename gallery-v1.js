/* =====================================================================
   Kose Bose – Gallery page redesign (gallery-v1)
   Page-specific behaviour, plain JavaScript (no libraries needed here).
   Everything runs inside one IIFE: no globals. Replaces, for this page
   only, what js/main.js did on the original (sticky-header shadow,
   back-to-top), adds an accessible mobile menu, and replaces the original
   inline full-screen image box with an accessible lightbox (keyboard,
   Esc, arrows, swipe, counter). Without JavaScript each photo link
   simply opens the full-size image.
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

    /* ---------- Lightbox ---------- */
    var links = Array.prototype.slice.call(doc.querySelectorAll("[data-kb-gallery-item]"));
    var dialog = doc.querySelector("[data-kb-lightbox]");
    if (!links.length || !dialog || typeof dialog.showModal !== "function") return; // fallback: links open the image

    var lbImg = dialog.querySelector("[data-kb-lb-img]");
    var lbCaption = dialog.querySelector("[data-kb-lb-caption]");
    var lbCount = dialog.querySelector("[data-kb-lb-count]");
    var btnClose = dialog.querySelector("[data-kb-lb-close]");
    var btnPrev = dialog.querySelector("[data-kb-lb-prev]");
    var btnNext = dialog.querySelector("[data-kb-lb-next]");
    var current = 0;
    var opener = null;

    function preload(i) {
        var link = links[(i + links.length) % links.length];
        var img = new Image();
        img.src = link.getAttribute("href");
    }

    function show(i) {
        current = (i + links.length) % links.length;
        var link = links[current];
        var thumb = link.querySelector("img");
        var alt = thumb ? thumb.getAttribute("alt") : "";
        // show the already-loaded thumbnail instantly, then swap in the full image
        if (thumb) lbImg.src = thumb.currentSrc || thumb.src;
        lbImg.alt = alt;
        var full = new Image();
        full.onload = function () {
            if (links[current] === link) lbImg.src = full.src;
        };
        full.src = link.getAttribute("href");
        lbImg.width = parseInt(link.getAttribute("data-full-width"), 10) || 0;
        lbImg.height = parseInt(link.getAttribute("data-full-height"), 10) || 0;
        lbCaption.textContent = alt;
        lbCount.textContent = (current + 1) + " / " + links.length;
        preload(current + 1);
        preload(current - 1);
    }

    function open(i, fromEl) {
        opener = fromEl || doc.activeElement;
        show(i);
        root.classList.add("kb-lb-open");
        dialog.showModal();
        btnClose.focus();
    }

    function close() {
        if (dialog.open) dialog.close();
    }

    dialog.addEventListener("close", function () {
        root.classList.remove("kb-lb-open");
        if (opener && opener.focus) opener.focus();
    });

    links.forEach(function (link, i) {
        link.addEventListener("click", function (e) {
            // let Ctrl/Cmd/middle clicks open the image in a new tab as usual
            if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
            e.preventDefault();
            open(i, link);
        });
    });

    btnClose.addEventListener("click", close);
    btnPrev.addEventListener("click", function () { show(current - 1); });
    btnNext.addEventListener("click", function () { show(current + 1); });

    dialog.addEventListener("keydown", function (e) {
        if (e.key === "ArrowLeft") { e.preventDefault(); show(current - 1); }
        else if (e.key === "ArrowRight") { e.preventDefault(); show(current + 1); }
        else if (e.key === "Home") { e.preventDefault(); show(0); }
        else if (e.key === "End") { e.preventDefault(); show(links.length - 1); }
    });

    // click on the dark background (outside the photo and buttons) closes it
    dialog.addEventListener("click", function (e) {
        if (e.target === dialog) close();
    });

    // swipe left / right on touch screens
    var startX = null;
    var startY = null;
    lbImg.addEventListener("pointerdown", function (e) {
        if (e.pointerType === "mouse") return;
        startX = e.clientX;
        startY = e.clientY;
    });
    lbImg.addEventListener("pointerup", function (e) {
        if (startX === null) return;
        var dx = e.clientX - startX;
        var dy = e.clientY - startY;
        startX = startY = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
    });
    lbImg.addEventListener("pointercancel", function () { startX = startY = null; });
})();
