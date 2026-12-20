/* Passkeys (Face ID / Touch ID / screen lock) in the browser, for MMM Sales.
   Turns the server's JSON options into what the phone needs, and the phone's answer back into JSON.
   window.MMMPasskey.supported()  -> true when this browser can use passkeys
   window.MMMPasskey.create(opts) -> credential JSON to send to .../register/verify
   window.MMMPasskey.get(opts)    -> credential JSON to send to .../login/verify
   window.MMMPasskey.friendly(e)  -> a plain sentence for an error */
(function () {
  'use strict';
  function toBuf(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u.buffer;
  }
  function toB64(buf) {
    var u = new Uint8Array(buf), s = '';
    for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function creationOptions(o) {
    var p = Object.assign({}, o, {challenge: toBuf(o.challenge), user: Object.assign({}, o.user, {id: toBuf(o.user.id)})});
    p.excludeCredentials = (o.excludeCredentials || []).map(function (c) { return Object.assign({}, c, {id: toBuf(c.id)}); });
    return p;
  }
  function requestOptions(o) {
    var p = Object.assign({}, o, {challenge: toBuf(o.challenge)});
    p.allowCredentials = (o.allowCredentials || []).map(function (c) { return Object.assign({}, c, {id: toBuf(c.id)}); });
    return p;
  }
  function supported() {
    return !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create && window.isSecureContext);
  }
  async function create(opts) {
    var cred = await navigator.credentials.create({publicKey: creationOptions(opts.options)});
    var r = cred.response;
    return {id: cred.id, rawId: toB64(cred.rawId), type: cred.type,
      response: {clientDataJSON: toB64(r.clientDataJSON), attestationObject: toB64(r.attestationObject),
        transports: r.getTransports ? r.getTransports() : []},
      clientExtensionResults: cred.getClientExtensionResults ? cred.getClientExtensionResults() : {}};
  }
  async function get(opts) {
    var cred = await navigator.credentials.get({publicKey: requestOptions(opts.options)});
    var r = cred.response;
    return {id: cred.id, rawId: toB64(cred.rawId), type: cred.type,
      response: {clientDataJSON: toB64(r.clientDataJSON), authenticatorData: toB64(r.authenticatorData),
        signature: toB64(r.signature), userHandle: r.userHandle ? toB64(r.userHandle) : null},
      clientExtensionResults: cred.getClientExtensionResults ? cred.getClientExtensionResults() : {}};
  }
  function friendly(e) {
    var n = e && e.name;
    if (n === 'NotAllowedError' || n === 'AbortError') return 'Cancelled. Try again when you\'re ready.';
    if (n === 'InvalidStateError') return 'Face ID is already set up on this device. You\u2019re all set.';
    if (n === 'SecurityError') return 'Passkeys only work on the real MMM Sales site.';
    return (e && e.message) || 'Something went wrong. Try again.';
  }
  // True when the browser says this device already holds a passkey for this account (excludeCredentials matched).
  function already(e) { return !!(e && (e.name === 'InvalidStateError' || e.already)); }
  window.MMMPasskey = {supported: supported, create: create, get: get, friendly: friendly, already: already};
})();
