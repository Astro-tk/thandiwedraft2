/* Thandiwe Development Organisation: forms and small page behaviour. No dependencies. */
(function () {
  'use strict';

  /* ----- Prefill a form from the address bar: contact.html?reason=partner, donate.html?to=kitchen ----- */
  var params = new URLSearchParams(window.location.search);
  document.querySelectorAll('[data-prefill]').forEach(function (el) {
    var value = params.get(el.getAttribute('data-prefill'));
    if (!value) return;
    if (el.tagName === 'SELECT') {
      var opt = el.querySelector('option[value="' + CSS.escape(value) + '"]');
      if (opt) el.value = value;
    } else if (el.type === 'radio') {
      var radio = document.getElementById((el.getAttribute('data-prefill-id') || '') + value);
      if (radio && radio.name === el.name) radio.checked = true;
    }
  });

  /* ----- Messages, written for people ----- */
  function messageFor(input) {
    var v = input.validity;
    var label = (input.dataset.label || 'This field').trim();
    if (v.valueMissing) {
      if (input.type === 'email') return 'Add your email address so we can reply.';
      if (input.type === 'radio') return 'Choose one option.';
      return label + ' is needed.';
    }
    if (v.typeMismatch && input.type === 'email') return 'That email address looks incomplete. Write it as name@example.com.';
    if (v.patternMismatch) return input.dataset.patternMessage || 'Check the format of ' + label.toLowerCase() + '.';
    if (v.rangeUnderflow) return 'Enter an amount of R' + input.min + ' or more.';
    if (v.tooShort) return label + ' needs a few more characters.';
    return 'Check ' + label.toLowerCase() + '.';
  }

  function errorSlot(input) {
    var id = input.getAttribute('data-error') || (input.id + '-error');
    return document.getElementById(id);
  }

  function showError(input, text) {
    var slot = errorSlot(input);
    if (input.type === 'radio') {
      document.querySelectorAll('input[name="' + input.name + '"]').forEach(function (r) { r.setAttribute('aria-invalid', 'true'); });
    } else {
      input.setAttribute('aria-invalid', 'true');
    }
    if (slot) {
      slot.textContent = text;
      var described = (input.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
      if (described.indexOf(slot.id) === -1) described.push(slot.id);
      input.setAttribute('aria-describedby', described.join(' '));
    }
  }

  function clearError(input) {
    var slot = errorSlot(input);
    if (input.type === 'radio') {
      document.querySelectorAll('input[name="' + input.name + '"]').forEach(function (r) { r.removeAttribute('aria-invalid'); });
    } else {
      input.removeAttribute('aria-invalid');
    }
    if (slot) slot.textContent = '';
  }

  function validate(form) {
    var firstBad = null;
    var seenRadio = {};
    form.querySelectorAll('input, select, textarea').forEach(function (input) {
      if (input.disabled || input.type === 'hidden' || input.closest('.gotcha')) return;
      if (input.type === 'radio') {
        if (seenRadio[input.name]) return;
        seenRadio[input.name] = true;
      }
      if (input.checkValidity()) { clearError(input); return; }
      showError(input, messageFor(input));
      if (!firstBad) firstBad = input;
    });
    return firstBad;
  }

  /* ----- Send to the form's endpoint (Formspree) and show the real outcome ----- */
  document.querySelectorAll('form[data-endpoint]').forEach(function (form) {
    var status = form.querySelector('.form__status');
    var button = form.querySelector('button[type="submit"]');
    var buttonText = button ? button.textContent : '';

    form.addEventListener('input', function (e) {
      if (e.target.getAttribute('aria-invalid') === 'true' && e.target.checkValidity()) clearError(e.target);
    });
    form.addEventListener('change', function (e) {
      if (e.target.type === 'radio' && e.target.getAttribute('aria-invalid') === 'true') clearError(e.target);
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (status) { status.textContent = ''; status.removeAttribute('data-state'); }

      var bad = validate(form);
      if (bad) { bad.focus(); return; }

      var endpoint = form.getAttribute('data-endpoint');
      if (!endpoint) {
        if (status) { status.textContent = 'Nothing was sent: this form is not connected yet.'; status.setAttribute('data-state', 'error'); }
        return;
      }

      if (button) { button.setAttribute('aria-busy', 'true'); button.disabled = true; button.textContent = 'Sending…'; }

      fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (data) { return { ok: r.ok, data: data }; });
        })
        .then(function (res) {
          if (!res.ok) {
            var detail = res.data && res.data.errors && res.data.errors.length ? ' (' + res.data.errors.map(function (x) { return x.message; }).join(', ') + ')' : '';
            throw new Error('Your message did not go through' + detail + '. Try again, or email info@thandiwe.org.za.');
          }
          var done = document.createElement('div');
          done.className = 'form__done';
          done.setAttribute('role', 'status');
          done.setAttribute('tabindex', '-1');
          var h = document.createElement('h3');
          h.textContent = form.getAttribute('data-done-title') || 'Received. Thank you.';
          var p = document.createElement('p');
          p.textContent = form.getAttribute('data-done') || 'The Thandiwe team will be in touch.';
          done.appendChild(h);
          done.appendChild(p);
          form.replaceWith(done);
          done.focus();
        })
        .catch(function (err) {
          var text = err && err.message && err.message.indexOf('did not go through') !== -1
            ? err.message
            : 'We could not reach the server. Check your connection and try again, or email info@thandiwe.org.za.';
          if (status) { status.textContent = text; status.setAttribute('data-state', 'error'); }
          if (button) { button.removeAttribute('aria-busy'); button.disabled = false; button.textContent = buttonText; }
        });
    });
  });

  /* ----- Desktop dropdowns: Programmes and Get involved ----- */
  var dropdowns = Array.prototype.slice.call(document.querySelectorAll('[data-menu]'));
  function closeAll(except) {
    dropdowns.forEach(function (d) {
      if (d === except) return;
      d.classList.remove('is-open');
      var b = d.querySelector('.nav-toggle');
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  }
  dropdowns.forEach(function (d) {
    var btn = d.querySelector('.nav-toggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var open = !d.classList.contains('is-open');
      closeAll(d);
      d.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) { var first = d.querySelector('.mega a'); if (first && btn.matches(':focus-visible')) first.focus(); }
    });
    d.addEventListener('focusout', function (e) { if (!d.contains(e.relatedTarget)) { d.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); } });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && d.classList.contains('is-open')) { d.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
    });
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('[data-menu]')) closeAll(null); });

  /* ----- Nav gains a shadow once the page scrolls ----- */
  var siteNav = document.querySelector('[data-site-nav]');
  if (siteNav) {
    var setShadow = function () { siteNav.classList.toggle('is-scrolled', window.scrollY > 60); };
    window.addEventListener('scroll', setShadow, { passive: true });
    setShadow();
  }

  /* ----- Phone menu: lock the page behind it while open ----- */
  var phoneMenu = document.querySelector('.site-nav__menu');
  if (phoneMenu) {
    phoneMenu.addEventListener('toggle', function () {
      if (phoneMenu.open) { var top = document.querySelector('[data-site-nav]').getBoundingClientRect().bottom; phoneMenu.style.setProperty('--menu-top', Math.round(top) + 'px'); }
      document.documentElement.classList.toggle('menu-open', phoneMenu.open);
    });
    window.addEventListener('resize', function () { if (phoneMenu.open && window.innerWidth > 1088) phoneMenu.open = false; });
  }

  /* ----- Close the mobile menu after choosing a link ----- */
  var menu = document.querySelector('.site-nav__menu');
  if (menu) {
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.removeAttribute('open'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.hasAttribute('open')) { menu.removeAttribute('open'); menu.querySelector('summary').focus(); } });
  }


  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----- Tabs (audience switcher, learner journey). Without script every panel shows in order. ----- */
  document.querySelectorAll('[data-tabs]').forEach(function (root) {
    var list = root.querySelector('[data-tablist]');
    if (!list) return;
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    list.hidden = false;
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === 'Home') n = tabs[0];
        if (e.key === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
    select(tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0], false);
  });

  /* ----- The Thandiwe year: mark what is on this month and what comes next, from the clock ----- */
  document.querySelectorAll('[data-calendar]').forEach(function (cal) {
    var month = new Date().getMonth() + 1;
    var rows = Array.prototype.slice.call(cal.querySelectorAll('li[data-months]'));
    var best = null, bestGap = 13;
    function tag(row, text, cls) {
      var s = document.createElement('span');
      s.className = 'tag ' + cls;
      s.textContent = text;
      row.querySelector('.calendar__act').prepend(s);
    }
    rows.forEach(function (row) {
      var months = row.getAttribute('data-months').split(' ').map(Number);
      if (months.indexOf(month) !== -1) { row.classList.add('is-now'); tag(row, 'On now', 'tag--now'); return; }
      months.forEach(function (m) { var gap = (m - month + 12) % 12; if (gap > 0 && gap < bestGap) { bestGap = gap; best = row; } });
    });
    if (best && !best.classList.contains('is-now')) { best.classList.add('is-next'); tag(best, 'Next', 'tag--next'); }
  });

  /* ----- One reveal: section content settles in as it scrolls into view ----- */
  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealTargets = document.querySelectorAll('main > section:not(.hero-full) .section-head, main > section .statement, main > section .feature, main > section .mosaic-section, main > section .quote, main > section .figures > div, main > section .ways > li, main > section .calendar > li, main > section .programme, main > section .journey > li, main > section .table, main > section .faq, main > section .chapter-head .grid-12');
    revealTargets.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) return; /* already on screen: leave it be */
      el.setAttribute('data-reveal', '');
      var siblings = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty('--i', String(Math.min(siblings, 5)));
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('[data-reveal]').forEach(function (el) { io.observe(el); });
  }

  /* ----- Figures count up once when first seen (the real number is in the page already) ----- */
  if ('IntersectionObserver' in window && !reduceMotion) {
    var fmt = new Intl.NumberFormat('en-ZA');
    var countIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        countIo.unobserve(e.target);
        var el = e.target, end = Number(el.getAttribute('data-count')), suffix = el.getAttribute('data-suffix') || '';
        var start = performance.now(), dur = 1200;
        (function step(now) {
          var p = Math.min(1, (now - start) / dur), eased = 1 - Math.pow(1 - p, 3);
          el.textContent = fmt.format(Math.round(end * eased)).replace(/\u00a0/g, ',') + suffix;
          if (p < 1) requestAnimationFrame(step);
        })(start);
      });
    }, { threshold: 0.6 });
    document.querySelectorAll('[data-count]').forEach(function (el) { countIo.observe(el); });
  }

  /* ----- Donate: amount picker and a live summary of the pledge ----- */
  var pledge = document.querySelector('[data-pledge]');
  if (pledge) {
    var other = pledge.querySelector('[data-amount-other]');
    var otherWrap = pledge.querySelector('[data-amount-other-wrap]');
    var finalAmount = pledge.querySelector('input[name="amount_zar"]');
    var summary = document.querySelector('[data-summary]');
    function checked(name) { var el = pledge.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : ''; }
    function update() {
      var choice = checked('amount_choice');
      var isOther = choice === 'other';
      if (otherWrap) otherWrap.hidden = !isOther;
      if (other) other.required = isOther;
      var amount = isOther ? (other.value || '') : choice;
      if (finalAmount) finalAmount.value = amount;
      var freq = checked('frequency');
      var to = checked('designation');
      var amountText = amount ? 'R' + Number(amount).toLocaleString('en-ZA').replace(/\u00a0/g, ' ') : 'A gift';
      if (summary) summary.textContent = amountText + (freq === 'Monthly' ? ' every month' : ', once') + ', to ' + (to === 'Where most needed' ? 'where it is needed most' : to) + '.';
    }
    pledge.addEventListener('change', update);
    pledge.addEventListener('input', update);
    update();
  }

  /* ----- Volunteer: pick a role to fill in the form ----- */
  document.querySelectorAll('[data-role]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var select = document.getElementById('v-area');
      if (!select) return;
      select.value = btn.getAttribute('data-role');
      select.dispatchEvent(new Event('change', { bubbles: true }));
      document.querySelectorAll('[data-role]').forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      var name = document.getElementById('v-name');
      if (name) { name.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' }); name.focus({ preventScroll: true }); }
    });
  });

  /* ----- Mobile donate bar: appears once the visitor has scrolled past the first screen ----- */
  var bar = document.querySelector('[data-mobile-donate]');
  if (bar && !/donate\.html/.test(location.pathname)) {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var nearEnd = window.innerHeight + window.scrollY > document.body.scrollHeight - 700;
        bar.classList.toggle('is-shown', window.scrollY > window.innerHeight * 0.9 && !nearEnd);
        ticking = false;
      });
    }, { passive: true });
  } else if (bar) { bar.remove(); }
  if (bar) {
    document.addEventListener('focusin', function (e) { if (e.target.closest('form')) bar.classList.add('is-typing'); });
    document.addEventListener('focusout', function (e) { if (e.target.closest('form')) bar.classList.remove('is-typing'); });
  }

  /* ----- Notice bar: the uniform drive in December and January, otherwise ballroom ----- */
  var noticeText = document.querySelector('[data-notice-text]');
  var noticeLink = document.querySelector('[data-notice-link]');
  if (noticeText && noticeLink) {
    var m = new Date().getMonth() + 1;
    if (m === 12) { noticeText.textContent = 'The school uniform collection is on now.'; noticeLink.textContent = 'Donate a uniform'; noticeLink.href = 'donate.html?to=uniforms'; }
    else if (m === 1) { noticeText.textContent = 'Uniforms go to learners for the new school year.'; noticeLink.textContent = 'Fund a uniform'; noticeLink.href = 'donate.html?to=uniforms'; }
  }

  var year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());
})();
