// Web Audio backend for the existing Blue Moon audio interface.
// A native Audio fallback preserves playback when decoding/local-file access fails.
const BMAudio = (() => {
    const cache = new Map();
    const budget = 96 * 1024 * 1024;
    let context = null, unavailable = false, pcmBytes = 0, unlockInstalled = false;
    const abort = () => Object.assign(new Error('Audio playback interrupted'), {name: 'AbortError'});
    const prefix = (a, start, s) => start + s.length <= a.length &&
        Array.from(s).every((c, i) => a[start + i] === c.charCodeAt(0));

    // Vorbis comments are packet based, not page based. Reassemble laced packets
    // (including packets continued on another Ogg page), by stream serial.
    function readVorbisLoop(data) {
        const a = new Uint8Array(data), view = new DataView(data);
        const streams = new Map();
        const maxPacket = 4 * 1024 * 1024;
        for (let p = 0; p + 27 <= a.length;) {
            if (!prefix(a, p, 'OggS') || a[p + 4] !== 0) return null;
            const count = a[p + 26], table = p + 27, body = table + count;
            if (body > a.length) return null;
            let end = body;
            for (let i = 0; i < count; i++) end += a[table + i];
            if (end > a.length) return null;
            const serial = view.getUint32(p + 14, true);
            if (a[p + 5] & 2) streams.set(serial, {parts: [], size: 0, rate: 0, packet: 0});
            const s = streams.get(serial);
            if (s) {
                let pos = body;
                for (let i = 0; i < count; i++) {
                    const n = a[table + i];
                    s.parts.push(a.subarray(pos, pos + n)); s.size += n; pos += n;
                    if (s.size > maxPacket) return null;
                    if (n === 255) continue;
                    const packet = new Uint8Array(s.size); let k = 0;
                    for (const part of s.parts) { packet.set(part, k); k += part.length; }
                    s.parts = []; s.size = 0;
                    if (s.packet++ === 0) {
                        if (packet[0] !== 1 || !prefix(packet, 1, 'vorbis') || packet.length < 30) {
                            streams.delete(serial); break;
                        }
                        s.rate = new DataView(packet.buffer).getUint32(12, true);
                        if (!s.rate) return null;
                    } else {
                        if (packet[0] !== 3 || !prefix(packet, 1, 'vorbis')) return null;
                        return readComments(packet, s.rate);
                    }
                }
            }
            p = end;
            // Ordinary non-Ogg inputs return at the first header; non-Vorbis
            // streams need not be scanned through their audio data.
            if (!streams.size && !(a[p + 5] & 2)) return null;
        }
        return null;
    }
    function readComments(packet, rate) {
        const v = new DataView(packet.buffer);
        let p = 7;
        const u32 = () => { if (p + 4 > packet.length) throw Error('truncated comment'); const n = v.getUint32(p, true); p += 4; return n; };
        try {
            const vendor = u32(); p += vendor;
            const count = u32();
            if (count > (packet.length - p) / 4) return null;
            const tags = new Map();
            for (let i = 0; i < count; i++) {
                const n = u32();
                if (n > packet.length - p) return null;
                if (n <= 80) {
                    const text = String.fromCharCode(...packet.subarray(p, p + n));
                    const match = /^(LOOPSTART|LOOPLENGTH)=([0-9]+)$/i.exec(text);
                    if (match) {
                        const key = match[1].toUpperCase(), value = Number(match[2]);
                        if (!Number.isSafeInteger(value) || (tags.has(key) && tags.get(key) !== value)) return null;
                        tags.set(key, value);
                    }
                }
                p += n;
            }
            const start = tags.get('LOOPSTART'), length = tags.get('LOOPLENGTH');
            if (start === undefined || !(length > 0) || !Number.isSafeInteger(start + length)) return null;
            return {start: start / rate, end: (start + length) / rate, rate};
        } catch (_) { return null; }
    }
    function loopBounds(meta, buffer) {
        const duration = buffer.duration;
        if (!meta || !(meta.start >= 0 && meta.start < duration && meta.end > meta.start)) return [0, duration];
        if (meta.end > duration + 1 / meta.rate + 1 / buffer.sampleRate) return [0, duration];
        return [meta.start, Math.min(meta.end, duration)];
    }
    function getContext() {
        if (unavailable) return null;
        if (!context) {
            try {
                const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
                if (!Ctor) { unavailable = true; return null; }
                context = new Ctor();
            } catch (_) { unavailable = true; return null; }
            if (!unlockInstalled && typeof window !== 'undefined') {
                unlockInstalled = true;
                const unlock = () => {
                    if (context.state !== 'running' && context.state !== 'closed') {
                        try { context.resume().catch(() => {}); } catch (_) {}
                    }
                };
                for (const event of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click', 'gamepadconnected']) {
                    window.addEventListener(event, unlock, {capture: true, passive: true});
                }
            }
        }
        return context;
    }
    function absolute(src) {
        if (!src) return '';
        try { return new URL(src, document.baseURI).href; } catch (_) { return String(src); }
    }
    function localBytes(url) {
        return new Promise((resolve, reject) => {
            const req = new XMLHttpRequest();
            req.open('GET', url, true); req.responseType = 'arraybuffer';
            req.onload = () => (req.status === 0 || (req.status >= 200 && req.status < 300)) && req.response?.byteLength
                ? resolve(req.response) : reject(Error('Unable to read audio: ' + url));
            req.onerror = req.onabort = req.ontimeout = () => reject(Error('Local audio access blocked: ' + url));
            req.timeout = 15000; req.send();
        });
    }
    async function bytes(url) {
        if (url.startsWith('file:')) return localBytes(url);
        const response = await fetch(url);
        if (!response.ok) throw Error('Audio HTTP ' + response.status + ': ' + url);
        return response.arrayBuffer();
    }
    function trimCache() {
        for (const [key, slot] of cache) {
            if (pcmBytes <= budget) break;
            if (slot.record) { cache.delete(key); pcmBytes -= slot.size; }
        }
    }
    function getSlot(url, ctx) {
        if (cache.has(url)) {
            const slot = cache.get(url); cache.delete(url); cache.set(url, slot); return slot;
        }
        const slot = {record: null, error: null, size: 0, promise: null};
        cache.set(url, slot);
        slot.promise = (async () => {
            const data = await bytes(url);
            const meta = readVorbisLoop(data);
            const buffer = await ctx.decodeAudioData(data);
            const record = {buffer, bounds: loopBounds(meta, buffer)};
            slot.record = record; slot.size = buffer.length * buffer.numberOfChannels * 4;
            if (slot.size > budget) {
                if (cache.get(url) === slot) cache.delete(url);
            } else { pcmBytes += slot.size; trimCache(); }
            return record;
        })().catch(error => { slot.error = error; throw error; });
        slot.promise.catch(() => {});
        return slot;
    }
    function makeNative() { return new Audio(); }
    const warned = new Set();

    class Track {
        constructor(ctx) {
            this._ctx = ctx; this._raw = ''; this._url = ''; this._volume = 1; this._loop = false;
            this._paused = true; this._ended = false; this._duration = NaN; this._offset = 0;
            this._started = 0; this._node = null; this._gain = null; this._record = null;
            this._pending = null; this._native = null;
            this.playbackRate = 1; // effects only: small pitch variations
        }
        get backend() { return this._native ? 'html-audio' : 'web-audio'; }
        get src() { return this._url; }
        set src(value) {
            this.pause();
            if (this._native) {
                this._native.removeAttribute('src'); this._native.load(); this._native = null;
            }
            this._raw = String(value || ''); this._url = absolute(this._raw);
            this._duration = NaN; this._offset = 0; this._ended = false;
        }
        getAttribute(name) { return name === 'src' ? this._raw || null : null; }
        removeAttribute(name) { if (name === 'src') this.src = ''; }
        get volume() { return this._volume; }
        set volume(value) {
            const n = Number(value); if (!Number.isFinite(n)) return;
            this._volume = Math.max(0, Math.min(1, n));
            if (this._gain) this._gain.gain.value = this._volume;
            if (this._native) this._native.volume = this._volume;
        }
        get loop() { return this._loop; }
        set loop(value) {
            const next = !!value; if (next === this._loop) return;
            if (this._node) { this._offset = this.currentTime; this._started = this._ctx.currentTime; }
            this._loop = next;
            if (this._node) this._applyLoop(this._node, this._record);
            if (this._native) this._native.loop = next;
        }
        get duration() { return this._native ? this._native.duration : this._duration; }
        get paused() { return this._native ? this._native.paused : this._paused; }
        get ended() { return this._native ? this._native.ended : this._ended; }
        get currentTime() {
            if (this._native) return this._native.currentTime;
            if (!this._node) return this._offset;
            let t = this._offset + Math.max(0, this._ctx.currentTime - this._started);
            const [start, end] = this._record.bounds;
            if (this._loop && t >= end && end > start) t = start + (t - start) % (end - start);
            return Math.min(this._duration, t);
        }
        set currentTime(value) {
            const n = Number(value); if (!Number.isFinite(n) || n < 0) return;
            if (this._native) { this._native.currentTime = n; return; }
            this._offset = Number.isFinite(this._duration) ? Math.min(n, this._duration) : n;
            this._ended = false;
            if (this._node) {
                const record = this._record; this._stopNode();
                try { this._start(record); } catch (_) { this._paused = true; }
            }
        }
        load() {
            if (!this._url) return;
            const url = this._url;
            const slot = getSlot(url, this._ctx);
            const ready = record => { if (url === this._url && !this._native) this._duration = record.buffer.duration; };
            if (slot.record) ready(slot.record);
            else slot.promise.then(ready, error => {
                if (url === this._url && this._paused && !this._native) this._fallback(error, false);
            }).catch(() => {});
        }
        _fallback(error, warn = true) {
            if (warn && !warned.has(this._url)) {
                warned.add(this._url);
                console.warn('[Blue Moon Audio] Native fallback (custom OGG loops unavailable): ' + this._url, error);
            }
            if (!this._native) {
                const native = makeNative(); native.src = this._url; native.volume = this._volume; native.loop = this._loop;
                if (this._offset) { try { native.currentTime = this._offset; } catch (_) {} }
                this._native = native;
                // Assignment of src starts the media element's normal preload.
            }
            return this._native;
        }
        _applyLoop(node, record) {
            node.loopStart = record.bounds[0]; node.loopEnd = record.bounds[1]; node.loop = this._loop;
        }
        _stopNode() {
            const node = this._node, gain = this._gain;
            this._node = null; this._gain = null; this._record = null;
            if (node) { node.onended = null; try { node.stop(); } catch (_) {} node.disconnect(); }
            if (gain) gain.disconnect();
        }
        _start(record) {
            const ctx = this._ctx, node = ctx.createBufferSource(), gain = ctx.createGain();
            node.buffer = record.buffer; this._applyLoop(node, record);
            if (this.playbackRate !== 1) node.playbackRate.value = this.playbackRate;
            this._duration = record.buffer.duration;
            let offset = Math.min(this._offset, this._duration);
            const [start, end] = record.bounds;
            if (this._loop && offset >= end && end > start) offset = start + (offset - start) % (end - start);
            gain.gain.value = this._volume;
            this._node = node; this._gain = gain; this._record = record;
            this._offset = offset; this._started = ctx.currentTime;
            node.onended = () => {
                if (this._node !== node) return;
                this._stopNode(); this._offset = this._duration; this._ended = true; this._paused = true;
            };
            try { node.connect(gain); gain.connect(ctx.destination); node.start(0, offset); }
            catch (error) { this._stopNode(); throw error; }
        }
        play() {
            if (this._native) {
                this._fallback(null);
                const p = this._native.play(); if (p?.catch) p.catch(() => {}); return p;
            }
            if (!this._url) { const p = Promise.reject(Error('Audio source is empty')); p.catch(() => {}); return p; }
            if (this._pending) return this._pending.promise;
            if (!this._paused && this._node) return Promise.resolve();
            if (this._ended || (this._duration > 0 && this._offset >= this._duration)) this._offset = 0;
            this._ended = false; this._paused = false;
            let resolve, reject;
            const promise = new Promise((a, b) => { resolve = a; reject = b; });
            promise.catch(() => {});
            const pending = {promise, reject}; this._pending = pending;
            const finish = error => {
                if (this._pending !== pending) return;
                this._pending = null;
                if (error) { this._paused = true; reject(error); } else resolve();
            };
            const nativePlay = error => {
                if (this._pending !== pending) return;
                try { Promise.resolve(this._fallback(error).play()).then(() => finish(), finish); }
                catch (e) { finish(e); }
            };
            const ctx = this._ctx;
            const slot = getSlot(this._url, ctx);
            if (slot.error) { nativePlay(slot.error); return promise; }
            // Request resume synchronously, while keyboard/pointer activation is valid.
            // Do not start obsolete sounds after a pause or a source change.
            let resumed;
            try { if (ctx.state !== 'running') resumed = ctx.resume(); }
            catch (error) { finish(error); return promise; }
            if (resumed?.catch) resumed.catch(finish);
            const start = record => {
                if (this._pending !== pending) return;
                const begin = () => {
                    if (this._pending !== pending) return;
                    try { this._start(record); finish(); } catch (error) { nativePlay(error); }
                };
                if (ctx.state === 'running') begin();
                else Promise.resolve(resumed || ctx.resume()).then(begin, finish);
            };
            if (slot.record) start(slot.record);
            else slot.promise.then(start, nativePlay).catch(finish);
            return promise;
        }
        pause() {
            if (this._native) this._native.pause();
            if (this._node) { this._offset = this.currentTime; this._stopNode(); }
            if (this._pending) { const p = this._pending; this._pending = null; p.reject(abort()); }
            this._paused = true;
        }
    }
    return {create() { const ctx = getContext(); return ctx ? new Track(ctx) : makeNative(); }};
})();

function AssetsManager() {
    this.aCarregar = 0;
    this.carregadas = 0;
    this.images = {};
    this.audios = {};
    this.channels = [];
    this.MAX_CHANNELS = 20;
    for(var i = 0; i< this.MAX_CHANNELS; i++){
        this.channels[i] = {
            audio: BMAudio.create(),
            fim: -1
        };
    }
}

AssetsManager.prototype.loadImage = function (key, url) {
    //console.log(`Carregando imagem ${url}...`);

    this.aCarregar++;
    var imagem = new Image();
    imagem.src = url;
    this.images[key] = imagem;
    var that = this;
    imagem.addEventListener("load", function () {
        that.carregadas++;
        //console.log(`Imagem ${that.carregadas}/${that.aCarregar} ${key}: ${url} carregada.`);
    });
}

AssetsManager.prototype.img = function (key) {
    return this.images[key];
}

AssetsManager.prototype.progresso = function () {
    if (this.aCarregar != 0) {
        return this.carregadas / this.aCarregar * 100.0;
    } else return 0.0;

}


AssetsManager.prototype.loadAudio = function (key, url) {
    //console.log(`Carregando audio ${key}: ${url}...`);
    //this.aCarregar++;
    var audio = BMAudio.create();
    audio.src = url;
    // Music is decoded on demand by the theme player; effects remain preloaded.
    if (!/^(?:tema[1-6]|boss)$/i.test(key)) audio.load();
    this.audios[key] = audio;
    var that = this;
    /*audio.addEventListener("canplay", function () {
        //that.carregadas++;
        console.log(`Audio ${that.carregadas}/${that.aCarregar} ${key}: ${url} carregado.`);
    });
    */
}

AssetsManager.prototype.play = function (key, volume = 1, rate = 1) { /* BM_PAUSE_AUDIO_V2 */
    const source = this.audios[key];
    if (!source) throw new Error('Chave de audio inválida: '+key+'!');
    const now = Date.now();
    const duration = Number.isFinite(source.duration) && source.duration > 0 ? source.duration * 1000 : 1000;
    for (const channel of this.channels) {
        // Nunca reutiliza um canal que ainda esta tocando. A reserva protege play pendente.
        if (channel.fim < 0 || channel.audio.ended || (channel.audio.paused && channel.fim < now)) {
            channel.audio.src = source.src;
            channel.audio.playbackRate = rate;
            BMSettings.effect(channel.audio,volume);
            channel.fim = now + duration;
            BMGameOver.playAudio(channel.audio, key);
            break;
        }
    }
}
