/**
 * MT Service Grid – GSAP Scroll Animations
 *
 * Reads data-mt-anim-* attributes from .mt-service-archive containers
 * and builds ScrollTrigger-driven timelines for cards + inner elements.
 */
(function () {
    'use strict';

    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
        return;
    }

    /* Disable animations on mobile */
    if (!window.matchMedia('(min-width: 992px)').matches) {
        return;
    }

    gsap.registerPlugin(ScrollTrigger);

    /* ------------------------------------------------------------------
       Preset → GSAP "from" values
    ------------------------------------------------------------------ */
    function getFrom(preset, dist) {
        var d = parseFloat(dist) || 60;
        var map = {
            'fade-up':    { autoAlpha: 0, y: d },
            'fade-down':  { autoAlpha: 0, y: -d },
            'fade-left':  { autoAlpha: 0, x: d },
            'fade-right': { autoAlpha: 0, x: -d },
            'zoom-in':    { autoAlpha: 0, scale: 0.8 },
            'zoom-out':   { autoAlpha: 0, scale: 1.2 },
            'flip-up':    { autoAlpha: 0, rotationX: 90, transformPerspective: 600 },
            'rotate-in':  { autoAlpha: 0, rotation: -15, y: d * 0.5 },
            'slide-up':   { y: d },
            'blur-in':    { autoAlpha: 0, filter: 'blur(12px)' },
            'fade-in':    { autoAlpha: 0 }
        };
        return map[preset] || { autoAlpha: 0, y: d };
    }

    /* Inner element selectors – order = stagger sequence */
    var INNER_SEL = '.mt-service-card-thumb, .mt-service-card-icon, .mt-service-card-number, .mt-service-card-title, .mt-service-card-desc, .mt-service-card-meta, .mt-service-card-link, .mt-service-card-arrow';

    /* ------------------------------------------------------------------
       Build animation for one .mt-service-archive
    ------------------------------------------------------------------ */
    function initArchive(container) {
        if (container.hasAttribute('data-mt-anim-init')) return;
        container.setAttribute('data-mt-anim-init', '1');

        var preset = container.getAttribute('data-mt-anim');
        if (!preset || preset === 'none') return;

        var duration      = parseFloat(container.getAttribute('data-mt-anim-duration')) || 0.8;
        var ease          = container.getAttribute('data-mt-anim-ease') || 'power2.out';
        var distance      = parseFloat(container.getAttribute('data-mt-anim-distance')) || 60;
        var useStagger    = container.getAttribute('data-mt-anim-stagger') === '1';
        var staggerDelay  = parseFloat(container.getAttribute('data-mt-anim-stagger-delay')) || 0.12;
        var triggerPct    = parseInt(container.getAttribute('data-mt-anim-trigger'), 10) || 85;
        var innerEnabled  = container.getAttribute('data-mt-anim-inner') === '1';
        var innerPreset   = container.getAttribute('data-mt-anim-inner-preset') || 'fade-up';
        var innerDelay    = parseFloat(container.getAttribute('data-mt-anim-inner-delay')) || 0.08;

        var items = container.querySelectorAll('.mt-service-grid-item');
        if (!items.length) return;

        var fromVals = getFrom(preset, distance);

        /* -- Set initial hidden state -- */
        gsap.set(items, fromVals);

        if (innerEnabled) {
            items.forEach(function (item) {
                var inners = item.querySelectorAll(INNER_SEL);
                if (inners.length) gsap.set(inners, getFrom(innerPreset, 30));
            });
        }

        /* -- Build master timeline (paused, triggered by ScrollTrigger) -- */
        var tl = gsap.timeline({
            scrollTrigger: {
                trigger: container,
                start: 'top ' + triggerPct + '%',
                once: true
            }
        });

        if (useStagger) {
            /* Stagger: all cards in sequence */
            tl.to(items, {
                autoAlpha: 1, x: 0, y: 0, scale: 1,
                rotation: 0, rotationX: 0, filter: 'blur(0px)',
                duration: duration,
                ease: ease,
                stagger: staggerDelay,
                clearProps: 'transform,filter'
            });

            if (innerEnabled) {
                /* For each card, animate inners starting after its card tween */
                items.forEach(function (item, i) {
                    var inners = item.querySelectorAll(INNER_SEL);
                    if (!inners.length) return;

                    // Each card's inner animation starts after its card finishes
                    var offset = staggerDelay * i + duration;
                    tl.to(inners, {
                        autoAlpha: 1, x: 0, y: 0, scale: 1,
                        filter: 'blur(0px)',
                        duration: 0.45,
                        ease: ease,
                        stagger: innerDelay,
                        clearProps: 'transform,filter'
                    }, offset);
                });
            }
        } else {
            /* No stagger: all cards animate together */
            tl.to(items, {
                autoAlpha: 1, x: 0, y: 0, scale: 1,
                rotation: 0, rotationX: 0, filter: 'blur(0px)',
                duration: duration,
                ease: ease,
                clearProps: 'transform,filter'
            });

            if (innerEnabled) {
                items.forEach(function (item) {
                    var inners = item.querySelectorAll(INNER_SEL);
                    if (!inners.length) return;

                    tl.to(inners, {
                        autoAlpha: 1, x: 0, y: 0, scale: 1,
                        filter: 'blur(0px)',
                        duration: 0.45,
                        ease: ease,
                        stagger: innerDelay,
                        clearProps: 'transform,filter'
                    }, duration * 0.6); // overlap slightly with card animation
                });
            }
        }
    }

    /* ------------------------------------------------------------------
       Boot
    ------------------------------------------------------------------ */
    function boot() {
        document.querySelectorAll('.mt-service-archive[data-mt-anim]').forEach(initArchive);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }

    /* Re-run after full page load – fixes mobile viewport miscalculations
       (URL-bar resize, lazy images shifting layout, Elementor deferred render) */
    window.addEventListener('load', function () {
        boot();
        ScrollTrigger.refresh();
    });

    /* Elementor editor live preview */
    if (window.elementorFrontend && elementorFrontend.hooks) {
        elementorFrontend.hooks.addAction(
            'frontend/element_ready/mt_service_grid.default',
            function ($scope) {
                var el = $scope[0].querySelector('.mt-service-archive[data-mt-anim]');
                if (!el) return;

                /* Kill previous ScrollTriggers inside this widget */
                ScrollTrigger.getAll().forEach(function (st) {
                    if (el.contains(st.trigger)) st.kill();
                });

                /* Reset all transforms and allow re-init */
                el.removeAttribute('data-mt-anim-init');
                gsap.set(el.querySelectorAll('.mt-service-grid-item, ' + INNER_SEL), { clearProps: 'all' });

                initArchive(el);
            }
        );
    }
})();
