(function () {
  var userAgent = navigator.userAgent;
  var ios = /(?:iPhone|iPad|iPod).*?OS (\d+)(?:_(\d+))?/.exec(userAgent);
  var safari = !/Chrome|Chromium|Android/.test(userAgent) &&
    /Version\/(\d+)(?:\.(\d+))?.*Safari\//.exec(userAgent);
  var version = ios || safari;

  if (version && (+version[1] < 14 || (+version[1] === 14 && +(version[2] || 0) < 1))) {
    console.warn("New Relic monitoring is unavailable on this browser.");
    return;
  }

  // Keep the agent synchronous so it initializes before the application.
  document.write('<script src="/newrelic.js"><\/script>');
}());
