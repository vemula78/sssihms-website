/*!
 * Poetry page table-of-contents navigation.
 *
 * The page body is rendered by the bundled prototype component, which draws the
 * contents list as <a class="dp-toc-link" data-n="7" data-i="6"> with NO href and
 * no click handler — so all 132 / 51 / 717 entries were inert. Every poem does
 * carry an id (dp-p-N), so the list only needed wiring up.
 *
 * Adding a real href (rather than a JS-only scroll) keeps the entries keyboard
 * focusable, middle-clickable and copyable, and lets the browser do the scrolling.
 *
 * Loads once per page; a second copy returns immediately.
 */
(function () {
	'use strict';

	if ( window.__sspTocNav ) {
		return;
	}
	window.__sspTocNav = true;

	/**
	 * These pages carry no links at all, so a reader who arrives from the menu has no
	 * way back into the site — the same trap the Vahini readers had. Prepend a slim
	 * bar matching the reader chrome.
	 */
	function backBar() {
		// The observer can fire while the document is still parsing, when there is no
		// body to insert into yet.
		if ( ! document.body || document.querySelector( '.ssp-topbar' ) ) {
			return;
		}
		var titles = {
			'divine-poetry': 'Divine Poetry',
			'sai-compositions': 'Sri Sathya Sai Compositions',
			'padya-sudha': 'Sri Sathya Sai Padya Sudha'
		};
		var slug = ( location.pathname.split( '/' ).pop() || '' ).replace( /\.html$/, '' );
		var here = titles[ slug ] || document.title.replace( /\s*—.*$/, '' );

		var css = document.createElement( 'style' );
		css.textContent =
			'.ssp-topbar{position:sticky;top:0;z-index:99999;background:#2c1a0e;color:#f0d5b0;' +
			'font:600 13px/1.2 "Nunito Sans",system-ui,sans-serif;display:flex;align-items:center;' +
			'gap:14px;flex-wrap:wrap;padding:10px 16px;box-shadow:0 1px 8px rgba(0,0,0,.25)}' +
			'.ssp-topbar a{color:#f0d5b0;text-decoration:none;display:inline-flex;align-items:center;min-height:32px}' +
			'.ssp-topbar a:hover{text-decoration:underline}' +
			'.ssp-topbar a:focus-visible{outline:3px solid #e8a95f;outline-offset:2px;border-radius:3px}' +
			'.ssp-topbar .ssp-here{margin-left:auto;opacity:.72;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:11px}' +
			'@media print{.ssp-topbar{display:none}}';
		document.head.appendChild( css );

		var bar = document.createElement( 'nav' );
		bar.className = 'ssp-topbar';
		bar.setAttribute( 'aria-label', 'Site navigation' );
		bar.innerHTML =
			'<a href="/">\u2190 SSSIHMS</a>' +
			'<a href="/about-hospital/bhagawan/">Bhagawan</a>' +
			'<a href="/poems/">Songs &amp; Poems</a>' +
			'<span class="ssp-here">' + here.replace( /[<>&]/g, '' ) + '</span>';
		document.body.insertBefore( bar, document.body.firstChild );
	}

	function wire() {
		var links = document.querySelectorAll( 'a.dp-toc-link' );
		if ( ! links.length ) {
			return;
		}

		// Numbering can skip (Padya Sudha lists 717 poems but ids run to dp-p-718),
		// so resolve by data-n first and fall back to position.
		var poems = document.querySelectorAll( 'article.dp-poem' );

		Array.prototype.forEach.call( links, function ( a ) {
			if ( a.getAttribute( 'data-toc-wired' ) ) {
				return;
			}
			var n = a.getAttribute( 'data-n' );
			var i = parseInt( a.getAttribute( 'data-i' ), 10 );
			var target = n ? document.getElementById( 'dp-p-' + n ) : null;
			if ( ! target && ! isNaN( i ) && poems[ i ] ) {
				target = poems[ i ];
			}
			if ( ! target ) {
				return;
			}
			if ( ! target.id ) {
				target.id = 'dp-poem-' + ( i + 1 );
			}
			a.setAttribute( 'href', '#' + target.id );
			a.setAttribute( 'data-toc-wired', '1' );
		} );
		// The highlighted entry is kept by the bundle's own scroll handler; a second
		// tracker here disagreed with it and left the wrong entry lit.
	}

	// Height of the two sticky bars stacked (site bar + page toolbar), plus a gap.
	function clearance() {
		var bar = document.querySelector( '.ssp-topbar' );
		var tb = document.querySelector( '#dp .dp-toolbar' );
		return ( bar ? bar.offsetHeight : 0 ) + ( tb ? tb.offsetHeight : 0 ) + 12;
	}

	/**
	 * Below 880px the bundle's stylesheet hides the contents list outright
	 * (.dp-toc-list{display:none}) and offers no way to open it, so on a phone the
	 * index is unreachable. Turn the "Contents" heading into a toggle there; the
	 * desktop sidebar is left exactly as it was.
	 *
	 * All handling is delegated from the document, so a re-render of the page needs
	 * no re-wiring and leaves no listeners behind; this only keeps attributes in step.
	 */
	var MQ = window.matchMedia ? window.matchMedia( '(max-width: 880px)' ) : null;

	function mobileToc() {
		var toc = document.querySelector( '#dp .dp-toc' );
		var head = toc && toc.querySelector( '.dp-toc-h' );
		var list = toc && toc.querySelector( '.dp-toc-list' );
		if ( ! head || ! list || ! MQ ) {
			return;
		}
		if ( ! document.getElementById( 'ssp-toc-css' ) ) {
			var css = document.createElement( 'style' );
			css.id = 'ssp-toc-css';
			css.textContent =
				'@media (max-width:880px){' +
				'#dp .dp-toc .dp-toc-h{cursor:pointer;display:flex;align-items:center;justify-content:space-between;' +
				'min-height:44px;margin:0 0 4px;-webkit-tap-highlight-color:transparent}' +
				'#dp .dp-toc .dp-toc-h::after{content:"Show list ▾";font-size:12px;letter-spacing:.04em;text-transform:none;' +
				'color:#fff;background:#DC7C24;border-radius:999px;padding:6px 14px}' +
				'#dp .dp-toc.ssp-open .dp-toc-h::after{content:"Hide list ▴"}' +
				'#dp .dp-toc .dp-toc-h:focus-visible{outline:3px solid #e8a95f;outline-offset:2px;border-radius:4px}' +
				// dvh follows iOS Safari's toolbars; vh is the fallback. The list is capped to
				// the room left under the two sticky bars and the heading above it.
				'#dp .dp-toc.ssp-open .dp-toc-list{display:block;max-height:60vh;' +
				'max-height:min(60dvh,calc(100dvh - var(--ssp-poem,200px) - 110px));' +
				'overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;' +
				'background:#fff;border:1px solid #EAE2D4;border-radius:6px;padding:4px;margin-bottom:14px}' +
				'#dp .dp-toc.ssp-open .dp-toc-link{padding:10px 8px}' +
				'}' +
				'#dp article.dp-poem{scroll-margin-top:var(--ssp-poem,90px)}' +
				// A ring when focus arrives from the keyboard; none after a tap.
				'#dp article.dp-poem[tabindex="-1"]:focus{outline:none}' +
				'#dp article.dp-poem[tabindex="-1"]:focus-visible{outline:2px solid #DC7C24;outline-offset:4px;border-radius:6px}';
			document.head.appendChild( css );
		}
		if ( ! list.id ) {
			list.id = 'ssp-toc-list';
		}
		if ( MQ.matches ) {
			head.setAttribute( 'role', 'button' );
			head.setAttribute( 'tabindex', '0' );
			head.setAttribute( 'aria-controls', list.id );
			head.setAttribute( 'aria-expanded', toc.classList.contains( 'ssp-open' ) ? 'true' : 'false' );
		} else {
			head.removeAttribute( 'role' );
			head.removeAttribute( 'tabindex' );
			head.removeAttribute( 'aria-controls' );
			head.removeAttribute( 'aria-expanded' );
		}
	}

	function toggleToc( toc ) {
		var open = toc.classList.toggle( 'ssp-open' );
		mobileToc();
		if ( ! open ) {
			return;
		}
		var list = toc.querySelector( '.dp-toc-list' );
		var head = toc.querySelector( '.dp-toc-h' );
		// Bring the heading up under the bars so the list has room to show.
		var ht = head.getBoundingClientRect().top;
		var want = clearance();
		var vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
		if ( ht > want && list.getBoundingClientRect().bottom > vh ) {
			window.scrollBy( 0, ht - want );
		}
		centreActive( list, true );
	}

	/**
	 * The bundle keeps the current poem in view by scrolling the whole TOC box, but on
	 * a phone the list itself is what scrolls. Centre the active entry in it — always
	 * when the list opens, and only when it has drifted out of sight while open.
	 */
	function centreActive( list, force ) {
		var act = list.querySelector( 'a.dp-toc-link.active' );
		if ( ! act || ! act.offsetParent ) {
			return; // none, or hidden by a search
		}
		var r = act.getBoundingClientRect();
		var lr = list.getBoundingClientRect();
		if ( force || r.top < lr.top || r.bottom > lr.bottom ) {
			list.scrollTop += ( r.top - lr.top ) - ( list.clientHeight - r.height ) / 2;
		}
	}

	// Registered after the bundle's scroll handler, so this frame callback runs after
	// the bundle has moved the highlight.
	var following = false;
	window.addEventListener( 'scroll', function () {
		if ( following ) {
			return;
		}
		following = true;
		( window.requestAnimationFrame || setTimeout )( function () {
			following = false;
			var list = document.querySelector( '#dp .dp-toc.ssp-open .dp-toc-list' );
			if ( list && MQ && MQ.matches ) {
				centreActive( list, false );
			}
		} );
	}, { passive: true } );

	// The bundle's search hides non-matching poems but only re-picks the highlighted
	// entry on the next scroll, so a hidden poem could stay lit. Its own input and
	// clear handlers sit on those elements and run first; once they have filtered,
	// nudge its scroll handler to re-pick among the poems still showing.
	function refreshActive() {
		try {
			window.dispatchEvent( new Event( 'scroll' ) );
		} catch ( e ) {
			/* ignore */
		}
	}
	document.addEventListener( 'input', function ( e ) {
		if ( e.target.closest && e.target.closest( '#dp .dp-search' ) ) {
			refreshActive();
		}
	} );
	document.addEventListener( 'click', function ( e ) {
		if ( e.target.closest && e.target.closest( '#dp .dp-clear' ) ) {
			refreshActive();
		}
	} );

	// Move focus to a poem without scrolling. Deferred until a smooth scroll ends:
	// iOS Safari before 15.5 ignores preventScroll and would jump mid-animation.
	var focusToken = 0;
	function focusPoem( el, afterScroll ) {
		var token = ++focusToken;
		function go() {
			if ( token !== focusToken ) {
				return; // already done, or a later jump took over
			}
			focusToken++;
			window.removeEventListener( 'scrollend', go );
			if ( ! el.hasAttribute( 'tabindex' ) ) {
				el.setAttribute( 'tabindex', '-1' );
			}
			try {
				el.focus( { preventScroll: true } );
			} catch ( e ) {
				/* ignore */
			}
		}
		if ( ! afterScroll ) {
			go();
			return;
		}
		if ( 'onscrollend' in window ) {
			window.addEventListener( 'scrollend', go );
		}
		setTimeout( go, 1000 ); // no scrollend event, or the scroll was already at rest
	}

	// Back/Forward between poems: the browser restores the scroll position; bring
	// keyboard focus along to the poem now showing.
	window.addEventListener( 'popstate', function () {
		var id = location.hash.slice( 1 );
		var el = id && document.getElementById( id );
		if ( el && el.matches && el.matches( '#dp article.dp-poem' ) ) {
			focusPoem( el, false );
		}
	} );

	document.addEventListener( 'click', function ( e ) {
		var head = e.target.closest && e.target.closest( '#dp .dp-toc-h' );
		if ( head && MQ && MQ.matches ) {
			toggleToc( head.closest( '.dp-toc' ) );
		}
	} );
	document.addEventListener( 'keydown', function ( e ) {
		var head = e.target.closest && e.target.closest( '#dp .dp-toc-h' );
		if ( head && MQ && MQ.matches && ( e.key === 'Enter' || e.key === ' ' ) ) {
			e.preventDefault();
			toggleToc( head.closest( '.dp-toc' ) );
		}
	} );

	/**
	 * A TOC tap used to start two scrolls at once: the bundle's smooth scroll (which
	 * only allows for its own toolbar) and the browser's #anchor jump. Take the tap
	 * here instead, in the capture phase, and do one scroll that clears both bars.
	 * Ctrl/Cmd/middle clicks are left to the browser (open in new tab).
	 */
	document.addEventListener( 'click', function ( e ) {
		var a = e.target.closest && e.target.closest( '#dp a.dp-toc-link' );
		if ( ! a ) {
			return;
		}
		var href = a.getAttribute( 'href' );
		var el = href && document.getElementById( href.slice( 1 ) );
		if ( ! el ) {
			return; // not wired yet: leave it to the bundle's own handler
		}
		e.stopPropagation();
		if ( e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey ) {
			return;
		}
		e.preventDefault();

		var toc = a.closest( '.dp-toc' );
		if ( toc && toc.classList.contains( 'ssp-open' ) ) {
			toc.classList.remove( 'ssp-open' );
			mobileToc();
		}
		var cur = document.querySelectorAll( 'a.dp-toc-link.active' );
		Array.prototype.forEach.call( cur, function ( c ) {
			c.classList.remove( 'active' );
		} );
		a.classList.add( 'active' );

		// Measured after the list has closed, so the page has settled.
		var y = el.getBoundingClientRect().top + window.pageYOffset - clearance();
		var still = window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
		window.scrollTo( { top: Math.max( 0, y ), behavior: still ? 'auto' : 'smooth' } );

		// Move focus to the poem so keyboard and screen-reader users continue from it,
		// not from a link inside a list that has just been hidden.
		focusPoem( el, ! still );
		// Like a native #anchor: a new history entry only when the poem changes.
		if ( location.hash !== href && window.history && history.pushState ) {
			try {
				history.pushState( null, '', href );
			} catch ( e5 ) {
				location.hash = href; // history refused; the scroll above already ran
			}
		}
	}, true );

	/**
	 * The site bar above is sticky at top:0, and so is the page's own toolbar — the bar
	 * sat on top of it and hid the search box once the reader scrolled, and a jump from
	 * the contents landed the poem heading under both. Stack them instead, using the
	 * bars' real heights (the site bar wraps to two rows on a phone).
	 */
	function stickyOffsets() {
		var bar = document.querySelector( '.ssp-topbar' );
		var tb = document.querySelector( '#dp .dp-toolbar' );
		var dp = document.getElementById( 'dp' );
		if ( ! bar || ! tb || ! dp ) {
			return;
		}
		watchBars( bar, tb );
		var bh = bar.offsetHeight;
		tb.style.top = bh + 'px';
		var th = bh + tb.offsetHeight;
		dp.style.setProperty( '--ssp-poem', ( th + 12 ) + 'px' );
		var toc = dp.querySelector( '.dp-toc' );
		if ( toc ) {
			var desktop = ! MQ || ! MQ.matches;
			toc.style.top = desktop ? ( th + 6 ) + 'px' : '';
			toc.style.maxHeight = '';
			if ( desktop ) {
				toc.style.maxHeight = 'calc(100vh - ' + ( th + 26 ) + 'px)';
				toc.style.maxHeight = 'calc(100dvh - ' + ( th + 26 ) + 'px)'; // ignored where unsupported
			}
		}
	}

	// Re-measure at most once a frame, on resize and whenever either bar changes
	// height by itself (late web font, text zoom, the site bar re-wrapping).
	var pending = false;
	function scheduleOffsets() {
		if ( pending ) {
			return;
		}
		pending = true;
		( window.requestAnimationFrame || setTimeout )( function () {
			pending = false;
			try {
				stickyOffsets();
			} catch ( e ) {
				/* ignore */
			}
		} );
	}

	var ro = window.ResizeObserver ? new ResizeObserver( scheduleOffsets ) : null;
	var watched = [];
	function watchBars( bar, tb ) {
		if ( ! ro || ( watched[ 0 ] === bar && watched[ 1 ] === tb ) ) {
			return;
		}
		ro.disconnect();
		ro.observe( bar, { box: 'border-box' } );
		ro.observe( tb, { box: 'border-box' } );
		watched = [ bar, tb ];
	}

	// The list is drawn by the bundle after load, and Padya Sudha renders 717 poems,
	// which can take well over the 15s a bounded poll allowed — it gave up and left the
	// index dead. Watch the DOM instead, and keep watching: the bundle can also
	// re-render, which would drop the hrefs again.
	function run() {
		try {
			backBar();
		} catch ( e ) {
			/* the bar is a convenience; never let it block the contents list */
		}
		try {
			wire();
		} catch ( e2 ) {
			/* ignore */
		}
		try {
			mobileToc();
		} catch ( e3 ) {
			/* ignore */
		}
		try {
			stickyOffsets();
		} catch ( e4 ) {
			/* ignore */
		}
	}

	if ( document.readyState !== 'loading' ) {
		run();
	} else {
		document.addEventListener( 'DOMContentLoaded', run );
	}
	window.addEventListener( 'load', run );
	window.addEventListener( 'resize', scheduleOffsets );
	if ( MQ ) {
		var onBreakpoint = function () {
			try {
				mobileToc();
			} catch ( e ) {
				/* ignore */
			}
			scheduleOffsets();
		};
		if ( MQ.addEventListener ) {
			MQ.addEventListener( 'change', onBreakpoint );
		} else if ( MQ.addListener ) {
			MQ.addListener( onBreakpoint );
		}
	}

	if ( window.MutationObserver ) {
		var scheduled = false;
		var obs = new MutationObserver( function () {
			if ( scheduled ) {
				return;
			}
			scheduled = true;
			setTimeout( function () {
				scheduled = false;
				run();
			}, 150 );
		} );
		obs.observe( document.documentElement, { childList: true, subtree: true } );
	} else {
		var tries = 0;
		( function attempt() {
			run();
			if ( ++tries < 240 ) {
				setTimeout( attempt, 250 );
			}
		} )();
	}
})();
