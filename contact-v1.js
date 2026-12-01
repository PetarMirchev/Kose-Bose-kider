/* =====================================================================
   Kose Bose – Contact page redesign (contact-v1)
   Page-specific behaviour, plain JavaScript (no libraries needed here).
   Everything runs inside one IIFE: no globals. Replaces, for this page
   only, what js/main.js did on the original (sticky-header shadow,
   back-to-top), adds an accessible mobile menu and a "copy e-mail
   address" button, without touching js/main.js itself.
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

    /* ---------- Copy e-mail address ---------- */
    var copyBtn = doc.querySelector("[data-kb-copy]");
    var copyLabel = doc.querySelector("[data-kb-copy-label]");
    var copyStatus = doc.querySelector("[data-kb-copy-status]");

    function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) {
            return navigator.clipboard.writeText(text);
        }
        // fallback for older browsers / non-HTTPS
        return new Promise(function (resolve, reject) {
            var ta = doc.createElement("textarea");
            ta.value = text;
            ta.setAttribute("readonly", "");
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            doc.body.appendChild(ta);
            ta.select();
            try {
                doc.execCommand("copy") ? resolve() : reject();
            } catch (err) {
                reject(err);
            }
            doc.body.removeChild(ta);
        });
    }

    if (copyBtn && copyLabel) {
        var original = copyLabel.textContent;
        var timer = null;
        copyBtn.addEventListener("click", function () {
            copyText(copyBtn.getAttribute("data-kb-copy")).then(function () {
                copyLabel.textContent = "Копирано!";
                copyBtn.classList.add("is-done");
                if (copyStatus) copyStatus.textContent = "Имейл адресът е копиран.";
            }, function () {
                copyLabel.textContent = "Копирайте ръчно";
                if (copyStatus) copyStatus.textContent = "Копирането не успя. Маркирайте адреса и го копирайте ръчно.";
            });
            window.clearTimeout(timer);
            timer = window.setTimeout(function () {
                copyLabel.textContent = original;
                copyBtn.classList.remove("is-done");
                if (copyStatus) copyStatus.textContent = "";
            }, 2500);
        });
    }
})();
