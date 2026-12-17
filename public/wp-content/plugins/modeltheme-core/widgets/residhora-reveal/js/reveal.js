/**
 * Residhora scroll reveal.
 * Root: [data-mtfe-reveal]. Inside it:
 *   [data-mtfe-words]          text split into words that rise in one after another ("fade" = softer, for body text)
 *   [data-mtfe-seq]            blocks that fade up in document order after/among the words
 * The root gets .is-reveal-ready (hidden start state, see reveal.css) and .is-inview when it scrolls into view.
 * Nothing is hidden without JavaScript, without IntersectionObserver, in the Elementor editor or for reduced-motion visitors.
 */
( function () {
    'use strict';

    var reduce = window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
    var io = null;

    function splitWords( el, start, step ) {
        var walker = document.createTreeWalker( el, NodeFilter.SHOW_TEXT, null );
        var nodes = [];
        var n;
        var i = 0;
        while ( ( n = walker.nextNode() ) ) {
            if ( n.nodeValue.trim() ) {
                nodes.push( n );
            }
        }
        nodes.forEach( function ( node ) {
            var frag = document.createDocumentFragment();
            node.nodeValue.split( /(\s+)/ ).forEach( function ( part ) {
                if ( ! part ) {
                    return;
                }
                if ( /^\s+$/.test( part ) ) {
                    frag.appendChild( document.createTextNode( part ) );
                    return;
                }
                var outer = document.createElement( 'span' );
                var inner = document.createElement( 'span' );
                outer.className = 'mtfe-w';
                inner.className = 'mtfe-w__i';
                inner.textContent = part;
                inner.style.setProperty( '--mtfe-d', ( start + i * step ) + 'ms' );
                outer.appendChild( inner );
                frag.appendChild( outer );
                i++;
            } );
            node.parentNode.replaceChild( frag, node );
        } );
        return start + i * step;
    }

    function prepare( root ) {
        var t = 0;
        var items = root.querySelectorAll( '[data-mtfe-words], [data-mtfe-seq]' );
        Array.prototype.forEach.call( items, function ( el ) {
            if ( el.hasAttribute( 'data-mtfe-words' ) ) {
                var soft = el.getAttribute( 'data-mtfe-words' ) === 'fade';
                el.classList.add( soft ? 'mtfe-words--fade' : 'mtfe-words' );
                t = splitWords( el, t, soft ? 18 : 70 ) + ( soft ? 60 : 120 );
            } else {
                el.style.setProperty( '--mtfe-d', t + 'ms' );
                t += parseInt( el.getAttribute( 'data-mtfe-seq' ), 10 ) || 110;
            }
        } );
        root.classList.add( 'is-reveal-ready' );
    }

    function init() {
        var roots = document.querySelectorAll( '[data-mtfe-reveal]:not(.is-reveal-ready)' );
        if ( ! roots.length || reduce || ! ( 'IntersectionObserver' in window ) ) {
            return;
        }
        if ( document.body.classList.contains( 'elementor-editor-active' ) ) {
            return;
        }
        if ( ! io ) {
            io = new IntersectionObserver( function ( entries ) {
                entries.forEach( function ( entry ) {
                    if ( entry.isIntersecting ) {
                        entry.target.classList.add( 'is-inview' );
                        io.unobserve( entry.target );
                    }
                } );
            }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' } );
        }
        Array.prototype.forEach.call( roots, function ( root ) {
            prepare( root );
            io.observe( root );
        } );
    }

    if ( document.readyState === 'loading' ) {
        document.addEventListener( 'DOMContentLoaded', init );
    } else {
        init();
    }
}() );
