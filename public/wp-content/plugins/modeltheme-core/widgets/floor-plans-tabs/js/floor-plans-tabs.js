/**
 * MT - Floor Plan Viewer: accessible tabs (arrow keys, Home/End) and a full-screen plan viewer (native <dialog>)
 * with zoom buttons, +/- keys, drag to pan and scroll. On phones the plan opens at a readable width that you pan
 * around, instead of being shrunk until the labels cannot be read. Without JavaScript all floors show and
 * "Enlarge Plan" opens the plan file itself.
 */
( function () {
    'use strict';

    var ZOOMS = [ 1, 1.5, 2, 3 ];

    function Plans( root ) {
        var self = this;
        this.root = root;
        this.tabs = Array.prototype.slice.call( root.querySelectorAll( '.mtfe-fpt__tab' ) );
        this.panels = Array.prototype.slice.call( root.querySelectorAll( '.mtfe-fpt__panel' ) );
        this.dialog = root.querySelector( '.mtfe-fpt__viewer' );
        this.stage = root.querySelector( '.mtfe-fpt__stage' );
        this.vimg = root.querySelector( '.mtfe-fpt__vimg' );
        this.zoomLabel = root.querySelector( '.mtfe-fpt__vzoom' );
        this.z = 0;
        root.classList.add( 'is-js' );

        this.tabs.forEach( function ( t, i ) {
            t.addEventListener( 'click', function () { self.select( i, false ); } );
            t.addEventListener( 'keydown', function ( e ) {
                var n = null;
                if ( e.key === 'ArrowRight' ) { n = ( i + 1 ) % self.tabs.length; }
                if ( e.key === 'ArrowLeft' ) { n = ( i - 1 + self.tabs.length ) % self.tabs.length; }
                if ( e.key === 'Home' ) { n = 0; }
                if ( e.key === 'End' ) { n = self.tabs.length - 1; }
                if ( n !== null ) { e.preventDefault(); self.select( n, true ); }
            } );
        } );

        if ( ! this.dialog || typeof this.dialog.showModal !== 'function' ) {
            return;
        }
        Array.prototype.forEach.call( root.querySelectorAll( '.mtfe-fpt__enlarge' ), function ( a ) {
            a.addEventListener( 'click', function ( e ) {
                e.preventDefault();
                self.open( a );
            } );
        } );
        root.querySelector( '.mtfe-fpt__vclose' ).addEventListener( 'click', function () { self.dialog.close(); } );
        Array.prototype.forEach.call( root.querySelectorAll( '[data-zoom]' ), function ( b ) {
            b.addEventListener( 'click', function () { self.zoom( self.z + parseInt( b.getAttribute( 'data-zoom' ), 10 ) ); } );
        } );
        this.dialog.addEventListener( 'keydown', function ( e ) {
            if ( e.key === '+' || e.key === '=' ) { e.preventDefault(); self.zoom( self.z + 1 ); }
            if ( e.key === '-' ) { e.preventDefault(); self.zoom( self.z - 1 ); }
        } );
        this.dialog.addEventListener( 'close', function () {
            document.documentElement.classList.remove( 'mtfe-fpt-open' );
            if ( self.opener ) { self.opener.focus(); }
        } );
        // drag to pan (mouse / pen; touch already scrolls natively)
        var drag = null;
        this.stage.addEventListener( 'pointerdown', function ( e ) {
            if ( e.pointerType === 'touch' ) { return; }
            drag = { x: e.clientX, y: e.clientY, l: self.stage.scrollLeft, t: self.stage.scrollTop };
            self.stage.classList.add( 'is-dragging' );
            self.stage.setPointerCapture( e.pointerId );
        } );
        this.stage.addEventListener( 'pointermove', function ( e ) {
            if ( ! drag ) { return; }
            self.stage.scrollLeft = drag.l - ( e.clientX - drag.x );
            self.stage.scrollTop = drag.t - ( e.clientY - drag.y );
        } );
        var end = function () { drag = null; self.stage.classList.remove( 'is-dragging' ); };
        this.stage.addEventListener( 'pointerup', end );
        this.stage.addEventListener( 'pointercancel', end );
    }

    Plans.prototype.select = function ( i, focus ) {
        this.tabs.forEach( function ( t, n ) {
            t.setAttribute( 'aria-selected', n === i ? 'true' : 'false' );
            t.setAttribute( 'tabindex', n === i ? '0' : '-1' );
        } );
        this.panels.forEach( function ( p, n ) { p.classList.toggle( 'is-active', n === i ); } );
        if ( focus ) { this.tabs[ i ].focus(); }
    };

    Plans.prototype.open = function ( a ) {
        var img = a.closest( '.mtfe-fpt__panel' ).querySelector( '.mtfe-fpt__plan-img' );
        this.opener = a;
        this.vimg.src = a.getAttribute( 'href' );
        this.vimg.alt = img ? img.alt : '';
        this.root.querySelector( '.mtfe-fpt__vtitle' ).textContent = a.getAttribute( 'data-title' ) || '';
        document.documentElement.classList.add( 'mtfe-fpt-open' );
        this.dialog.showModal();
        // phones: start wide enough for the labels to be read and pan around; larger screens: fit
        this.zoom( window.innerWidth < 768 ? 2 : 0 );
        this.stage.focus();
    };

    Plans.prototype.zoom = function ( z ) {
        this.z = Math.max( 0, Math.min( ZOOMS.length - 1, z ) );
        var f = ZOOMS[ this.z ];
        var cx = ( this.stage.scrollLeft + this.stage.clientWidth / 2 ) / ( this.stage.scrollWidth || 1 );
        var cy = ( this.stage.scrollTop + this.stage.clientHeight / 2 ) / ( this.stage.scrollHeight || 1 );
        this.stage.classList.toggle( 'is-zoomed', this.z > 0 );
        this.vimg.style.width = this.z > 0 ? Math.round( Math.max( this.stage.clientWidth, 640 ) * f ) + 'px' : '';
        this.stage.scrollLeft = cx * this.stage.scrollWidth - this.stage.clientWidth / 2;
        this.stage.scrollTop = cy * this.stage.scrollHeight - this.stage.clientHeight / 2;
        this.zoomLabel.textContent = Math.round( f * 100 ) + '%';
    };

    function init() {
        Array.prototype.forEach.call( document.querySelectorAll( '[data-mtfe-fpt]:not(.is-js)' ), function ( el ) {
            new Plans( el );
        } );
    }

    if ( document.readyState === 'loading' ) {
        document.addEventListener( 'DOMContentLoaded', init );
    } else {
        init();
    }
}() );
