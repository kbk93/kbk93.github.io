// "Visitors on the site right now", loaded on every page.
// Each open browser says "I'm here" on a free public MQTT broker (no account,
// nothing stored on GitHub): a retained message under benkhalifa.tn/v1/online/<id>,
// repeated every 45 s and erased when the visitor leaves (or by the broker's
// "last will" when the connection drops). The Random page reads those messages
// and counts the fresh ones. Only a random id and the time are sent: no IP,
// no page, nothing about the visitor.
(function () {
  if (!window.WebSocket || !window.TextEncoder) return;
  if (/^\/(manage|admin)\//.test(location.pathname)) return;

  var BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  var ROOT = 'benkhalifa.tn/v1/online/';
  var BEAT = 45000, FRESH = 130000;
  var enc = new TextEncoder(), dec = new TextDecoder();

  function myId() {
    var id;
    try { id = localStorage.getItem('kbk-online-id'); } catch (e) {}
    if (!id || !/^[a-z0-9]{12}$/.test(id)) {
      id = '';
      for (var i = 0; i < 12; i++) id += 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)];
      try { localStorage.setItem('kbk-online-id', id); } catch (e) {}
    }
    return id;
  }
  var ID = myId();

  // ---- a very small MQTT 3.1.1 client (QoS 0 only) over WebSocket ----
  function str(s) { var b = enc.encode(s); return [b.length >> 8, b.length & 255].concat(Array.from(b)); }
  function packet(type, body) {
    var len = body.length, head = [type];
    do { var d = len % 128; len = Math.floor(len / 128); head.push(len > 0 ? d | 128 : d); } while (len > 0);
    return new Uint8Array(head.concat(body));
  }

  function Client(url, opts) {
    var self = this, buf = new Uint8Array(0), ping = null;
    self.ok = false;
    var ws;
    try { ws = new WebSocket(url, 'mqtt'); } catch (e) { setTimeout(function () { opts.onfail && opts.onfail(); }); return; }
    ws.binaryType = 'arraybuffer';
    self.ws = ws;
    var failTimer = setTimeout(function () { if (!self.ok) { try { ws.close(); } catch (e) {} } }, 8000);

    ws.onopen = function () {
      var flags = 0x02, payload = str('kbk-' + ID + '-' + Math.random().toString(36).slice(2, 8));
      if (opts.will) {
        flags |= 0x04 | 0x20;
        payload = payload.concat(str(opts.will), [0, 0]);
      }
      ws.send(packet(0x10, str('MQTT').concat([4, flags, 0, 60], payload)));
    };
    ws.onmessage = function (ev) {
      var add = new Uint8Array(ev.data), nb = new Uint8Array(buf.length + add.length);
      nb.set(buf); nb.set(add, buf.length); buf = nb;
      for (;;) {
        if (buf.length < 2) return;
        var mul = 1, len = 0, i = 1, d;
        do { if (i >= buf.length) return; d = buf[i++]; len += (d & 127) * mul; mul *= 128; } while (d & 128);
        if (buf.length < i + len) return;
        var type = buf[0] >> 4, flags = buf[0] & 15, body = buf.subarray(i, i + len);
        buf = buf.slice(i + len);
        if (type === 2) {
          self.ok = true; clearTimeout(failTimer);
          ping = setInterval(function () { self.send(new Uint8Array([0xC0, 0])); }, 30000);
          opts.onready && opts.onready(self);
        } else if (type === 3 && opts.onmsg) {
          var tl = (body[0] << 8) | body[1], topic = dec.decode(body.subarray(2, 2 + tl));
          var off = 2 + tl + (((flags >> 1) & 3) ? 2 : 0);
          opts.onmsg(topic, dec.decode(body.subarray(off)), !!(flags & 1));
        }
      }
    };
    ws.onclose = ws.onerror = function () {
      clearInterval(ping); clearTimeout(failTimer);
      var was = self.ok; self.ok = false;
      if (self.closed) return;
      self.closed = true;
      if (was) opts.onlost && opts.onlost(); else opts.onfail && opts.onfail();
    };
  }
  Client.prototype.send = function (bytes) { try { if (this.ws.readyState === 1) this.ws.send(bytes); } catch (e) {} };
  Client.prototype.publish = function (topic, text, retain) {
    this.send(packet(0x30 | (retain ? 1 : 0), str(topic).concat(Array.from(enc.encode(text)))));
  };
  Client.prototype.subscribe = function (filter) { this.send(packet(0x82, [0, 1].concat(str(filter), [0]))); };
  Client.prototype.end = function () { this.closed = true; this.send(new Uint8Array([0xE0, 0])); try { this.ws.close(); } catch (e) {} };
  // shared with the Play! page (online games go through the same free brokers)
  window.KBKMqtt = { Client: Client, brokers: BROKERS };

  // ---- say "I'm here" ----
  var me = null, beat = null, tries = 0;
  function hello() { if (me && me.ok) me.publish(ROOT + ID, JSON.stringify({ t: Date.now() }), true); }
  function announce(k) {
    k = k || 0;
    if (document.hidden) return;
    me = new Client(BROKERS[k % BROKERS.length], {
      will: ROOT + ID,
      onready: function () { tries = 0; hello(); clearInterval(beat); beat = setInterval(hello, BEAT); },
      onfail: function () { if (++tries < 4) setTimeout(function () { announce(k + 1); }, 1500); },
      onlost: function () { clearInterval(beat); setTimeout(function () { announce(k); }, 3000); }
    });
  }
  function leave() {
    clearInterval(beat);
    if (me && me.ok) { me.publish(ROOT + ID, '', true); me.end(); }
    me = null;
  }
  window.addEventListener('pagehide', leave);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && (!me || me.closed)) announce();
  });
  setTimeout(announce, 800);

  // ---- count (used by the Random page) ----
  // Reads both brokers, so a visitor counted on either one is seen.
  window.KBKOnline = {
    watch: function (cb) {
      var seen = {}, alive = 0;
      function count() {
        var now = Date.now(), n = 0;
        for (var k in seen) { if (now - seen[k] < FRESH) n++; else delete seen[k]; }
        seen[ID] = seen[ID] || now; // this visitor is here, whatever happens
        cb(Math.max(n, 1), alive > 0);
      }
      BROKERS.forEach(function (url) {
        (function open() {
          new Client(url, {
            onready: function (c) { alive++; c.subscribe(ROOT + '+'); count(); },
            onmsg: function (topic, text, retained) {
              var id = topic.slice(ROOT.length);
              if (!/^[a-z0-9]{12}$/.test(id)) return;
              if (!text) { if (id !== ID) delete seen[id]; count(); return; }
              var t; try { t = JSON.parse(text).t; } catch (e) { return; }
              if (typeof t !== 'number') return;
              // a retained message is an old "I'm here": keep it only if recent enough
              var age = Date.now() - t;
              if (retained && (age > FRESH || age < -FRESH)) return;
              seen[id] = Date.now() - (retained ? Math.max(0, age) : 0);
              count();
            },
            onlost: function () { alive--; setTimeout(open, 4000); },
            onfail: function () { setTimeout(open, 15000); }
          });
        })();
      });
      setInterval(count, 10000);
      count();
    }
  };
})();
