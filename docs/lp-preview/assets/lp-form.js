(function () {
  'use strict';

  var FORM_ID = '1FAIpQLScY1DQqqmUwrtQr5STtn8TQttyX6LonBBIgcSl2S7BmIVxdvw';
  var RELAY_URL =
    'https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions';
  var ENTRY = {
    kind: 'entry.1618221376',
    name: 'entry.287201480',
    company: 'entry.406928195',
    email: 'entry.1780946763',
    message: 'entry.721831446'
  };
  var THANKS_URL = {
    consultation: '/lp-preview/thanks/consultation/',
    download: '/lp-preview/thanks/download/'
  };
  var REQUIRED_MESSAGE = '入力してください。';
  var EMAIL_MESSAGE = 'メールアドレスの形式で入力してください。';
  var NETWORK_ERROR_MESSAGE =
    '送信できませんでした。時間をおいて再度お試しいただくか、info@uminoseisaku.com までご連絡ください。';
  var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var REQUEST_TIMEOUT_MS = 15000;

  function setError(fieldName, message) {
    var error = document.getElementById(fieldName + '-error');
    if (error === null) {
      return;
    }
    error.textContent = message;
    if (message === '') {
      error.setAttribute('hidden', '');
    } else {
      error.removeAttribute('hidden');
    }
  }

  function readValue(form, fieldName) {
    var field = form.elements.namedItem(fieldName);
    return field === null || typeof field.value !== 'string' ? '' : field.value.trim();
  }

  function validate(form) {
    var valid = true;
    var fields = ['name', 'company', 'email', 'message'];
    for (var i = 0; i < fields.length; i++) {
      setError(fields[i], '');
    }
    var requiredFields = ['name', 'company', 'email'];
    for (var j = 0; j < requiredFields.length; j++) {
      if (readValue(form, requiredFields[j]) === '') {
        setError(requiredFields[j], REQUIRED_MESSAGE);
        valid = false;
      }
    }
    if (readValue(form, 'email') !== '' && !EMAIL_PATTERN.test(readValue(form, 'email'))) {
      setError('email', EMAIL_MESSAGE);
      valid = false;
    }
    return valid;
  }

  function buildMailBody(form, kind, pageSlug) {
    return [
      ['種類', kind + ' ' + pageSlug],
      ['会社名', readValue(form, 'company')],
      ['お名前', readValue(form, 'name')],
      ['メールアドレス', readValue(form, 'email')],
      ['ご相談の内容', readValue(form, 'message')]
    ].map(function (line) { return line[0] + ': ' + line[1]; }).join('\n');
  }

  function send(form, kind, pageSlug) {
    var status = document.getElementById('form-status');
    var fields = {};
    fields[ENTRY.kind] = kind + ' ' + pageSlug;
    fields[ENTRY.name] = readValue(form, 'name');
    fields[ENTRY.company] = readValue(form, 'company');
    fields[ENTRY.email] = readValue(form, 'email');
    fields[ENTRY.message] = readValue(form, 'message');
    if (status !== null) {
      status.textContent = '';
    }
    var controller = new AbortController();
    var timeout = window.setTimeout(function () { controller.abort(); }, REQUEST_TIMEOUT_MS);
    fetch(RELAY_URL, { method: 'POST', body: JSON.stringify({ formId: FORM_ID, fields: fields }), signal: controller.signal }).then(
      function (response) {
        if (!response.ok) {
          throw new Error('relay responded with status ' + response.status);
        }
        return response.json();
      }
    ).then(
      function (outcome) {
        if (outcome === null || typeof outcome !== 'object' || outcome.result !== 'ok') {
          throw new Error('form submission was not accepted: ' + String(outcome && outcome.reason));
        }
      }
    ).then(
      function () {
        window.clearTimeout(timeout);
        if (window.uminoGa4) {
          window.uminoGa4.trackFormSubmit('lp-preview');
        }
        window.location.href = THANKS_URL[kind];
      },
      function () {
        window.clearTimeout(timeout);
        if (status !== null) {
          status.textContent = NETWORK_ERROR_MESSAGE;
          var mailLink = status.parentElement.querySelector('a[href^="mailto:"]');
          if (mailLink === null) {
            mailLink = document.createElement('a');
            status.parentElement.appendChild(mailLink);
          }
          mailLink.href = 'mailto:info@uminoseisaku.com?subject=' + encodeURIComponent('お問い合わせフォームの送信') + '&body=' + encodeURIComponent(buildMailBody(form, kind, pageSlug));
          mailLink.textContent = 'メールで連絡';
        }
      }
    );
  }

  function init() {
    var form = document.getElementById('inquiry-form');
    if (form === null) {
      return;
    }
    var pageSlug = form.getAttribute('data-page-slug') || '';
    var firstField = document.getElementById('company');
    if (firstField !== null) {
      document.querySelectorAll('a[data-focus-first]').forEach(function (link) {
        link.addEventListener('click', function () {
          firstField.focus();
        });
      });
    }
    document.querySelectorAll('a[data-select-kind]').forEach(function (link) {
      link.addEventListener('click', function () {
        var selected = link.getAttribute('data-select-kind');
        var radio = form.querySelector('input[name="kind"][value="' + selected + '"]');
        if (radio) {
          radio.checked = true;
        }
      });
    });
    var sticky = document.querySelector('.sticky');
    var formCard = form.closest('.form-card');
    var closing = document.querySelector('.closing');
    if (typeof IntersectionObserver !== 'undefined' && sticky !== null && formCard !== null && closing !== null) {
      var formVisible = false;
      var closingVisible = false;
      var updateSticky = function () {
        sticky.style.display = formVisible || closingVisible ? 'none' : '';
      };
      new IntersectionObserver(function (entries) {
        formVisible = entries.some(function (entry) { return entry.isIntersecting; });
        updateSticky();
      }).observe(formCard);
      new IntersectionObserver(function (entries) {
        closingVisible = entries.some(function (entry) { return entry.isIntersecting; });
        updateSticky();
      }).observe(closing);
    }
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var submitter = event.submitter;
      var checkedKind = form.querySelector('input[name="kind"]:checked');
      var kind = submitter && submitter.value ? submitter.value : (checkedKind ? checkedKind.value : 'consultation');
      if (!Object.prototype.hasOwnProperty.call(THANKS_URL, kind)) {
        return;
      }
      if (validate(form)) {
        send(form, kind, pageSlug);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
