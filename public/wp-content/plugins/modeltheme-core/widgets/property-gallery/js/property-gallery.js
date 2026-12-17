/**
 * MT - Property Gallery: filters for the contact sheet + an accessible lightbox (native <dialog>: focus is kept inside,
 * Esc closes, focus returns to the photo that opened it). Arrow keys / Home / End move between photos; thumbnails jump.
 * Without JavaScript every photo link still opens the full-size image.
 */
( function () {
    'use strict';

    function Gallery( root ) {
        var self = this;
        this.root = root;
        this.items = Array.prototype.slice.call( root.querySelectorAll( '.mtfe-gal__item' ) );
        this.links = this.items.map( function ( li ) { return li.querySelector( '.mtfe-gal__open' ); } );
        this.dialog = root.querySelector( '.mtfe-gal__lb' );
        this.img = root.querySelector( '.mtfe-gal__lb-img' );
        this.cap = root.querySelector( '.mtfe-gal__lb-cap' );
        this.cur = root.querySelector( '.mtfe-gal__lb-cur' );
        this.totalEls = root.querySelectorAll( '.mtfe-gal__lb-total, .mtfe-gal__total' );
        this.thumbs = root.querySelector( '.mtfe-gal__lb-thumbs' );
        this.filter = 'all';
        this.set = this.items.slice();
        this.pos = 0;
        this.opener = null;
        if ( ! this.dialog || typeof this.dialog.showModal !== 'function' ) {
            return; // old browsers: links open the full image
        }
        this.links.forEach( function ( a, i ) {
            a.addEventListener( 'click', function ( e ) {
                e.preventDefault();
                self.open( self.set.indexOf( self.items[ i ] ), a );
            } );
        } );
        Array.prototype.forEach.call( root.querySelectorAll( '.mtfe-gal__filter' ), function ( b ) {
            b.addEventListener( 'click', function () {
                self.applyFilter( b.getAttribute( 'data-filter' ) );
            } );
        } );
        var all = root.querySelector( '.mtfe-gal__all' );
        if ( all ) {
            all.addEventListener( 'click', function () {
                self.open( 0, all );
            } );
        }
        root.querySelector( '.mtfe-gal__lb-close' ).addEventListener( 'click', function () { self.dialog.close(); } );
        root.querySelector( '.mtfe-gal__lb-prev' ).addEventListener( 'click', function () { self.show( self.pos - 1 ); } );
        root.querySelector( '.mtfe-gal__lb-next' ).addEventListener( 'click', function () { self.show( self.pos + 1 ); } );
        this.dialog.addEventListener( 'keydown', function ( e ) {
            if ( e.key === 'ArrowRight' ) { e.preventDefault(); self.show( self.pos + 1 ); }
            if ( e.key === 'ArrowLeft' ) { e.preventDefault(); self.show( self.pos - 1 ); }
            if ( e.key === 'Home' ) { e.preventDefault(); self.show( 0 ); }
            if ( e.key === 'End' ) { e.preventDefault(); self.show( self.set.length - 1 ); }
        } );
        // click on the dark backdrop closes
        this.dialog.addEventListener( 'click', function ( e ) {
            if ( e.target === self.dialog ) { self.dialog.close(); }
        } );
        this.dialog.addEventListener( 'close', function () {
            document.documentElement.classList.remove( 'mtfe-gal-open' );
            if ( self.opener ) { self.opener.focus(); }
        } );
        // touch swipe
        var x0 = null;
        this.dialog.addEventListener( 'touchstart', function ( e ) { x0 = e.touches[ 0 ].clientX; }, { passive: true } );
        this.dialog.addEventListener( 'touchend', function ( e ) {
            if ( x0 === null ) { return; }
            var dx = e.changedTouches[ 0 ].clientX - x0;
            if ( Math.abs( dx ) > 50 ) { self.show( self.pos + ( dx < 0 ? 1 : -1 ) ); }
            x0 = null;
        }, { passive: true } );
    }

    Gallery.prototype.applyFilter = function ( f ) {
        this.filter = f;
        Array.prototype.forEach.call( this.root.querySelectorAll( '.mtfe-gal__filter' ), function ( b ) {
            b.setAttribute( 'aria-pressed', b.getAttribute( 'data-filter' ) === f ? 'true' : 'false' );
        } );
        this.set = this.items.filter( function ( li ) { return f === 'all' || li.getAttribute( 'data-cat' ) === f; } );
        var self = this;
        this.items.forEach( function ( li ) {
            li.className = li.className.replace( /\s?(pos-\d|is-overflow|is-out)/g, '' );
            var n = self.set.indexOf( li );
            if ( n === -1 ) {
                li.classList.add( 'is-out' );
            } else if ( n < 5 ) {
                li.classList.add( 'pos-' + ( n + 1 ) );
            } else {
                li.classList.add( 'is-overflow' );
            }
        } );
        this.root.querySelector( '.mtfe-gal__grid' ).setAttribute( 'data-count', Math.min( 5, this.set.length ) );
        Array.prototype.forEach.call( this.totalEls, function ( el ) { el.textContent = self.set.length; } );
    };

    Gallery.prototype.buildThumbs = function () {
        var self = this;
        this.thumbs.innerHTML = '';
        this.set.forEach( function ( li, n ) {
            var a = li.querySelector( '.mtfe-gal__open' );
            var src = li.querySelector( 'img' );
            var item = document.createElement( 'li' );
            var b = document.createElement( 'button' );
            b.type = 'button';
            b.className = 'mtfe-gal__lb-thumb';
            b.setAttribute( 'aria-label', ( n + 1 ) + ': ' + ( a.getAttribute( 'data-caption' ) || src.alt ) );
            var t = document.createElement( 'img' );
            t.src = src.currentSrc || src.src;
            t.alt = '';
            b.appendChild( t );
            b.addEventListener( 'click', function () { self.show( n ); } );
            item.appendChild( b );
            self.thumbs.appendChild( item );
        } );
    };

    Gallery.prototype.open = function ( n, opener ) {
        this.opener = opener || null;
        this.buildThumbs();
        this.dialog.querySelector( '.mtfe-gal__lb-total' ).textContent = this.set.length;
        document.documentElement.classList.add( 'mtfe-gal-open' );
        this.dialog.showModal();
        this.show( Math.max( 0, n ) );
        this.dialog.querySelector( '.mtfe-gal__lb-close' ).focus();
    };

    Gallery.prototype.show = function ( n ) {
        var len = this.set.length;
        if ( ! len ) { return; }
        this.pos = ( n + len ) % len;
        var li = this.set[ this.pos ];
        var a = li.querySelector( '.mtfe-gal__open' );
        var thumb = li.querySelector( 'img' );
        this.img.classList.remove( 'is-in' );
        this.img.src = a.getAttribute( 'href' );
        this.img.alt = thumb.alt;
        var self = this;
        var done = function () { self.img.classList.add( 'is-in' ); };
        if ( this.img.complete ) { requestAnimationFrame( done ); } else { this.img.onload = done; }
        this.cap.textContent = a.getAttribute( 'data-caption' ) || '';
        this.cur.textContent = this.pos + 1;
        Array.prototype.forEach.call( this.thumbs.querySelectorAll( '.mtfe-gal__lb-thumb' ), function ( b, i ) {
            if ( i === self.pos ) {
                b.setAttribute( 'aria-current', 'true' );
                b.scrollIntoView( { block: 'nearest', inline: 'center' } );
            } else {
                b.removeAttribute( 'aria-current' );
            }
        } );
    };

    function init() {
        Array.prototype.forEach.call( document.querySelectorAll( '[data-mtfe-gal]:not(.is-js)' ), function ( el ) {
            el.classList.add( 'is-js' );
            new Gallery( el );
        } );
    }

    if ( document.readyState === 'loading' ) {
        document.addEventListener( 'DOMContentLoaded', init );
    } else {
        init();
    }
}() );
