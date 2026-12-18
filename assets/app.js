(function () {
  'use strict';

  var WA_NUMBER = '201098616199'; // 01098616199

  function waLink(text) {
    return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text);
  }

  // كل عنصر عنده data-wa بيتحول للينك واتساب برسالة جاهزة
  var waEls = document.querySelectorAll('[data-wa]');
  for (var i = 0; i < waEls.length; i++) {
    waEls[i].setAttribute('href', waLink(waEls[i].getAttribute('data-wa')));
    waEls[i].setAttribute('target', '_blank');
    waEls[i].setAttribute('rel', 'noopener');
  }

  // أيام الأسبوعين الجايين في قائمة اليوم (الجمعة إجازة المركز)
  var dateEl = document.getElementById('date');

  function isoOf(d) {
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  function prettyDate(iso) {
    var d = new Date(iso + 'T12:00:00');
    return d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  if (dateEl) {
    var today = new Date();
    var added = 0;
    for (var n = 0; added < 14 && n < 40; n++) {
      var d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + n);
      if (d.getDay() === 5) continue; // الجمعة إجازة المركز
      var opt = document.createElement('option');
      opt.value = isoOf(d);
      var label = prettyDate(opt.value);
      if (n === 0) label = 'النهاردة — ' + label;
      if (n === 1) label = 'بكرة — ' + label;
      opt.textContent = label;
      dateEl.appendChild(opt);
      added++;
    }
  }

  // فورم الحجز: تحقق من الاسم والرقم، تأكيد جوه الأبليكشن، وبعدها واتساب
  var form = document.getElementById('bookForm');
  var nameEl = document.getElementById('name');
  var phoneEl = document.getElementById('phone');
  var nameHint = document.getElementById('nameHint');
  var phoneHint = document.getElementById('phoneHint');
  var confirmEl = document.getElementById('bookingConfirm');
  var summaryEl = document.getElementById('confirmSummary');
  var confirmWa = document.getElementById('confirmWa');

  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  var FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

  function onlyDigits(value) {
    var out = '';
    for (var i = 0; i < value.length; i++) {
      var ch = value.charAt(i);
      var a = AR_DIGITS.indexOf(ch);
      var f = FA_DIGITS.indexOf(ch);
      if (a > -1) out += a;
      else if (f > -1) out += f;
      else if (ch >= '0' && ch <= '9') out += ch;
    }
    return out;
  }

  function arNum(n) {
    return String(n).replace(/[0-9]/g, function (c) { return AR_DIGITS.charAt(Number(c)); });
  }

  function phoneError(digits) {
    if (!digits) return 'اكتب رقم الموبايل عشان المركز يقدر يكلمك.';
    if (digits.length !== 11) return 'رقم الموبايل لازم يكون ١١ رقم — كتبت ' + arNum(digits.length) + ' رقم.';
    if (digits.slice(0, 2) !== '01') return 'رقم الموبايل لازم يبدأ بـ ٠١';
    if ('0125'.indexOf(digits.charAt(2)) === -1) {
      return 'الرقم مش مظبوط — أكواد الموبايل في مصر ٠١٠ أو ٠١١ أو ٠١٢ أو ٠١٥';
    }
    return '';
  }

  function setError(el, hint, message) {
    if (hint) hint.textContent = message || '';
    if (!el) return;
    if (message) {
      el.classList.add('invalid');
      el.setAttribute('aria-invalid', 'true');
    } else {
      el.classList.remove('invalid');
      el.removeAttribute('aria-invalid');
    }
  }

  if (phoneEl) {
    phoneEl.addEventListener('input', function () {
      var clean = onlyDigits(phoneEl.value).slice(0, 11);
      if (clean !== phoneEl.value) phoneEl.value = clean;
      if (phoneHint && phoneHint.textContent) setError(phoneEl, phoneHint, phoneError(clean));
    });
  }

  if (nameEl) {
    nameEl.addEventListener('input', function () {
      if (nameHint && nameHint.textContent && nameEl.value.trim()) setError(nameEl, nameHint, '');
    });
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var name = ((nameEl && nameEl.value) || '').trim();
      var digits = onlyDigits((phoneEl && phoneEl.value) || '');
      var firstBad = null;

      if (!name) {
        setError(nameEl, nameHint, 'اكتب اسمك عشان المركز يعرف يناديك.');
        firstBad = nameEl;
      } else {
        setError(nameEl, nameHint, '');
      }

      var pErr = phoneError(digits);
      if (pErr) {
        setError(phoneEl, phoneHint, pErr);
        if (!firstBad) firstBad = phoneEl;
      } else {
        setError(phoneEl, phoneHint, '');
      }

      if (firstBad) {
        if (confirmEl) confirmEl.hidden = true;
        firstBad.focus();
        return;
      }

      var svcEl = document.getElementById('service');
      var service = svcEl ? svcEl.options[svcEl.selectedIndex].text : '';
      var day = (dateEl && dateEl.value) ? prettyDate(dateEl.value) : 'مش محدد — نظبطه على واتساب';
      var timeEl = document.getElementById('time');
      var time = timeEl ? timeEl.value : '';

      var text = [
        'حجز جديد من أبليكشن هير دايركشن',
        '',
        'الاسم: ' + name,
        'الموبايل: ' + digits,
        'الخدمة: ' + service,
        'اليوم: ' + day,
        'الميعاد: ' + time
      ].join('\n');

      var url = waLink(text);

      // تأكيد واضح جوه الأبليكشن قبل ما واتساب يفتح
      if (summaryEl) {
        summaryEl.textContent = '';
        var rows = [
          ['الاسم', name],
          ['الموبايل', digits],
          ['الخدمة', service],
          ['اليوم', day],
          ['الميعاد', time]
        ];
        for (var r = 0; r < rows.length; r++) {
          var row = document.createElement('div');
          row.className = 'r';
          var k = document.createElement('span');
          k.textContent = rows[r][0];
          var v = document.createElement('span');
          v.textContent = rows[r][1];
          row.appendChild(k);
          row.appendChild(v);
          summaryEl.appendChild(row);
        }
      }
      if (confirmWa) confirmWa.setAttribute('href', url);
      if (confirmEl) {
        confirmEl.hidden = false;
        if (confirmEl.scrollIntoView) confirmEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }

      window.open(url, '_blank');
    });
  }

  // زرار التثبيت (يظهر لما المتصفح يسمح)
  var deferredPrompt = null;
  var installBtn = document.getElementById('installBtn');
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn) installBtn.hidden = false;
  });
  if (installBtn) {
    installBtn.addEventListener('click', function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () {
        deferredPrompt = null;
        installBtn.hidden = true;
      });
    });
  }
  window.addEventListener('appinstalled', function () {
    if (installBtn) installBtn.hidden = true;
  });

  // ---------- التنقل بين الشاشات (جوه نفس الصفحة، من غير أي تحميل) ----------
  var screens = document.querySelectorAll('.screen');
  var NAMES = ['home', 'book', 'services', 'gallery', 'contact'];

  function currentName() {
    var h = (location.hash || '').replace('#', '');
    return NAMES.indexOf(h) > -1 ? h : 'home';
  }

  function showScreen() {
    var name = currentName();
    for (var s = 0; s < screens.length; s++) {
      screens[s].hidden = screens[s].getAttribute('data-screen') !== name;
    }
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', showScreen);
  showScreen();

  // سيرفس وركر (بيشتغل على http/https بس، مش على ملف محلي)
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }
})();
