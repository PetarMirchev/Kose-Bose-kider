/* =====================================================================
   Kose Bose – homepage redesign (index-v1)
   Page-specific behaviour. Everything runs inside one IIFE: no globals.
   Replaces, for this page only, what js/main.js did on the original
   (sticky-header shadow, back-to-top, header carousel, entrance effects)
   without touching js/main.js itself.
   ===================================================================== */
(function () {
    "use strict";

    var doc = document;
    var root = doc.documentElement;
    var body = doc.body;
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    body.classList.add("kb-js");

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

    /* ---------- Balloon photos: one gentle reveal ---------- */
    var revealEls = doc.querySelectorAll("[data-kb-reveal]");
    if (reduceMotion || !("IntersectionObserver" in window)) {
        Array.prototype.forEach.call(revealEls, function (el) { el.classList.add("is-visible"); });
    } else {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.2 });
        Array.prototype.forEach.call(revealEls, function (el) { io.observe(el); });
    }

    /* ---------- Header carousel (Owl Carousel, shared library) ---------- */
    var $ = window.jQuery;
    if (!$ || !$.fn || !$.fn.owlCarousel) return; // fallback CSS shows the first slide

    var $carousel = $("[data-kb-carousel]");
    if (!$carousel.length) return;

    function enhanceControls() {
        // Owl 2.2 renders arrows/dots as <div>s: make them real, labelled controls
        var $prev = $carousel.find(".owl-prev");
        var $next = $carousel.find(".owl-next");
        $prev.attr({ "aria-label": "Предишна снимка" });
        $next.attr({ "aria-label": "Следваща снимка" });

        $carousel.find(".owl-dot").each(function (i) {
            var $dot = $(this);
            if (this.tagName !== "BUTTON") {
                $dot.attr({ role: "button", tabindex: "0" });
            }
            $dot.attr("aria-label", "Снимка " + (i + 1));
            $dot.attr("aria-current", $dot.hasClass("active") ? "true" : "false");
        });
    }

    function syncSlides() {
        // Hide off-screen slides (and Owl's loop clones) from assistive tech
        $carousel.find(".owl-item").each(function () {
            var active = $(this).hasClass("active");
            $(this).attr("aria-hidden", active ? "false" : "true");
        });
        $carousel.find(".owl-dot").each(function () {
            $(this).attr("aria-current", $(this).hasClass("active") ? "true" : "false");
        });
    }

    $carousel.on("initialized.owl.carousel", function () {
        // defer so Owl has finished building nav/dots
        window.setTimeout(function () { enhanceControls(); syncSlides(); }, 0);
    });
    $carousel.on("changed.owl.carousel", function () {
        window.setTimeout(syncSlides, 0);
    });

    $carousel.owlCarousel({
        items: 1,
        loop: true,
        autoplay: !reduceMotion,
        autoplayTimeout: 5500,
        autoplayHoverPause: true,
        smartSpeed: reduceMotion ? 0 : 900,
        dots: true,
        nav: true,
        navElement: "button type=\"button\"",
        navText: [
            "<i class=\"fa fa-chevron-left\" aria-hidden=\"true\"></i>",
            "<i class=\"fa fa-chevron-right\" aria-hidden=\"true\"></i>"
        ]
    });

    // Keyboard support for the dots (Enter / Space)
    $carousel.on("keydown", ".owl-dot", function (e) {
        if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
            e.preventDefault();
            $(this).trigger("click");
        }
    });

    // Pause autoplay while a keyboard user is inside the carousel
    $carousel.on("focusin", function () { $carousel.trigger("stop.owl.autoplay"); });
    $carousel.on("focusout", function () {
        if (!reduceMotion) $carousel.trigger("play.owl.autoplay", [5500]);
    });

    // Re-apply enhancements if Owl rebuilds controls on resize
    $carousel.on("refreshed.owl.carousel", function () {
        window.setTimeout(function () { enhanceControls(); syncSlides(); }, 0);
    });
})();
