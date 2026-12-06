(() => {
"use strict";
const frequencies = Array.from({ length: 61 }, (_, i) => 20 * 1000 ** (i / 60));

function sweep(rate, seconds, low, high, level) {
  const samples = new Float32Array(Math.round(rate * seconds));
  const ratio = Math.log(high / low);
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const phase = 2 * Math.PI * low * seconds / ratio * Math.expm1(t * ratio / seconds);
    const fade = Math.min(1, t / .02, (seconds - t) / .02);
    samples[i] = level * fade * Math.sin(phase);
  }
  return samples;
}

function fft(real, imag, inverse = false) {
  const n = real.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) { j ^= bit; bit >>= 1; }
    j ^= bit;
    if (i < j) {
      const r = real[i], im = imag[i];
      real[i] = real[j];
      imag[i] = imag[j];
      real[j] = r;
      imag[j] = im;
    }
  }
  for (let size = 2; size <= n; size *= 2) {
    const half = size / 2;
    const angle = (inverse ? 2 : -2) * Math.PI / size;
    const stepR = Math.cos(angle);
    const stepI = Math.sin(angle);
    for (let start = 0; start < n; start += size) {
      let wr = 1;
      let wi = 0;
      for (let k = start; k < start + half; k++) {
        const r = wr * real[k + half] - wi * imag[k + half];
        const im = wr * imag[k + half] + wi * real[k + half];
        real[k + half] = real[k] - r;
        imag[k + half] = imag[k] - im;
        real[k] += r;
        imag[k] += im;
        const next = wr * stepR - wi * stepI;
        wi = wr * stepI + wi * stepR;
        wr = next;
      }
    }
  }
}

function pinkNoise(rate) {
  const length = 4 * rate;
  const size = 2 ** Math.ceil(Math.log2(length));
  const real = new Float64Array(size), imag = new Float64Array(size);
  // Fixed phases keep the acoustic stimulus repeatable across verification passes.
  let seed = 73939;
  const last = Math.floor(Math.min(20000, rate * .47) * size / rate);
  for (let bin = Math.ceil(20 * size / rate); bin <= last; bin++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const phase = 2 * Math.PI * seed / 4294967296;
    const amplitude = 1 / Math.sqrt(bin);
    real[bin] = real[size-bin] = amplitude * Math.cos(phase);
    imag[bin] = amplitude * Math.sin(phase);
    imag[size-bin] = -imag[bin];
  }
  fft(real, imag, true);
  const samples = new Float32Array(length);
  let peak = 0;
  for (let i = 0; i < length; i++) {
    samples[i] = real[i] * Math.min(1, i / (rate * .02), (length-1-i) / (rate * .02));
    peak = Math.max(peak, Math.abs(samples[i]));
  }
  return samples.map(v => v * .22 / peak);
}

function findMarker(recording, marker, rate, earliest = 0) {
  recording = recording.subarray(earliest, earliest + Math.round(rate * 1.8));
  const length = recording.length;
  if (length < marker.length) return -1;
  const n = 2 ** Math.ceil(Math.log2(length + marker.length));
  const r = new Float64Array(n), ri = new Float64Array(n);
  const m = new Float64Array(n), mi = new Float64Array(n);
  r.set(recording.subarray(0, length));
  m.set(marker);
  fft(r, ri);
  fft(m, mi);
  for (let i = 0; i < n; i++) {
    const product = r[i] * m[i] + ri[i] * mi[i];
    ri[i] = ri[i] * m[i] - r[i] * mi[i];
    r[i] = product;
  }
  fft(r, ri, true);
  let energy = 0;
  let referenceEnergy = 0;
  for (let i = 0; i < marker.length; i++) {
    energy += recording[i] ** 2;
    referenceEnergy += marker[i] ** 2;
  }
  let best = 0, index = -1;
  for (let i = 0; i <= length - marker.length; i++) {
    const value = Math.abs(r[i]) / n / Math.sqrt(Math.max(energy, 1e-12) * referenceEnergy);
    if (value > best) { best = value; index = i; }
    if (i < length - marker.length) energy += recording[i + marker.length] ** 2 - recording[i] ** 2;
  }
  return best >= .12 ? index + earliest : -1;
}

function accumulate(real, imag, power) {
  fft(real, imag);
  for (let i = 0; i < power.length; i++) power[i] += real[i] ** 2 + imag[i] ** 2;
}

function bands(power, rate) {
  const binWidth = rate / (power.length * 2);
  const halfBand = 2 ** (1 / 12);
  return frequencies.map(hz => {
    if (hz * halfBand >= rate / 2) return null;
    const low = Math.max(1, Math.round(hz / halfBand / binWidth));
    const high = Math.max(low, Math.round(hz * halfBand / binWidth));
    let sum = 0;
    for (let i = low; i <= high; i++) sum += power[i];
    return sum / (high - low + 1);
  });
}

function spectrum(samples, n, rate) {
  const real = new Float64Array(n);
  real.set(samples.subarray(0, n));
  const power = new Float64Array(n / 2);
  accumulate(real, new Float64Array(n), power);
  return bands(power, rate);
}

function welch(channels, rate) {
  const n = 8192;
  const real = new Float64Array(n), imag = new Float64Array(n);
  const power = new Float64Array(n / 2);
  const window = Float64Array.from({ length: n }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / n));
  let frames = 0;
  for (const samples of channels) {
    for (let offset = 0; offset + n <= samples.length; offset += n / 2) {
      for (let i = 0; i < n; i++) real[i] = samples[offset + i] * window[i];
      imag.fill(0);
      accumulate(real, imag, power);
      frames++;
    }
  }
  return bands(power, rate).map(value => value === null ? null : value / frames);
}

function relativeResponse(reference, captured, usable, minimumMidBands, anchor = [300, 2500]) {
  const response = frequencies.map((hz, i) => ({
    hz,
    db: usable(i) ? 10 * Math.log10(captured[i] / reference[i]) : null
  }));
  const mid = response.filter(p => p.hz >= anchor[0] && p.hz <= anchor[1] && p.db !== null)
    .map(p => p.db).sort((a, b) => a - b);
  if (mid.length < minimumMidBands) throw new Error('Too little signal in the reference range. Check playback and repeat the measurement.');
  const median = mid[Math.floor(mid.length / 2)];
  return response.map(p => ({ hz: p.hz, db: p.db === null ? null : p.db - median }));
}

function sweepResponse(signal, recording, quiet, rate) {
  const n = 2 ** Math.ceil(Math.log2(recording.length));
  const reference = spectrum(signal, n, rate);
  const captured = spectrum(recording, n, rate);
  const noise = spectrum(quiet, n, rate).map(value => value * recording.length / quiet.length);
  return filteredResponse(reference, captured, noise, 0, 5);
}

function trackResponse(channels, recording, quiet, rate, anchor) {
  const reference = welch(channels, rate);
  const captured = welch([recording], rate);
  const noise = welch([quiet], rate);
  return filteredResponse(reference, captured, noise, Math.max(...reference) * .0001, 2, anchor);
}

function subtractNoise(captured, noise, minimumRatio) {
  if (captured === null || captured <= Math.max(1e-14, noise * minimumRatio)) return null;
  return captured - noise;
}

function filteredResponse(reference, captured, noise, referenceFloor, minimumMidBands, anchor) {
  const clean = captured.map((value, i) => subtractNoise(value, noise[i], 10));
  return relativeResponse(reference, clean, i => reference[i] > referenceFloor && clean[i] !== null, minimumMidBands, anchor);
}

function eqSettings(response, centers) {
  return centers.map((hz, index) => {
    const left = index ? Math.sqrt(hz * centers[index - 1]) : hz / Math.sqrt(2);
    const right = index < centers.length - 1 ? Math.sqrt(hz * centers[index + 1]) : hz * Math.sqrt(2);
    const points = response.filter(p => p.hz >= left && p.hz <= right);
    const levels = points.filter(p => p.db !== null).map(p => p.db).sort((a, b) => a - b);
    if (levels.length < Math.max(2, Math.ceil(points.length * .65))) return { hz, gain: null };
    const median = levels[Math.floor(levels.length / 2)];
    const broadDip = levels.filter(db => db <= -1).length / levels.length >= .75;
    const gain = Math.round(Math.max(-12, Math.min(broadDip ? 12 : 0, -median)));
    return { hz, gain: Math.abs(median) < 1 ? 0 : gain };
  });
}


const $ = id => document.getElementById(id);
const status = $('status');
const accent = '#78adff';
const savedColor = '#ffad69';
const noiseColor = '#f39d72';
const referenceColor = '#a6acff';
const rawColor = '#93a4ae';
const noiseEnd = 2.1;
const noiseStart = .24;
const filterEnd = 2.85;
let track, active;
const sweepAverages = new Map();
function accumulateSweep(key, response) {
  let average = sweepAverages.get(key);
  if (!average) {
    average = {count:0, bins:frequencies.map(() => ({sum:0, count:0}))};
    sweepAverages.set(key, average);
  }
  average.count++;
  average.response = response.map(({hz,db},i) => {
    const bin = average.bins[i];
    if (Number.isFinite(db)) { bin.sum += db; bin.count++; }
    return {hz, db:bin.count ? bin.sum / bin.count : null};
  });
}
let microphoneTrace, preliminaryResponse;
const comparisonFrames = {};
function drawComparison() {
  if (mode === 'auto') {
    draw($('auto-spectrum'), microphoneTrace ? [{color:accent,points:microphoneTrace}] : [], true);
    return;
  }
  if (mode !== 'sweep' && mode !== 'track') return;
  const saved = comparisonFrames[mode];
  const lines = [];
  if (saved) lines.push({color:referenceColor,points:saved.source});
  const mic = microphoneTrace || saved?.mic;
  if (mic) lines.push({color:accent,points:mic});
  draw($('comparison-chart'),lines,true);
}
let lastMeasurementMode = 'sweep';
let mode = 'auto', monitor, monitorTicket = 0, micPending = false;
let sweepPlayback;
let continuousNoise = null;
function stopContinuousNoise() {
  if (!continuousNoise) return;
  const {context, source, frame} = continuousNoise;
  continuousNoise = null;
  cancelAnimationFrame(frame);
  source.stop();
  context.close();
  $('continuous-noise').textContent = 'Play continuous pink noise';
  $('continuous-noise').setAttribute('aria-pressed','false');
  $('noise-reference-key').hidden = true;
  micUI();
}
$('continuous-noise').onclick = async () => {
  if (continuousNoise) return stopContinuousNoise();
  const context = new AudioContext();
  const samples = pinkNoise(context.sampleRate);
  const source = context.createBufferSource();
  source.buffer = context.createBuffer(1,samples.length,context.sampleRate);
  source.buffer.copyToChannel(samples,0);
  source.loop = true;
  source.connect(context.destination);
  const read = makeAnalyser(context,source);
  const session = {context,source,frame:0};
  continuousNoise = session;
  source.start();
  $('continuous-noise').textContent = 'Stop pink noise';
  $('continuous-noise').setAttribute('aria-pressed','true');
  $('noise-reference-key').hidden = false;
  micUI();
  try {
    await context.resume();
    let last = -100;
    function tick(now) {
      if (continuousNoise !== session) return;
      if (now-last >= 90) {
        const lines = [{color:referenceColor,points:referencePoints(read())}];
        if (monitor && microphoneTrace) lines.push({color:accent,points:microphoneTrace});
        draw($('live-chart'),lines,true);
        last = now;
      }
      session.frame = requestAnimationFrame(tick);
    }
    tick(performance.now());
  } catch(error) {
    if (continuousNoise === session) { stopContinuousNoise(); status.textContent = error.message; }
  }
};
window.addEventListener('pagehide', stopContinuousNoise);
function sweepLabel(){return sweepPlayback ? 'Stop playback' : monitor ? ($('sweep-signal').value === 'pink' ? 'Measure pink noise' : 'Run sweep · 20 Hz–20 kHz') : 'Play without microphone';}
for (const button of document.querySelectorAll('.mic-connect')) {
  button.onclick = () => { if (!monitor && !micPending && !active) startMonitor(); };
}
function micUI() {
  const on = Boolean(monitor || active);
  if (!active) $('measure').textContent = sweepLabel();
  $('live-display').hidden = mode !== 'analyzer' || (!on && !continuousNoise);
  if (!on) updateMeter();
  for (const button of document.querySelectorAll('.mic-connect')) {
    const modes = button.dataset.for || (button.closest('footer') ? 'analyzer' : 'instrument');
    button.hidden = on || !modes.split(' ').includes(mode);
    button.disabled = micPending;
  }
  $('instrument-caption').textContent = monitor ? 'Reference (violet) · microphone (blue)' : 'Reference';
  $('monitor').setAttribute('aria-pressed', String(on));
  $('monitor').disabled = Boolean(active);
  $('mic-state').textContent = active ? 'Measurement' : micPending ? 'Connecting…' : on ? 'Live' : 'Off';
  $('noise-cut').disabled = !monitor || Boolean(active);
}
function stopMonitor() {
  microphoneTrace = null;
  if (mode === 'auto') drawComparison();
  monitorTicket++;
  micPending = false;
  if (monitor) {
    cancelAnimationFrame(monitor.frame);
    monitor.stream.getTracks().forEach(t => t.stop());
    monitor.context.close();
    monitor = null;
  }
  $('noise-state').textContent = '';
  $('noise-cut').textContent = 'Filter noise';
  micUI();
  draw($('live-chart'), [], true);
}
async function startMonitor() {
  if (active || monitor) return;
  const ticket = ++monitorTicket;
  micPending = true; micUI();
  let stream, context;
  try {
    context = new AudioContext();
    await context.resume();
    stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    if (ticket !== monitorTicket) { stream.getTracks().forEach(t=>t.stop()); await context.close(); return; }
    const read = makeAnalyser(context,context.createMediaStreamSource(stream),1,true);
    const m = {context,stream,frame:0, floor:null, samples:0, until:0};
    monitor = m; micPending = false; micUI();
    status.textContent = '';
    let last = -100;
    function tick(now) {
      if (monitor !== m) return;
      m.frame = requestAnimationFrame(tick);
      if (active) return;
      if (now-last < 90) return;
      last = now;
      let power = read();
      if (m.until) {
        m.samples++;
        power.forEach((v,i)=>{m.floor[i] += ((v || 0)-m.floor[i])/m.samples});
        if (now >= m.until) {m.until=0; $('noise-state').textContent='Noise floor applied'; $('noise-cut').textContent='Reset filter';}
      } else if (m.floor) power = power.map((v,i)=>v===null ? null : Math.max(0,v-m.floor[i]));
      m.sampleTime = now;
      microphoneTrace=referencePoints(power);
      drawComparison();
      if (!continuousNoise) draw($('live-chart'),[{color:accent,points:microphoneTrace}],true);
      if(mode==='instrument' && !preview)drawReference();
    }
    tick(performance.now());
  } catch(error) {
    stream?.getTracks().forEach(t=>t.stop());
    if(context && context.state !== 'closed') await context.close();
    if(ticket===monitorTicket){stopMonitor();status.textContent=error.name==='NotAllowedError'?'Allow microphone access in the site settings.':error.message;}
  }
}
$('monitor').onclick = () => monitor || micPending ? stopMonitor() : startMonitor();
$('noise-cut').onclick = () => {
  if (!monitor || monitor.until) return;
  if(monitor.floor){monitor.floor=null;$('noise-state').textContent='';$('noise-cut').textContent='Filter noise';return;}
  monitor.floor=frequencies.map(()=>0);monitor.samples=0;monitor.until=performance.now()+1600;
  $('noise-state').textContent='Measuring noise floor · keep quiet';
};
window.addEventListener('pagehide',stopMonitor);


function updateButtons() {
  const controls = [
    ['measure', 'sweep', sweepLabel()],
    ['compare', 'track', 'Start analysis'],
    ['instrument-play', 'instrument', 'Play']
  ];
  for (const [id, tab, label] of controls) {
    const measuring = active && mode === tab;
    $(id).disabled = Boolean(active && !measuring) || (id === 'compare' && !$('track').files.length);
    if (id !== 'instrument-play' || !preview) $(id).textContent = measuring ? 'Stop recording' : label;
  }
  $('sweep-signal').disabled = Boolean(active || sweepPlayback);
  $('track').disabled = Boolean(active);
  $('offset').disabled = Boolean(active) || !$('track').files.length || Number($('offset').max) <= 0;

  document.querySelectorAll('[data-tab]').forEach(tab=>tab.disabled=Boolean(active));
  for (const option of picker.children) option.disabled = Boolean(active);
}

// Seek over RIFF chunks using their headers; the PCM payload stays on disk until capture.
const wavInfo = new WeakMap();
async function readWavInfo(file) {
  if (!/\.wav$/i.test(file.name)) return null;
  const id = bytes => String.fromCharCode(...bytes);
  const head=new Uint8Array(await file.slice(0,12).arrayBuffer());
  if(id(head.slice(0,4))!=='RIFF'||id(head.slice(8,12))!=='WAVE')return null;
  let format;
  for(let pos=12, chunks=0;pos+8<=file.size && chunks++<256;){
    const bytes=new Uint8Array(await file.slice(pos,pos+8).arrayBuffer());
    const size=new DataView(bytes.buffer).getUint32(4,true), key=id(bytes.slice(0,4));
    pos+=8;
    if(size>file.size-pos)return null;
    if(key==='fmt ' && size>=16 && size<=128){
      format=new Uint8Array(await file.slice(pos,pos+size).arrayBuffer());
    } else if(key==='data' && format){
      const v=new DataView(format.buffer), codec=v.getUint16(0,true), rate=v.getUint32(4,true), block=v.getUint16(12,true);
      if(![1,3,65534].includes(codec)||!rate||!block)return null;
      return {format,rate,block,pos,size,duration:Math.floor(size/block)/rate};
    }
    pos+=size+(size%2);
  }
  return null;
}
async function decodeExcerpt(context,file,offset){
  const info=wavInfo.get(file) || await readWavInfo(file);
  if(!info)return {buffer:await context.decodeAudioData(await file.arrayBuffer()),offset};
  const {format,rate,block,pos,size}=info;
  const start=Math.min(size,Math.floor(offset*rate)*block);
  const length=Math.min(size-start,rate*12*block);
  if(length<rate*block)throw Error('Choose a start time with at least one second remaining.');
  const header=new ArrayBuffer(28+format.length),v=new DataView(header),bytes=new Uint8Array(header);
  const tag=(i,text)=>bytes.set([...text].map(c=>c.charCodeAt(0)),i);
  tag(0,'RIFF');v.setUint32(4,header.byteLength+length-8,true);tag(8,'WAVE');tag(12,'fmt ');
  v.setUint32(16,format.length,true);bytes.set(format,20);tag(20+format.length,'data');v.setUint32(24+format.length,length,true);
  return {buffer:await context.decodeAudioData(await new Blob([header,file.slice(pos+start,pos+start+length)]).arrayBuffer()),offset:0};
}
async function capture(file, offset, signal, instrument, filters = [], existingStream = null, stimulus = 'sweep') {
  if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
    throw new Error('Open the analyzer over HTTPS or localhost in a browser with microphone access.');
  }
  const comparing = Boolean(file || instrument);
  const context = new AudioContext({ latencyHint: 'interactive' });
  let stream, input, worklet, source, stopVisual;
  try {
    await context.resume();
    signal.throwIfAborted();
    if (mode !== 'auto') (mode === 'sweep' ? $('measure') : status).textContent = 'Waiting for microphone access…';
    stream = existingStream || await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 }
    });
    signal.throwIfAborted();
    const settings = stream.getAudioTracks()[0].getSettings();
    if ([settings.echoCancellation, settings.noiseSuppression, settings.autoGainControl].includes(true)) {
      throw new Error('Microphone processing is still enabled. Try another browser or microphone.');
    }
    const processingVerified = [settings.echoCancellation, settings.noiseSuppression, settings.autoGainControl]
      .every(setting => setting === false);
    const rate = context.sampleRate;
    if (rate < 32000 || (settings.sampleRate && settings.sampleRate < 32000)) {
      throw new Error('The microphone sample rate is too low. Check whether Bluetooth switched to headset mode.');
    }
    const marker = sweep(rate, .14, 650, 3900, .19);
    const testSignal = comparing ? null : stimulus === 'pink' ? pinkNoise(rate) : sweep(rate, 4, 20, Math.min(20000, rate * .47), .22);
    let originals = [testSignal];
    if (filters.some(b => b.gain)) {
      const offline = new OfflineAudioContext(1, testSignal.length, rate);
      const src = offline.createBufferSource();
      src.buffer = offline.createBuffer(1, testSignal.length, rate);
      src.buffer.copyToChannel(testSignal,0);
      let tail = src;
      for (const band of filters.filter(b => b.gain && b.hz < rate / 2)) {
        const filter = offline.createBiquadFilter();
        filter.type = 'peaking';
        filter.frequency.value = band.hz;
        filter.Q.value = band.q;
        filter.gain.value = band.gain;
        tail.connect(filter);
        tail = filter;
      }
      tail.connect(offline.destination);
      src.start();
      const corrected = (await offline.startRendering()).getChannelData(0);
      const peak = corrected.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0);
      if (peak > .98) {
        const trim = .98 / peak;
        for (let i = 0; i < corrected.length; i++) corrected[i] *= trim;
      }
      originals = [corrected];
      signal.throwIfAborted();
    }
    if (comparing) {
      status.textContent = instrument ? 'Preparing reference…' : 'Opening track…';
      const excerpt = instrument ? {buffer: referenceBuffer(context, instrument),offset:0} : await decodeExcerpt(context,file,offset);
      const decoded=excerpt.buffer;
      const start = Math.round(excerpt.offset * rate);
      const end = Math.min(decoded.length, start + 12 * rate);
      if (end - start < rate) throw new Error('Choose a start time with at least one second of audio remaining.');
      originals = Array.from({ length: Math.min(2, decoded.numberOfChannels) }, (_, i) => {
        const samples = decoded.getChannelData(i).slice(start, end);
        const fade = Math.round(rate * .025);
        for (let j = 0; j < fade; j++) {
          samples[j] *= j / fade;
          samples[samples.length - 1 - j] *= j / fade;
        }
        return samples;
      });
    }
    const markerAt = Math.round(rate * filterEnd);
    const contentAt = markerAt + Math.round(rate * .5);
    const contentLength = originals[0].length;
    const playback = context.createBuffer(originals.length, contentAt + contentLength + Math.round(rate * 1.55), rate);
    originals.forEach((samples, i) => {
      playback.getChannelData(i).set(marker, markerAt);
      playback.getChannelData(i).set(samples, contentAt);
    });
    await loadCaptureProcessor(context);
    signal.throwIfAborted();
    input = context.createMediaStreamSource(stream);
    worklet = new AudioWorkletNode(context, 'capture-pcm');
    const muted = context.createGain();
    muted.gain.value = 0;
    input.connect(worklet).connect(muted).connect(context.destination);
    source = context.createBufferSource();
    source.buffer = playback;
    const output = context.createGain();
    output.gain.value = comparing ? .4 : 1;
    source.connect(output).connect(context.destination);
    const micSpectrum = makeAnalyser(context, input, 1, true);
    const sourceSpectrum = makeAnalyser(context, output, originals.length);
    const recorded = new Float32Array(playback.length + rate);
    let cursor = 0, previewMarker = -1;
    const earliest = Math.round(rate * (filterEnd - .18));
    const quiet = recorded.subarray(Math.round(rate * (noiseStart + .07)), Math.round(rate * noiseEnd));
    const previewTrack = () => {
      if (previewMarker < 0) previewMarker = findMarker(recorded.subarray(0, cursor), marker, rate, earliest);
      if (previewMarker < 0) return null;
      const start = previewMarker + contentAt - markerAt;
      const length = Math.min(contentLength, cursor - start);
      if (length < rate * .6) return null;
      try {
        return trackResponse(originals.map(samples => samples.subarray(0, length)),
          recorded.subarray(start, start + length), quiet, rate, instrument?.range);
      } catch {
        return null;
      }
    };
    const begins = context.currentTime + .07;
    stopVisual = showCapture({
      context, begins, micSpectrum, sourceSpectrum, file: comparing, instrument,
      contentStart: contentAt / rate, duration: contentLength / rate, previewTrack
    });
    await new Promise((resolve, reject) => {
      const cancel = () => finish(signal.reason);
      const timer = setTimeout(() => finish(new Error('Recording was interrupted. Keep this tab open and try again.')), (playback.duration + 4) * 1000);
      function finish(error) {
        clearTimeout(timer);
        signal.removeEventListener('abort', cancel);
        if (error) reject(error);
        else resolve();
      }
      signal.addEventListener('abort', cancel, { once: true });
      worklet.port.onmessage = ({ data: message }) => {
        const samples = message.samples.subarray(0, recorded.length - cursor);
        recorded.set(samples, cursor);
        cursor += samples.length;
        if (message.done) finish();
      };
      source.onended = () => worklet.port.postMessage('flush');
      source.start(begins);
    });
    const markerIndex = findMarker(recorded.subarray(0, cursor), marker, rate, earliest);
    if (markerIndex < 0) throw new Error('Sync signal not detected. Check that the head unit plays the test signal during recording.');
    const start = markerIndex + contentAt - markerAt;
    const end = start + contentLength + (comparing || stimulus === 'pink' ? 0 : Math.round(rate * .23));
    if (end > cursor) throw new Error('Recording ended before the test signal. Run the measurement again.');
    const sample = recorded.subarray(start, end);
    let clipped = 0;
    for (const value of sample) if (Math.abs(value) >= .995) clipped++;
    if (clipped > 6) throw new Error('The microphone clipped. Lower the volume and repeat the measurement.');
    const response = comparing ? trackResponse(originals, sample, quiet, rate, instrument?.range)
      : stimulus === 'pink' ? trackResponse([testSignal], sample, quiet, rate)
      : sweepResponse(testSignal, sample, quiet, rate);
    return { response, processingVerified };
  } finally {
    stopVisual?.();
    if (source) { source.onended = null; source.disconnect(); }
    worklet?.port.close();
    input?.disconnect();
    if (!existingStream) stream?.getTracks().forEach(mic => mic.stop());
    await context.close();
  }
}

function draw(canvas, series, spectrum = false, focusRange) {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return;
  const scale = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(width*scale)) canvas.width = Math.round(width*scale);
  if (canvas.height !== Math.round(height*scale)) canvas.height = Math.round(height*scale);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.clearRect(0,0,width,height);
  const left = 38, top = 12, right = width - 14, bottom = height - 30;
  const x = hz => left + Math.log10(hz / 20) / 3 * (right - left);
  const extent = Math.max(12, ...series.flatMap(line => line.points.map(point => Math.abs(point.db ?? 0))));
  const step = spectrum ? 15 : 3 * Math.ceil(extent / 12);
  const max = spectrum ? -15 : step * 4;
  const min = spectrum ? -105 : -max;
  const y = db => top + (max - Math.max(min, Math.min(max, db))) / (max - min) * (bottom - top);
  if (focusRange) {
    ctx.fillStyle = 'rgba(120, 173, 255, .13)';
    ctx.fillRect(x(focusRange[0]), top, x(focusRange[1]) - x(focusRange[0]), bottom - top);
  }
  ctx.lineWidth = 1;
  ctx.font = '11px monospace';
  ctx.fillStyle = '#aec2bf';
  ctx.textBaseline = 'middle';
  for (let db = min; db <= max; db += step) {
    ctx.strokeStyle = db === 0 ? '#718382' : '#303b49';
    ctx.beginPath(); ctx.moveTo(left, y(db)); ctx.lineTo(right, y(db)); ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillText(String(db), left - 5, y(db));
  }
  for (const hz of [20, 100, 1000, 10000, 20000]) {
    ctx.strokeStyle = '#303b49';
    ctx.beginPath(); ctx.moveTo(x(hz), top); ctx.lineTo(x(hz), bottom); ctx.stroke();
    ctx.textAlign = hz === 20000 ? 'right' : 'center';
    ctx.fillText(hz < 1000 ? String(hz) : `${hz / 1000}k`, x(hz), bottom + 13);
  }
  for (const line of series) {
    if (spectrum) {
      const fill = ctx.createLinearGradient(0, top, 0, bottom);
      fill.addColorStop(0, line.color);
      fill.addColorStop(1, 'transparent');
      ctx.save();
      ctx.globalAlpha = .38;
      ctx.fillStyle = fill;
      let lastX = null, inSegment = false;
      for (const point of line.points) {
        if (point.db === null) {
          if (lastX !== null) { ctx.lineTo(lastX, bottom); ctx.fill(); }
          lastX = null; inSegment = false;
          continue;
        }
        lastX = x(point.hz);
        if (!Number.isFinite(lastX)) continue;
        if (!inSegment) { ctx.beginPath(); ctx.moveTo(lastX,bottom); }
        ctx.lineTo(lastX,y(point.db));
        inSegment = true;
      }
      if (lastX !== null) { ctx.lineTo(lastX,bottom); ctx.fill(); }
      ctx.restore();
    }
    ctx.strokeStyle = line.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    let connected = false;
    for (const point of line.points) {
      if (point.db === null) { connected = false; continue; }
      if (connected) ctx.lineTo(x(point.hz), y(point.db));
      else ctx.moveTo(x(point.hz), y(point.db));
      connected = true;
    }
    ctx.stroke();
  }
}

function updateMeter(db, hz) {
  const level = Number.isFinite(db) ? Math.round(db) : null;
  $('mic-meter').value = level ?? -90;
  const value = level === null ? '—' : level + ' dBFS';
  if ($('mic-level').value !== value) $('mic-level').value = value;
  const frequency = hz ? Math.round(hz) + (document.documentElement.lang === 'ru' ? ' Гц' : ' Hz') : '—';
  const output = $('mic-frequency');
  if (output.value !== frequency) {
    const appearing = output.value === '—' && hz;
    output.value = frequency;
    if (appearing && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      output.animate([{opacity:.12},{opacity:1}],{duration:240,easing:'ease-out'});
    }
  }
}

function makeAnalyser(context, input, channels = 1, meterInput = false) {
  const splitter = context.createChannelSplitter(channels);
  input.connect(splitter);
  const analysers = Array.from({ length: channels }, (_, channel) => {
    const analyser = context.createAnalyser();
    analyser.fftSize = 8192;
    analyser.smoothingTimeConstant = 0;
    splitter.connect(analyser, channel);
    return analyser;
  });
  const frame = new Float32Array(analysers[0].frequencyBinCount);
  const waveform = meterInput ? new Float32Array(analysers[0].fftSize) : null;
  const power = new Float64Array(frame.length);
  return () => {
    power.fill(0);
    for (const analyser of analysers) {
      analyser.getFloatFrequencyData(frame);
      for (let i = 0; i < frame.length; i++) power[i] += 10 ** (frame[i] / 10) / channels;
    }
    if (waveform) {
      analysers[0].getFloatTimeDomainData(waveform);
      let energy = 0;
      for (const sample of waveform) energy += sample * sample;
      const db = 10 * Math.log10(energy / waveform.length);
      const binHz = context.sampleRate / waveform.length;
      let peak = Math.ceil(20 / binHz);
      for (let i = peak + 1; i < frame.length && i * binHz <= 20000; i++) {
        if (frame[i] > frame[peak]) peak = i;
      }
      updateMeter(db, db > -80 && frame[peak] > -85 ? peak * binHz : null);
    }
    return bands(power, context.sampleRate);
  };
}

function showCapture({ context, begins, micSpectrum, sourceSpectrum, file, instrument, contentStart, duration, previewTrack }) {
  const progress = $('live-progress');
  const noise = frequencies.map(()=>0);
  let samples=0, frame, last=-1, lastPreview=0;
  function update() {
    frame=requestAnimationFrame(update);
    const elapsed=context.currentTime-begins;
    if(elapsed-last<.085)return;
    last=elapsed;
    const raw=micSpectrum(), source=referencePoints(sourceSpectrum());
    if(elapsed>=noiseStart && elapsed<noiseEnd){
      samples++;
      raw.forEach((v,i)=>{noise[i]+=((v||0)-noise[i])/samples;});
    }
    if (mode === 'auto') {
      const clean = samples && elapsed >= noiseEnd
        ? raw.map((value,i) => subtractNoise(value,noise[i],10))
        : frequencies.map(() => null);
      microphoneTrace = referencePoints(clean);
    } else {
      microphoneTrace=referencePoints(elapsed<filterEnd ? raw : raw.map((v,i)=>v===null?null:Math.max(0,v-noise[i])));
    }
    const lines=[{color:referenceColor,points:source},{color:accent,points:microphoneTrace}];
    if (mode === 'auto') draw($('auto-spectrum'),lines,true);
    else if (!instrument) {
      if (elapsed >= contentStart && elapsed <= contentStart + duration) {
        comparisonFrames[mode] = {source,mic:microphoneTrace};
      }
      draw($('comparison-chart'),lines,true);
    }
    draw($('live-chart'),lines,true);
    if(instrument)drawReference(source);
    progress.value=Math.min(1,Math.max(0,elapsed/(contentStart+duration)));
    $('live-phase').textContent=elapsed<noiseEnd?'Measuring noise floor':elapsed<contentStart?'Synchronizing':elapsed<=contentStart+duration?'Recording · microphone and reference':'Finishing measurement';
    if (mode === 'sweep') $('measure').textContent = elapsed < noiseEnd ? 'Measuring noise floor' : elapsed < contentStart ? 'Synchronizing' : 'Stop recording · ' + Math.round(progress.value * 100) + '%';
    if(file && elapsed-contentStart>=.8 && elapsed-lastPreview>1.05){
      lastPreview=elapsed;
      const estimate=previewTrack();
      if(estimate){preliminaryResponse=estimate;renderEQ();}
    }
  }
  frame=requestAnimationFrame(update);
  return ()=>{
    cancelAnimationFrame(frame);microphoneTrace=null;preliminaryResponse=null;
    $('live-phase').textContent='Input spectrum · dBFS';progress.value=0;
    if(instrument)drawReference();
    renderEQ();
  };
}

const signed = db => `${db > 0 ? '+' : ''}${db} dB`;

const curveCache = new Map();
let displayedCurveKey;
function curveKey() {
  if (mode === 'sweep' && $('sweep-signal').value === 'pink') return 'spectrum.curve.v1.sweep.pink';
  return 'spectrum.curve.v1.' + (mode === 'instrument' ? mode + '.' + instruments[selectedInstrument].name : mode);
}
function savedCurve(key) {
  if (!curveCache.has(key)) {
    let saved = null;
    try {
      const data = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(data?.response) && data.response.length === frequencies.length &&
          data.response.every((p,i) => p?.hz === frequencies[i] && (p.db === null || Number.isFinite(p.db))) &&
          Array.isArray(data.centers) && data.centers.length && data.centers.length <= 32 &&
          data.centers.every(h => Number.isInteger(h) && h >= 20 && h <= 20000)) saved = data;
    } catch {}
    curveCache.set(key,saved);
  }
  return curveCache.get(key);
}
function measuredCurve() {
  return preliminaryResponse || (mode === 'sweep' ? sweepAverages.get($('sweep-signal').value)?.response : mode === 'track' ? track?.response : instrumentResponse);
}
function renderEQ() {
  $('result').hidden = $('eq-settings').hidden = mode === 'analyzer' || mode === 'auto';
  if (mode === 'auto') { drawComparison(); drawAuto(); return; }
  $('comparison').hidden = mode !== 'sweep' && mode !== 'track';
  if (mode === 'analyzer') return;
  drawComparison();
  const count = sweepAverages.get($('sweep-signal').value)?.count || 0;
  $('sweep-average').hidden = mode !== 'sweep';
  $('sweep-count').textContent = count;
  $('clear-average').disabled = !count || Boolean(active);
  const key = curveKey();
  const saved = savedCurve(key);
  if (displayedCurveKey !== key && saved) $('bands').value = saved.centers.join(', ');
  displayedCurveKey = key;
  const measured = measuredCurve();
  const response = saved?.response || measured;
  $('delete-curve').disabled = !saved;
  $('baseline').hidden = false;
  $('eq-settings').classList.toggle('saved-eq', Boolean(saved));
  $('result').classList.toggle('saved-eq', Boolean(saved));
  const raw = $('bands').value.trim();
  const centers = [...new Set(raw.split(/[\s,;]+/).map(Number))].sort((a,b)=>a-b);
  const valid = raw && centers.length <= 32 && centers.every(h=>Number.isInteger(h)&&h>=20&&h<=20000);
  $('baseline').disabled = !valid || !(measured || saved);
  const gains = valid ? eqSettings(measured || [], centers) : [];
  const savedGains = saved && valid ? eqSettings(saved.response, centers) : [];
  $('gains').replaceChildren(...gains.map(({hz,gain},i)=>{
    const li=document.createElement('li'), value=document.createElement('strong');
    li.textContent=hz+' Hz';value.textContent=gain===null?(measured?'No data':'—'):signed(gain);
    value.className=gain<0?'cut':gain>0?'boost':'neutral';li.append(value);
    const previous = document.createElement('small');
    previous.className = 'saved-band';
    if (saved) {
      previous.textContent = savedGains[i].gain === null ? 'No data' : signed(savedGains[i].gain);
      previous.title = 'Saved correction';
    }
    li.append(previous);
    return li;
  }));
  $('eq-note').textContent=valid ? (response?'Adjustments rounded to 1 dB.':'Run a measurement to calculate adjustments.') : 'Enter up to 32 whole-number frequencies from 20 to 20,000 Hz.';
  $('legend').textContent=mode.toUpperCase()+' · '+(response?'Recommended gain (dB)':'Awaiting measurement');
  const series=[];
  if (saved && measured && measured !== saved.response && valid) {
    series.push({color:accent,points:gains.map(v=>({hz:v.hz,db:v.gain}))});
  }
  if(response) series.push({color:saved ? savedColor : accent,points:(saved ? savedGains : gains).map(v=>({hz:v.hz,db:v.gain}))});
  draw($('chart'),series);
  $('quality').textContent = saved ? 'Orange: saved curve and frequencies' : '';

}
function renderCharts(){renderEQ();}
function renderMeasure(){renderEQ();}
for(const tab of document.querySelectorAll('[data-tab]')) tab.onclick=()=>{
  if(active)return;
  if (tab.dataset.tab !== mode) stopContinuousNoise();stopSweepPlayback();stopPreview();mode=tab.dataset.tab;micUI();
  document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b===tab)));
  document.querySelectorAll('[data-mode]').forEach(p=>p.hidden=p.dataset.mode!==mode);
  if(mode==='instrument'){if(referenceTrace)drawReference();else refreshReference();}
  renderEQ();
};
async function run(file, instrument = null) {
  if (active) { active.abort(); return; }
  const existingStream = mode === 'sweep' ? monitor?.stream : null;
  const resumeMonitor = Boolean(monitor && !existingStream);
  if (!existingStream) stopMonitor();
  stopPreview();
  const offset = instrument ? 0 : $('offset').valueAsNumber;
  if (file && (!Number.isFinite(offset) || offset < 0)) {
    status.textContent = 'Enter a valid start time in seconds.';
    return;
  }
  active = new AbortController();
  micUI();
  updateButtons();
  if (mode === 'sweep') { status.textContent = ''; $('measure').textContent = 'Preparing capture…'; }
  else status.textContent = 'Preparing capture…';
  try {
    const result = await capture(file, offset, active.signal, instrument, [], existingStream, mode === 'sweep' ? $('sweep-signal').value : 'sweep');
    if (instrument) {
      instrumentResponse = result.response;

      renderEQ();
    } else if (file) {
      track = result;

      const valid = result.response.filter(p => p.db !== null);
      const high = valid.reduce((a, b) => a.db > b.db ? a : b);
      const low = valid.reduce((a, b) => a.db < b.db ? a : b);
      $('track-summary').textContent = `Peak: ${Math.round(high.hz)} Hz · ${signed(Math.round(high.db))}. Dip: ${Math.round(low.hz)} Hz · ${signed(Math.round(low.db))}.`
        + ' Gaps indicate insufficient signal.'
        + (result.processingVerified ? '' : ' The browser could not verify that all microphone processing was disabled.');
      renderCharts();
    } else {
      accumulateSweep($('sweep-signal').value, result.response);
      renderMeasure();
    }
    lastMeasurementMode = mode;
    status.textContent = '';
    renderEQ();
  } catch (error) {
    status.textContent = active.signal.aborted ? 'Recording stopped.'
      : error.name === 'NotAllowedError' ? 'Allow microphone access in the site settings.'
      : error.name === 'EncodingError' ? 'This audio file could not be decoded. Try MP3 or WAV.'
      : error.message;
  } finally {
    active = null;
    micUI();
    draw($('live-chart'), [], true);
    if(resumeMonitor && !analyzer.hidden) startMonitor();
    updateButtons();
    renderEQ();
  }
}

// Keep the unfiltered sweep as the reference on every pass, including EQ verification.
let autoPasses = [];
const autoColors = ['#a6acff','#78adff','#8cd7ac'];
function drawAuto() {
  draw($('auto-chart'),autoPasses.map((pass,i)=>({color:autoColors[i],points:pass.response})));
}
function nextFilters(response, bands) {
  return eqSettings(response,bands.map(b=>b.hz)).map(({gain},i)=>({
    ...bands[i], gain:Math.max(-12,Math.min(12,bands[i].gain+(gain || 0)))
  }));
}
function summarizeAuto() {
  const common = frequencies.map((_,i)=>i).filter(i=>autoPasses.every(p=>Number.isFinite(p.response[i].db)));
  if (common.length < 5) throw Error('Too few comparable frequencies.');
  const scores = autoPasses.map(p=>Math.sqrt(common.reduce((sum,i)=>sum+p.response[i].db**2,0)/common.length));
  const best = scores.indexOf(Math.min(...scores));
  $('auto-scores').replaceChildren(...scores.map((score,i)=>{
    const row=document.createElement('li');
    row.style.color=autoColors[i];
    row.textContent='RMS · '+score.toFixed(2)+' dB'+(i?' · Δ '+(score-scores[0]).toFixed(2)+' dB':'');
    return row;
  }));
  $('auto-best').textContent='Best pass'+' · '+(best+1);
  $('auto-bands').replaceChildren(...autoPasses[best].filters.map(({hz,gain})=>{
    const li=document.createElement('li'),value=document.createElement('strong');
    li.append(hz+' Hz',value);value.textContent=signed(gain);
    value.className=gain<0?'cut':gain>0?'boost':'neutral';return li;
  }));
  drawAuto();
  return {best,score:scores[best]};
}
$('auto-run').onclick=async()=>{
  if(active){active.abort();return;}
  const centers=[...new Set($('bands').value.trim().split(/[\s,;]+/).map(Number))].sort((a,b)=>a-b);
  const phase=$('auto-phase');
  if(!centers.length || centers.length>32 || !centers.every(h=>Number.isInteger(h)&&h>=20&&h<=20000)){
    phase.textContent='Enter up to 32 whole-number frequencies from 20 to 20,000 Hz.';return;
  }
  let filters=centers.map((hz,i)=>{
    const ratio=centers.length===1?2:Math.sqrt((centers[i+1]||hz*hz/centers[i-1])/(centers[i-1]||hz*hz/centers[i+1]));
    return {hz,gain:0,q:Math.min(12,Math.max(.5,Math.sqrt(ratio)/(ratio-1)))};
  });
  const resume=Boolean(monitor);
  stopMonitor();stopPreview();
  active=new AbortController();micUI();updateButtons();
  const stimulus = $('auto-signal').value;
  $('auto-signal').disabled = true;
  autoPasses=[];drawAuto();
  for(const id of ['auto-best','auto-bands','auto-scores','status']) $(id).replaceChildren();
  $('auto-run').textContent='Stop recording';
  try {
    for(let pass=0;pass<3;pass++){
      phase.textContent=[stimulus === 'pink' ? 'Measuring with pink noise' : 'Checking microphone · baseline sweep','Verifying correction','Verifying refined correction'][pass];
      const {response}=await capture(null,0,active.signal,null,filters,null,stimulus);
      active.signal.throwIfAborted();
      autoPasses.push({response,filters});
      const {best}=summarizeAuto();
      const candidate=nextFilters(autoPasses[best].response,autoPasses[best].filters);
      if(pass>=1 && (autoPasses.some(p=>p.filters.every((b,i)=>b.gain===candidate[i].gain))))break;
      filters=candidate;
    }
    phase.textContent='Calibration complete';
  } catch(error){
    phase.textContent=active.signal.aborted?'Recording stopped.':error.name==='NotAllowedError'?'Allow microphone access in the site settings.':error.message;
  } finally {
    $('auto-signal').disabled=false;active=null;micUI();updateButtons();$('auto-run').textContent='Start calibration';
    if(resume && !analyzer.hidden)startMonitor();
  }
};
function stopSweepPlayback(){
  if(!sweepPlayback)return;
  const {context,source,frame}=sweepPlayback;
  sweepPlayback=null;
  $('sweep-signal').disabled=false;
  source.onended=null;
  cancelAnimationFrame(frame);
  source.stop();
  context.close();
  $('measure').textContent=sweepLabel();
  drawComparison();
}
window.addEventListener('pagehide',stopSweepPlayback);
$('sweep-signal').onchange = () => {
  delete comparisonFrames.sweep;
  micUI();
  renderEQ();
};
$('clear-average').onclick = () => {
  if (active) return;
  sweepAverages.delete($('sweep-signal').value);
  renderEQ();
};
$('measure').onclick = async () => {
  if(sweepPlayback)return stopSweepPlayback();
  if(active || monitor)return run(null);
  try {
    const context=new AudioContext();
    const source=context.createBufferSource();
    const session={context,source,frame:0};
    sweepPlayback=session;
    $('sweep-signal').disabled=true;
    const rate=context.sampleRate;
    const samples=$('sweep-signal').value === 'pink' ? pinkNoise(rate) : sweep(rate,4,20,Math.min(20000,rate*.47),.22);
    source.buffer=context.createBuffer(1,samples.length,rate);
    source.buffer.copyToChannel(samples,0);
    source.connect(context.destination);
    const read=makeAnalyser(context,source);
    source.onended=()=>{if(sweepPlayback===session)stopSweepPlayback();};
    source.start();
    $('measure').textContent=sweepLabel();
    await context.resume();
    let last=-100;
    function tick(now){
      if(sweepPlayback!==session)return;
      if(now-last>=85){
        draw($('comparison-chart'),[{color:referenceColor,points:referencePoints(read())}],true);
        last=now;
      }
      session.frame=requestAnimationFrame(tick);
    }
    tick(performance.now());
  } catch(error){stopSweepPlayback();status.textContent=error.message;}
};
$('delete-curve').onclick = () => {
  const key = curveKey();
  try {
    localStorage.removeItem(key);
    curveCache.delete(key);
    renderEQ();
  } catch { $('quality').textContent = 'Could not delete curve.'; }
};
$('baseline').onclick = () => {
  const key = curveKey();
  const response = measuredCurve() || savedCurve(key)?.response;
  if (!response || $('baseline').disabled) return;
  const centers = [...new Set($('bands').value.trim().split(/[\s,;]+/).map(Number))].sort((a,b)=>a-b);
  const snapshot = {response, centers};
  try {
    localStorage.setItem(key, JSON.stringify(snapshot));
    curveCache.set(key, snapshot);
    renderEQ();
  } catch {
    $('quality').textContent = 'Could not save on this device.';
  }
};
$('track').onchange = () => {
  track = null;
  loadDuration();
  $('track-name').textContent = $('track').files[0]?.name || 'Choose audio file';
  delete comparisonFrames.track;
  $('track-summary').textContent = '';
  renderEQ();
  updateButtons();
};
let duration = 0;
function updateExcerpt() {
  const start = Number($('offset').value);
  const time = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  $('excerpt').textContent = duration ? time(start) + ' – ' + time(Math.min(duration, start + 12)) : 'Choose a track';
}
let releaseMetadata;
async function loadDuration() {
  releaseMetadata?.();
  const file = $('track').files[0];
  duration = 0;
  $('offset').value = $('offset').max = 0;
  updateExcerpt();
  if (!file) return;
  const info = await readWavInfo(file).catch(()=>null);
  if ($('track').files[0] !== file) return;
  if (info) {
    wavInfo.set(file,info);duration=info.duration;
    $('offset').max=Math.max(0,Math.floor((duration-1)*10)/10);
    updateExcerpt();updateButtons();return;
  }
  const audio = new Audio();
  const url = URL.createObjectURL(file);
  audio.preload = 'metadata';
  releaseMetadata = () => {
    audio.onloadedmetadata = audio.onerror = null;
    audio.removeAttribute('src'); audio.load(); URL.revokeObjectURL(url); releaseMetadata = null;
  };
  audio.onloadedmetadata = audio.onerror = () => {
    if ($('track').files[0] === file && Number.isFinite(audio.duration)) {
      duration = audio.duration;
      $('offset').max = Math.max(0, Math.floor((duration - 1) * 10) / 10);
      updateExcerpt();
      updateButtons();
    }
    if (!duration) $('excerpt').textContent='Duration unavailable · starts at 0:00';
    releaseMetadata();
  };
  audio.src = url;
}
$('offset').oninput = updateExcerpt;
$('compare').onclick = () => run($('track').files[0]);
$('bands').oninput = renderEQ;
window.addEventListener('resize', renderCharts);

const instruments = [
  { name: 'Kick · punch', type: 'kick', range: [55, 145], feature: 'Body and punch', pitch: 62, beat: .52, decay: 9 },
  { name: 'Snare drum', type: 'drum', range: [150, 280], feature: 'Drum body', pitch: 195, beat: .55, decay: 12 },
  { name: 'Floor tom', type: 'drum', range: [75, 160], feature: 'Shell resonance', pitch: 105, beat: .65, decay: 6 },
  { name: 'Bass guitar', type: 'string', range: [45, 155], feature: 'Fundamental notes', pitch: 73.4, beat: .62, decay: 3.8 },
  { name: 'Low voice', type: 'voice', range: [95, 155], feature: 'Fundamental pitch', pitch: 112, beat: .86, decay: 1.2 },
  { name: 'High voice', type: 'voice', range: [210, 330], feature: 'Fundamental pitch', pitch: 247, beat: .86, decay: 1.2 },
  { name: 'Picked guitar', type: 'string', range: [700, 3200], feature: 'Pick and upper harmonics', pitch: 220, beat: .48, decay: 5 },
  { name: 'Sub bass', type: 'sub', range: [28, 65], feature: 'Lowest bass notes', pitch: 32.7, beat: .9, decay: 1.5 },
  { name: 'Claves', type: 'claves', range: [1600, 3600], feature: 'Percussive attack', pitch: 2050, beat: .44, decay: 32 },
  { name: 'Closed hi-hat', type: 'hat', range: [5500, 15000], feature: 'Metallic sizzle', pitch: 6200, beat: .30, decay: 25 }
];
let preview, referenceTrace, instrumentResponse;
const picker = $('instrument');
const calibrationByInstrument = new Map();
let selectedInstrument = 0;
instruments.forEach((item, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = item.name;
  button.setAttribute('aria-pressed', String(i === 0));
  button.onclick = () => {
    if (active) return;
    selectedInstrument = i;
    for (const option of picker.children) option.setAttribute('aria-pressed', String(option === button));
    changeInstrument();
  };
  picker.append(button);
});

function referenceSamples(item, rate) {
  const samples = new Float32Array(Math.round(rate * item.beat * 8));
  const table = new Float32Array(2048);
  // Harmonic weights shape the string body or the two vowel formants.
  for (let h = 1; h <= 36 && h * item.pitch * 1.27 < rate * .46; h++) {
    const hz = h * item.pitch;
    const formant = (center, width) => Math.exp(-.5 * ((hz - center) / width) ** 2);
    const weight = item.type === 'voice'
      ? (.15 + 1.7 * formant(680, 150) + 1.2 * formant(1320, 230) + .55 * formant(2600, 340)) / h
      : Math.sin(h * .37) / h ** 1.3;
    for (let j = 0; j < table.length; j++) table[j] += weight * Math.sin(2 * Math.PI * h * j / table.length);
  }
  let phase = 0, seed = 17, lowNoise = 0, previousNoise = 0, peak = .001;
  const lowpass = 1 - Math.exp(-2 * Math.PI * 2800 / rate);
  const notes = [1, 1.12246, 1, 1.25992];
  for (let i = 0; i < samples.length; i++) {
    const time = i / rate, beat = Math.floor(time / item.beat), t = time - beat * item.beat;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    lowNoise += lowpass * (noise - lowNoise);
    const body = Math.sin(2 * Math.PI * (item.pitch * t + 1.75 * (1 - Math.exp(-36 * t))));
    let value;
    if (item.type === 'sub') value = Math.sin(2*Math.PI*t*item.pitch*notes[beat%4]);
    else if (item.type === 'claves') value = Math.sin(2*Math.PI*t*item.pitch) + .45*Math.sin(2*Math.PI*t*item.pitch*1.47);
    else if (item.type === 'kick') value = body + .22 * lowNoise * Math.exp(-85 * t);
    else if (item.type === 'drum') value = body + (item.pitch > 150 ? 1.4 : .25) * lowNoise + .28 * Math.sin(2 * Math.PI * item.pitch * 1.59 * t);
    else if (item.type === 'hat') value = (noise - previousNoise) * .8 + .15 * Math.sin(2 * Math.PI * item.pitch * t);
    else {
      phase = (phase + item.pitch * notes[beat % 4] * (1 + .006 * Math.sin(33 * t)) / rate) % 1;
      value = table[Math.floor(phase * table.length)] + (item.type === 'string' ? .18 * lowNoise * Math.exp(-40 * t) : 0);
    }
    previousNoise = noise;
    const attack = Math.min(1, t / (item.type === 'voice' ? .075 : .004));
    samples[i] = value * attack * Math.exp(-item.decay * t) * Math.min(1, (item.beat - t) * 50);
    peak = Math.max(peak, Math.abs(samples[i]));
  }
  return samples.map(v => v * .42 / peak);
}

function referenceBuffer(context, item) {
  const samples = referenceSamples(item, context.sampleRate);
  const buffer = context.createBuffer(1, samples.length, context.sampleRate);
  buffer.copyToChannel(samples, 0);
  return buffer;
}

function referencePoints(power, scale = 1) {
  return frequencies.map((hz, i) => ({ hz, db: power[i] === null ? null : 10 * Math.log10(Math.max(1e-12, power[i] * scale)) }));
}

function drawReference(points = referenceTrace) {
  if (analyzer.hidden || mode !== 'instrument' || !points) return;
  const series=[{points,color:referenceColor}];
  if(microphoneTrace) series.push({points:microphoneTrace,color:accent});
  draw($('instrument-chart'),series,true,instruments[selectedInstrument].range);
}

function refreshReference() {
  const item = instruments[selectedInstrument];
  $('instrument-range').textContent = item.feature + ' · ' + item.range.join('–') + ' Hz';
  $('instrument-caption').textContent = monitor ? 'Reference (violet) · microphone (blue)' : 'Reference';
  const samples = referenceSamples(item, 44100);
  referenceTrace = referencePoints(welch([samples.subarray(0, Math.round(44100 * item.beat * 2))], 44100), 4 / 4096 ** 2);
  drawReference();
}

function stopPreview() {
  if (!preview) return;
  const { context, source, frame } = preview;
  preview = null;
  cancelAnimationFrame(frame);
  source.stop();
  context.close();
  $('instrument-play').textContent = 'Play';
  $('instrument-play').setAttribute('aria-pressed', 'false');
  $('instrument-caption').textContent = monitor ? 'Reference (violet) · microphone (blue)' : 'Reference';
  drawReference();
}

$('instrument-play').onclick = async () => {
  if (active) return active.abort();
  if (preview) return stopPreview();
  return startInstrumentLoop();
};

// Match the envelopes in the selected instrument band on the animation clock.
function instrumentSync(range) {
  const bins = frequencies.map((hz,i) => hz >= range[0] && hz <= range[1] ? i : -1).filter(i => i >= 0);
  const envelope = power => Math.log(Math.max(1e-12,bins.reduce((sum,i) => sum + (power[i] || 0),0)));
  const refs = [], inputs = [];
  let delay = 0, nextFit = 0;
  function nearest(time) {
    let lo = 0, hi = refs.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (refs[mid].time < time) lo = mid + 1;
      else hi = mid;
    }
    if (lo && time - refs[lo-1].time < refs[lo].time - time) lo--;
    return Math.abs(refs[lo].time - time) <= 65 ? refs[lo] : null;
  }
  return (now, power, micTime, mic) => {
    refs.push({time:now, power, level:envelope(power)});
    while (refs[0].time < now - 5000) refs.shift();
    if (inputs.at(-1)?.time !== micTime) inputs.push({time:micTime, level:envelope(mic)});
    while (inputs.length && inputs[0].time < now - 4000) inputs.shift();
    if (inputs.length >= 16 && now >= nextFit) {
      nextFit = now + 500;
      let best = .65;
      for (let lag = 0; lag <= 600; lag += 15) {
        let n=0, x=0, y=0, xx=0, yy=0, xy=0;
        for (const input of inputs) {
          if (input.time < refs[0].time + 600) continue;
          const ref = nearest(input.time-lag);
          if (!ref) continue;
          const a=ref.level, b=input.level;
          n++; x+=a; y+=b; xx+=a*a; yy+=b*b; xy+=a*b;
        }
        if (n < 12 || n*yy-y*y < .04*n*n || n*xx-x*x < .04*n*n) continue;
        const score=(n*xy-x*y)/Math.sqrt((n*xx-x*x)*(n*yy-y*y));
        if (score > best + .015) {best=score; delay=lag;}
      }
    }
    return nearest(micTime-delay)?.power;
  };
}
async function startInstrumentLoop() {
  const context = new AudioContext();
  const source = context.createBufferSource();
  const session = { context, source, frame: 0 };
  source.buffer = referenceBuffer(context, instruments[selectedInstrument]);
  source.loop = true;
  const output = context.createGain();
  output.gain.value = .4;
  source.connect(output).connect(context.destination);
  const read = makeAnalyser(context, output);
  source.start();
  preview = session;
  $('instrument-play').textContent = 'Stop reference';
  $('instrument-play').setAttribute('aria-pressed', 'true');
  try { await context.resume(); } catch (error) {
    if (preview === session) { stopPreview(); status.textContent = error.message; }
    return;
  }
  if (preview !== session) return;
  $('instrument-caption').textContent = monitor ? 'Reference (violet) · microphone (blue)' : 'Reference';
  let calibration = calibrationByInstrument.get(selectedInstrument);
  if (!calibration) {
    calibration = { frames: [], elapsed: 0, response: null };
    calibrationByInstrument.set(selectedInstrument, calibration);
  }
  let previousSample, nextUpdate = 0, sync, syncMonitor;
  let last = -100;
  function frame(now) {
    if (preview !== session) return;
    if (now - last >= 65) {
      let powers = read();
      if (monitor !== syncMonitor) {
        syncMonitor = monitor;
        sync = instrumentSync(instruments[selectedInstrument].range);
        previousSample = undefined;
      }
      if (monitor && microphoneTrace && Number.isFinite(monitor.sampleTime)) {
        powers = sync(now, powers, monitor.sampleTime, microphoneTrace.map(p => 10 ** (p.db / 10) * (p.db !== null)));
      }
      if (powers) drawReference(referencePoints(powers));
      if (powers && monitor && microphoneTrace && monitor.sampleTime !== previousSample) {
        // Count only time with both inputs present; pauses preserve the calibration.
        const duration = previousSample === undefined ? 65 : Math.min(monitor.sampleTime - previousSample, 200);
        previousSample = monitor.sampleTime;
        calibration.elapsed += duration;
        calibration.frames.push({end:calibration.elapsed, duration, reference:powers,
          mic:microphoneTrace.map(point => point.db === null ? 0 : 10 ** (point.db / 10))});
        const cutoff = calibration.elapsed - 12000;
        while (calibration.frames[0].end <= cutoff) calibration.frames.shift();
        if (now >= nextUpdate) {
          nextUpdate = now + 500;
          const reference = frequencies.map(() => 0), mic = frequencies.map(() => 0);
          for (const frame of calibration.frames) {
            const weight = Math.min(frame.duration, frame.end - cutoff);
            for (let i = 0; i < frequencies.length; i++) {
              reference[i] += (frame.reference[i] || 0) * weight;
              mic[i] += frame.mic[i] * weight;
            }
          }
          const floor = Math.max(...reference) * .0001;
          const usable = i => reference[i] > floor && mic[i] > Math.min(calibration.elapsed,12000) * 1e-9;
          const range = instruments[selectedInstrument].range;
          if (frequencies.filter((hz,i)=>hz >= range[0] && hz <= range[1] && usable(i)).length >= 2) {
            calibration.response = relativeResponse(reference, mic, usable, 2, range);
            instrumentResponse = calibration.response;
            renderEQ();
          }
        }
      } else if (!monitor) previousSample = undefined;
      last = now;
    }
    session.frame = requestAnimationFrame(frame);
  }
  frame(performance.now());
}

function changeInstrument() {
  const playing = Boolean(preview);
  stopPreview();
  instrumentResponse = calibrationByInstrument.get(selectedInstrument)?.response || null;
  renderEQ();
  refreshReference();
  if (playing) startInstrumentLoop();
}
window.addEventListener('pagehide', stopPreview);
window.addEventListener('resize', () => { if (!preview) drawReference(); });

const analyzer = $('spectrum');
const erp = $('workspace');
const projectLinks = document.querySelectorAll(".project-links > a");

function selectProject() {
  const audio = !location.hash || location.hash === '#spectrum' || location.hash === '#spectrum-profile';
  const changed = analyzer.dataset.initialized !== 'true' || analyzer.hidden === audio;
  analyzer.dataset.initialized = 'true';
  analyzer.hidden = !audio;
  erp.hidden = audio;
  $('mic-panel').hidden = !audio;
  micUI();
  document.querySelector('.top > a').href = audio ? '#spectrum-profile' : '#profile';
  for (const link of projectLinks) {
    if ((link.hash === '#spectrum') === audio) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (!audio) { stopContinuousNoise();stopSweepPlayback();stopPreview(); stopMonitor(); active?.abort(); }
  if (changed) {
    positionShiftOverview();
    document.title = audio ? "Car audio spectrum analyzer and equalizer calibration" : 'Artem Borisenko — Manufacturing ERP';
    if (audio) { renderEQ(); draw($('live-chart'),[],true); if(mode==='instrument') refreshReference(); }
    window.scrollTo(0, 0);
  }
  if (location.hash === '#spectrum-profile') $('profile').scrollIntoView();
}
window.addEventListener('hashchange', selectProject);
selectProject();
})();
