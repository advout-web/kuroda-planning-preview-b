/**
 * Kuroda Planning Theme 案B - main.js（依存ライブラリなし）
 * ローディング／文字の分割／読み進めると濃くなる文／浮かぶカードの視差／サービスの写真が付いてくる／スクロール出現／メニュー
 */
(function () {
	'use strict';

	var doc = document;
	var html = doc.documentElement;
	var body = doc.body;
	var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
	var isShot = html.classList.contains('is-shot') || /[?&]shot=1/.test(location.search);
	if (isShot) html.classList.add('is-shot');

	/* ---------- 文字分割 ---------- */
	doc.querySelectorAll('.js-split').forEach(function (el) {
		if (el.dataset.split) return;
		var text = el.textContent;
		el.setAttribute('aria-label', text.trim());
		el.textContent = '';
		Array.prototype.forEach.call(text, function (ch, i) {
			var s = doc.createElement('span');
			s.className = 'char';
			s.style.setProperty('--i', i);
			s.textContent = ch;
			s.setAttribute('aria-hidden', 'true');
			el.appendChild(s);
		});
		el.dataset.split = '1';
	});

	/* ---------- FV の大きな文字を1文字ずつに分ける（ゆらゆら動かすため） ---------- */
	(function () {
		var n = 0;
		function wrap(node) {
			Array.prototype.slice.call(node.childNodes).forEach(function (c) {
				if (c.nodeType === 3) {
					var frag = doc.createDocumentFragment();
					Array.prototype.forEach.call(c.textContent, function (ch) {
						var sp = doc.createElement('span');
						sp.className = 'char';
						sp.style.setProperty('--i', n++);
						sp.textContent = ch;
						frag.appendChild(sp);
					});
					node.replaceChild(frag, c);
				} else if (c.nodeType === 1) {
					wrap(c);
				}
			});
		}
		doc.querySelectorAll('.fv__line > span').forEach(wrap);
	})();

	/* ---------- イラスト：1枚ずつ動きの拍子をずらす ---------- */
	doc.querySelectorAll('.illust svg').forEach(function (svg, i) {
		svg.style.setProperty('--illust-delay', (-((i * 1.7) % 6)).toFixed(2) + 's');
	});

	/* ---------- ローディング（数字が 100 まで進む。2ページ目以降は短く） ---------- */
	var loader = doc.querySelector('.loader');
	var started = false;
	function start() {
		if (started) return;
		started = true;
		if (loader) {
			loader.classList.add('is-done');
			setTimeout(function () { if (loader.parentNode) loader.parentNode.removeChild(loader); }, 1200);
		}
		body.classList.remove('is-loading');
		setTimeout(function () { body.classList.add('is-ready'); }, loader ? 350 : 0);
	}
	if (loader && !reduceMotion && !isShot) {
		var seen = false;
		try { seen = sessionStorage.getItem('kpb_seen') === '1'; sessionStorage.setItem('kpb_seen', '1'); } catch (e) {}
		var dur = seen ? 600 : 1800;
		if (seen) loader.classList.add('is-quick');
		body.classList.add('is-loading');
		var count = loader.querySelector('.loader__count');
		var line = loader.querySelector('.loader__line');
		var t0 = null, loaded = doc.readyState === 'complete';
		window.addEventListener('load', function () { loaded = true; });
		var step = function (t) {
			if (!t0) t0 = t;
			var p = Math.min(1, (t - t0) / dur);
			if (!loaded) p = Math.min(p, .9);
			var v = Math.round(100 * (1 - Math.pow(1 - p, 2)));
			if (count) count.textContent = v;
			if (line) line.style.transform = 'scaleX(' + (v / 100) + ')';
			if (p < 1) requestAnimationFrame(step); else setTimeout(start, 200);
		};
		requestAnimationFrame(step);
		setTimeout(function () { loaded = true; }, 4000); // 読み込みが遅いときの保険
		setTimeout(start, 5000); // 画面が裏にあって数字が進まないときも必ず開く
	} else {
		if (loader && loader.parentNode) loader.parentNode.removeChild(loader);
		loader = null;
		start();
	}

	/* ---------- スクロールで表示 ---------- */
	(function () {
		var targets = doc.querySelectorAll('.reveal, .reveal-stagger, .reveal-img, .js-split');
		var settle = function (el) {
			if (!el.classList.contains('js-split')) return;
			setTimeout(function () { el.classList.add('is-settled'); }, 900 + el.querySelectorAll('.char').length * 22);
		};
		if (!('IntersectionObserver' in window) || reduceMotion || isShot) {
			targets.forEach(function (el) { el.classList.add('is-in'); el.classList.add('is-settled'); });
			return;
		}
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (en) {
				if (!en.isIntersecting) return;
				en.target.classList.add('is-in');
				settle(en.target);
				io.unobserve(en.target);
			});
		}, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
		targets.forEach(function (el) { io.observe(el); });
	})();

	/* ---------- スクロールに合わせて：文が濃くなる／カードが少しずれる ---------- */
	(function () {
		var words = doc.querySelectorAll('.js-words .w');
		var layers = doc.querySelectorAll('.js-parallax');
		if (reduceMotion || isShot || (!words.length && !layers.length)) {
			words.forEach(function (w) { w.classList.add('is-on'); });
			return;
		}
		var box = doc.querySelector('.js-words');
		var ticking = false;
		function update() {
			var vh = window.innerHeight;
			if (box) {
				var r = box.getBoundingClientRect();
				var p = (vh * .82 - r.top) / (r.height + vh * .3);
				var on = Math.round(Math.max(0, Math.min(1, p)) * words.length);
				words.forEach(function (w, i) { w.classList.toggle('is-on', i < on); });
			}
			var y = window.pageYOffset;
			if (y < vh * 1.2 && window.innerWidth > 900) { // スマホではカードを文字の下に並べるので、ずらさない
				layers.forEach(function (l) { l.style.transform = 'translate3d(0,' + (-y * parseFloat(l.dataset.speed || .2)) + 'px,0)'; });
			}
			ticking = false;
		}
		window.addEventListener('scroll', function () { if (!ticking) { requestAnimationFrame(update); ticking = true; } }, { passive: true });
		window.addEventListener('resize', update);
		update();
	})();

	/* ---------- サービスの目次：マウスに写真が付いてくる（PC のみ） ---------- */
	(function () {
		var list = doc.querySelector('.js-svindex');
		var float = doc.querySelector('.svfloat');
		if (!list || !float || !finePointer || reduceMotion) return;
		var imgs = float.querySelectorAll('img');
		var rows = list.querySelectorAll('.svindex__row');
		var tx = 0, ty = 0, x = 0, y = 0, raf = null;
		function loop() {
			x += (tx - x) * .14; y += (ty - y) * .14;
			float.style.left = x + 'px'; float.style.top = y + 'px';
			raf = (Math.abs(tx - x) > .3 || Math.abs(ty - y) > .3) ? requestAnimationFrame(loop) : null;
		}
		rows.forEach(function (row, i) {
			row.addEventListener('pointerenter', function (e) {
				imgs.forEach(function (im, j) { im.classList.toggle('is-on', i === j); });
				float.classList.add('is-on');
				if (!x) { x = tx = e.clientX; y = ty = e.clientY; }
			});
		});
		list.addEventListener('pointermove', function (e) { tx = e.clientX + 170; ty = e.clientY; if (!raf) raf = requestAnimationFrame(loop); });
		list.addEventListener('pointerleave', function () { float.classList.remove('is-on'); });
	})();

	/* ---------- ヘッダー・ページトップ ---------- */
	(function () {
		var header = doc.getElementById('site-header');
		var pagetop = doc.querySelector('.pagetop');
		var lastY = window.pageYOffset, ticking = false;
		function onScroll() {
			var y = window.pageYOffset;
			if (header && !body.classList.contains('is-drawer-open')) {
				header.classList.toggle('is-scrolled', y > 20);
				header.classList.toggle('is-hidden', y > 500 && y > lastY + 4);
				if (y < lastY - 4) header.classList.remove('is-hidden');
			}
			if (pagetop) pagetop.classList.toggle('is-show', y > 700);
			lastY = y; ticking = false;
		}
		window.addEventListener('scroll', function () { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
		onScroll();
		doc.querySelectorAll('.pagetop, .js-pagetop').forEach(function (a) {
			a.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); });
		});
	})();

	/* ---------- スマホ・タブレット：上から下りてくるメニュー ---------- */
	(function () {
		var btn = doc.querySelector('.menu-btn');
		var drawer = doc.getElementById('drawer');
		if (!btn || !drawer) return;
		function setOpen(open) {
			btn.setAttribute('aria-expanded', open ? 'true' : 'false');
			btn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
			drawer.classList.toggle('is-open', open);
			drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
			body.classList.toggle('is-drawer-open', open);
			if (open) { var h = doc.getElementById('site-header'); if (h) h.classList.remove('is-hidden'); }
		}
		btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
		drawer.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
		doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('is-open')) { setOpen(false); btn.focus(); } });
		window.addEventListener('resize', function () { if (window.innerWidth > 1120) setOpen(false); });
		var path = location.pathname.replace(/\/index\.html$/, '/');
		drawer.querySelectorAll('.drawer__list a').forEach(function (a) {
			if (a.pathname.replace(/\/index\.html$/, '/') === path) a.classList.add('is-current');
		});
	})();
})();
