/**
 * MT - Residence Hero: architectural "cut-out" photo transitions.
 * - On page load (when "Fade-in on Load" is on and the transition is Cut-outs) the first photo arrives in vertical
 *   slices that slide into place one after another, alternating from below and above.
 * - With extra photos the hero becomes a slow slideshow using the same cut-outs (or a crossfade).
 * - Slow zoom on the active photo, pager with progress bar, pause button, pauses off-screen / in background tabs.
 * Reduced motion: no intro slices, no autoplay, no zoom; the first photo simply shows.
 */
( function () {
    'use strict';

    var reduce = window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
    var STAGGER = 90;
    var DURATION = 1000;

    function pad( n ) {
        return ( n < 10 ? '0' : '' ) + n;
    }

    function Hero( root ) {
        var self = this;
        this.root = root;
        this.media = root.querySelector( '.mtfe-rh__media' );
        this.slides = Array.prototype.slice.call( root.querySelectorAll( '.mtfe-rh__slide' ) );
        this.cur = 0;
        this.busy = false;
        this.paused = false;
        this.visible = true;
        this.timer = null;
        this.mode = root.getAttribute( 'data-transition' ) === 'fade' ? 'fade' : 'slices';
        this.count = parseInt( root.getAttribute( 'data-slices' ), 10 ) || 6;
        this.interval = ( parseInt( root.getAttribute( 'data-interval' ), 10 ) || 7 ) * 1000;
        this.counter = root.querySelector( '.mtfe-rh__cur' );
        this.toggleBtn = root.querySelector( '.mtfe-rh__toggle' );
        root.style.setProperty( '--mtfe-rh-interval', this.interval + 'ms' );
        root.classList.add( 'is-js' );

        var start = function () {
            self.zoom( self.slides[ 0 ] );
            if ( self.slides.length > 1 ) {
                self.bind();
                self.schedule();
            }
        };
        if ( this.slides.length && root.classList.contains( 'has-intro' ) && ! reduce ) {
            this.busy = true;
            var intro = function () {
                self.cutIn( self.slides[ 0 ], function () {
                    root.classList.add( 'is-intro-done' );
                }, function () {
                    self.busy = false;
                    start();
                } );
            };
            // wait for the theme preloader to fade out so the cut-outs are seen from the start
            var preloader = document.querySelector( '[class*="_preloader_holder"]' );
            if ( preloader && window.getComputedStyle( preloader ).display !== 'none' ) {
                var later = function () {
                    setTimeout( intro, 450 );
                };
                if ( document.readyState === 'complete' ) {
                    later();
                } else {
                    window.addEventListener( 'load', later, { once: true } );
                }
            } else {
                intro();
            }
        } else {
            root.classList.add( 'is-intro-done' );
            start();
        }
    }

    Hero.prototype.zoom = function ( slide ) {
        if ( reduce || ! slide || ! this.root.classList.contains( 'has-kb' ) ) {
            return;
        }
        var img = slide.querySelector( '.mtfe-rh__img' );
        img.classList.remove( 'is-kb' );
        void img.offsetWidth; // restart the zoom for this photo
        img.classList.add( 'is-kb' );
    };

    /**
     * Slide the photo of `slide` into place as vertical slices. `swap` runs when the slices fully cover the hero
     * (switch the real slide underneath), `done` after the slices are removed.
     */
    Hero.prototype.cutIn = function ( slide, swap, done ) {
        var self = this;
        var img = slide.querySelector( '.mtfe-rh__img' );
        var begin = function () {
            var src = img.currentSrc || img.src;
            var pos = window.getComputedStyle( img ).objectPosition;
            var w = self.media.getBoundingClientRect().width;
            var sw = w / self.count;
            var cut = document.createElement( 'div' );
            cut.className = 'mtfe-rh__cut';
            cut.setAttribute( 'aria-hidden', 'true' );
            for ( var i = 0; i < self.count; i++ ) {
                var slice = document.createElement( 'div' );
                slice.className = 'mtfe-rh__cut-slice' + ( i % 2 ? ' from-top' : '' );
                slice.style.left = ( i * sw ) + 'px';
                slice.style.width = ( Math.ceil( sw ) + 1 ) + 'px';
                slice.style.transitionDelay = ( i * STAGGER ) + 'ms';
                var piece = document.createElement( 'img' );
                piece.src = src;
                piece.alt = '';
                piece.style.width = w + 'px';
                piece.style.left = ( -i * sw ) + 'px';
                piece.style.objectPosition = pos;
                slice.appendChild( piece );
                cut.appendChild( slice );
            }
            self.media.appendChild( cut );
            requestAnimationFrame( function () {
                requestAnimationFrame( function () {
                    cut.classList.add( 'is-go' );
                } );
            } );
            setTimeout( function () {
                swap();
                requestAnimationFrame( function () {
                    if ( cut.parentNode ) {
                        cut.parentNode.removeChild( cut );
                    }
                    done();
                } );
            }, DURATION + ( self.count - 1 ) * STAGGER + 60 );
        };
        if ( img.complete && img.naturalWidth ) {
            begin();
        } else {
            img.addEventListener( 'load', begin, { once: true } );
            img.addEventListener( 'error', function () {
                swap();
                done();
            }, { once: true } );
        }
    };

    Hero.prototype.bind = function () {
        var self = this;
        if ( this.toggleBtn ) {
            this.toggleBtn.addEventListener( 'click', function () {
                self.paused = ! self.paused;
                self.toggleBtn.setAttribute( 'aria-pressed', self.paused ? 'true' : 'false' );
                self.toggleBtn.setAttribute( 'aria-label', self.paused ? 'Play slideshow' : 'Pause slideshow' );
                self.root.classList.toggle( 'is-paused', self.paused );
                self.schedule();
            } );
        }
        if ( 'IntersectionObserver' in window ) {
            new IntersectionObserver( function ( entries ) {
                self.visible = entries[ 0 ].isIntersecting;
                self.schedule();
            }, { threshold: 0.2 } ).observe( this.root );
        }
        document.addEventListener( 'visibilitychange', function () {
            self.schedule();
        } );
    };

    Hero.prototype.running = function () {
        return ! reduce && ! this.paused && this.visible && ! document.hidden;
    };

    Hero.prototype.schedule = function () {
        var self = this;
        clearTimeout( this.timer );
        this.root.classList.remove( 'is-counting' );
        if ( ! this.running() || this.busy ) {
            return;
        }
        void this.root.offsetWidth; // restart the progress bar
        this.root.classList.add( 'is-counting' );
        this.timer = setTimeout( function () {
            self.go( ( self.cur + 1 ) % self.slides.length );
        }, this.interval );
    };

    Hero.prototype.activate = function ( next ) {
        this.slides[ this.cur ].classList.remove( 'is-active' );
        this.slides[ next ].classList.add( 'is-active' );
        this.cur = next;
        if ( this.counter ) {
            this.counter.textContent = pad( next + 1 );
        }
        this.zoom( this.slides[ next ] );
    };

    Hero.prototype.go = function ( next ) {
        var self = this;
        if ( this.busy || next === this.cur ) {
            return;
        }
        this.busy = true;
        this.root.classList.remove( 'is-counting' );
        if ( this.mode === 'fade' ) {
            this.slides[ next ].classList.add( 'is-incoming' );
            setTimeout( function () {
                self.slides[ next ].classList.remove( 'is-incoming' );
                self.activate( next );
                self.busy = false;
                self.schedule();
            }, 1400 );
            return;
        }
        this.cutIn( this.slides[ next ], function () {
            self.activate( next );
        }, function () {
            self.busy = false;
            self.schedule();
        } );
    };

    function init() {
        Array.prototype.forEach.call( document.querySelectorAll( '[data-mtfe-rh]:not(.is-js)' ), function ( el ) {
            new Hero( el );
        } );
    }

    if ( document.readyState === 'loading' ) {
        document.addEventListener( 'DOMContentLoaded', init );
    } else {
        init();
    }
    window.addEventListener( 'elementor/frontend/init', function () {
        if ( window.elementorFrontend && window.elementorFrontend.hooks ) {
            window.elementorFrontend.hooks.addAction( 'frontend/element_ready/mtfe-residence-hero.default', function () {
                init();
            } );
        }
    } );
}() );
