import { targetFor, dragTarget } from './aim.js'
import { modeArt, wordmark } from './menu-art.js'
import { equipment, uniform, rackets, colorSlots } from './equipment.js'
import {
  defaultNetColor,
  netColor,
  periods,
  validPeriod,
  defaultPeriod,
  cameraZoom,
  zoomMin,
  zoomMax,
} from './environment.js'
import { loadRigs } from './model.js'
import { Online } from './online.js'
import { Rally, athletes } from './sport.js'
import recording from './audio/badminton.mp3'
import { Sound } from './sound.js'
import { icon, shots, artButton } from './icons.js'
import { View } from './view.js'

const $ = (s) => document.querySelector(s),
  ui = $('#ui')
const opt = {
  bn: true,
  mode: 0,
  level: 1,
  player: 0,
  arena: 3,
  assist: true,
  zoom: 100,
  period: null,
  quality: 2,
  music: 24,
  effects: 80,
  crowd: 37,
  voice: 75,
  deviceVoice: false,
  mute: false,
  wins: 0,
  losses: 0,
  titles: 0,
}
try {
  Object.assign(opt, JSON.parse(localStorage.getItem('badminton1') || '{}'))
} catch {}
opt.zoom = cameraZoom(opt.zoom)
opt.netColor = netColor(opt.netColor)
opt.kit = equipment(opt.kit)
const period = (value = opt.period) => (validPeriod(value) ? value : defaultPeriod())
const persist = () => {
  try {
    localStorage.setItem('badminton1', JSON.stringify(opt))
  } catch {}
}
const audio = new Sound(opt, recording)
const tr = (en, bn) => (opt.bn ? bn : en)
const num = (n) => (opt.bn ? String(n).replace(/\d/g, (x) => '০১২৩৪৫৬৭৮৯'[x]) : String(n))
const name = (i, kit = opt.kit) => kit?.nickname || athletes[i].name[+opt.bn]
const moves = () => tr(['Clear', 'Drop', 'Smash', 'Dive'], ['ক্লিয়ার', 'ড্রপ', 'স্ম্যাশ', 'ডাইভ'])
const modes = () =>
  tr(
    ['Street Tournament', 'Quick Match', 'Classic Singles'],
    ['গলির টুর্নামেন্ট', 'দ্রুত ম্যাচ', 'ক্লাসিক সিঙ্গেলস'],
  )
const subtitles = () =>
  tr(
    ['Three rounds • Best of three', 'First to 7 points', 'Best of three • 21 points'],
    ['তিন রাউন্ড • পাড়ার সেরা হও', 'আগে ৭ পয়েন্ট পেলেই জয়', 'তিন গেমের সেরা • ২১ পয়েন্ট'],
  )
const btn = (act, desc, cls = '', inner = '') =>
  `<button type="button" data-do="${act}" aria-label="${desc}" class="${cls}">${inner || desc}</button>`
const circle = (id, img, title, cls = '') => btn(id, title, 'round ' + cls, icon(img))
const nav = (what, i, n) =>
  `<div class="carousel">${circle(what + '-prev', 'left', tr('Previous', 'পিছনে'))}<span class="dots">${Array.from({ length: n }, (_, j) => '<i class="' + (i === j ? 'on' : '') + '"></i>').join('')}</span>${circle(what + '-next', 'right', tr('Next', 'পরবর্তী'))}</div>`
const saveButton = () => btn('done', tr('Done', 'ঠিক আছে'), 'primary')
const title = (title, content) =>
  `<section class="sheet"><h2>${title}</h2>${circle('close', 'close', tr('Close', 'বন্ধ'))}${content}</section>`
let view,
  game,
  screen = 'home',
  round = 0,
  from = 'home',
  initialTime = 0,
  previousCount = 0,
  tutorial = false
function card(select = false) {
  const a = athletes[opt.player],
    rating = Math.max(0, 1000 + opt.wins * 25 - opt.losses * 10)
  let inner = `<div class="photo"><canvas id="portrait" width="300" height="450"></canvas></div>
  <div class="bio"><header><span>${name(opt.player)}</span> ${icon(select ? 'right' : 'edit')}</header>
  <small>${tr(['Power hitter', 'Speedster', 'Tactician', 'All-rounder'], ['জোরে মারে', 'দ্রুত পায়ে', 'কৌশলী', 'অলরাউন্ডার'])[opt.player]}</small>
  ${['power', 'speed', 'control'].map((key, i) => `<div class="stat">${tr(['Power', 'Speed', 'Technique'], ['পাওয়ার', 'স্পিড', 'টেকনিক'])[i]}<i><b style="width:${a[key]}%"></b></i></div>`).join('')}
  <div class="rank"><em>${rating >= 1250 ? 'Pro' : rating >= 1100 ? 'Ace' : 'Rookie'}</em>${num(rating)}</div></div>`
  return btn(select ? 'player-next' : 'profile', tr('Choose player', 'খেলোয়াড় বাছাই'), 'profile', inner)
}
let net = null,
  onlineError = '',
  serverURL = ''
const onlineName = () => tr('Online Multiplayer', 'অনলাইন মাল্টিপ্লেয়ার')
let useServer = false
const direct =
  location.hostname === 'appassets.androidplatform.net' || location.hostname.endsWith('.github.io')
function lobby() {
  const r = net?.room
  const leave = btn('leave', tr('Back to menu', 'মেনুতে ফিরো'), 'secondary')
  const headline = '<section class="dialog online"><h2>' + onlineName() + '</h2>'
  if (!net) {
    const errors = {
      peer: tr(
        'Could not connect. Check the code, keep both screens open or try another network.',
        'সংযোগ হয়নি। কোড দেখো, দুজনেই পেজ খোলা রাখো বা অন্য নেটওয়ার্ক চেষ্টা করো।',
      ),
      full: tr('This room is full.', 'রুম পূর্ণ।'),
      missing: tr('Room not found. Check the code.', 'রুম পাওয়া যায়নি। কোড দেখো।'),
      expired: tr('The room expired. Create another one.', 'রুমের সময় শেষ।'),
      left: tr('Your opponent left the room.', 'প্রতিপক্ষ রুম ছেড়েছে।'),
      hosting: tr(
        'Open the Node.js game site or enter its HTTPS address below.',
        'Node.js গেম সাইট খোলো অথবা নিচে সার্ভারের ঠিকানা দাও।',
      ),
      invalid: tr('Enter a six-digit room code.', 'ছয় অঙ্কের রুম কোড দাও।'),
    }
    const external =
      location.protocol === 'file:' ||
      (direct && useServer) ||
      location.hostname.endsWith('githack.com') ||
      onlineError === 'hosting' ||
      serverURL
    return (
      headline +
      (onlineError ? '<p role="alert">' + (errors[onlineError] || errors.invalid) + '</p>' : '') +
      (external
        ? '<input id="endpoint" aria-label="Server URL" type="url" placeholder="https://…onrender.com">'
        : '') +
      btn('create', tr('Create room', 'রুম তৈরি করো'), 'primary') +
      '<div class="join"><input id="roomCode" inputmode="numeric" aria-label="Room code" autocomplete="off" maxlength="16" placeholder="' +
      tr('6-digit code', '৬ সংখ্যার কোড') +
      '">' +
      btn('join', tr('Join', 'যোগ দাও'), 'secondary') +
      '</div>' +
      (direct && !external
        ? '<details><summary>' +
          tr('More', 'আরও') +
          '</summary>' +
          btn('server', tr('Server / Quick match', 'সার্ভার / দ্রুত ম্যাচ'), 'secondary') +
          '</details>'
        : btn('quick', tr('Quick match', 'দ্রুত ম্যাচ'), 'secondary')) +
      leave +
      '</section>'
    )
  }
  if (!r) return headline + '<p>' + tr('Connecting…', 'সংযোগ হচ্ছে…') + '</p>' + leave + '</section>'
  const both = r.seats.length === 2 && r.seats.every((s) => s.connected)
  return (
    headline +
    (r.quick
      ? '<p>' + tr('Finding opponent…', 'প্রতিপক্ষ খুঁজছি…') + '</p>'
      : '<p class="roomcode">' +
        String(r.code)
          .slice(-6)
          .replace(/[^0-9]/g, '') +
        '</p>' +
        btn('copy', tr('Copy code', 'কোড কপি করো'), 'smallLink')) +
    r.seats
      .map(
        (p, i) =>
          '<div class="seat"><strong>' +
          name(p.id, p.kit) +
          (i === r.seat ? tr(' (You)', ' (তুমি)') : '') +
          '</strong><span>' +
          (!p.connected
            ? tr('Offline', 'অফলাইন')
            : p.ready
              ? tr('Ready', 'প্রস্তুত')
              : tr('Connected', 'সংযুক্ত')) +
          '</span></div>',
      )
      .join('') +
    (net.lost
      ? '<p>' + tr('Reconnecting…', 'আবার সংযোগ হচ্ছে…') + '</p>'
      : both && !r.seats[r.seat].ready
        ? btn('ready', tr('Ready to start', 'খেলা শুরু করি'), 'primary')
        : '<p>' + tr('Waiting for opponent…', 'প্রতিপক্ষের অপেক্ষায়…') + '</p>') +
    leave +
    '</section>'
  )
}
function leaveOnline() {
  net?.close()
  net = null
  round = 0
  newGame()
  audio.set('menu')
}
function netInfo() {
  const el = $('#netInfo')
  if (!el || !net?.room) return
  const sec = Math.floor(game.clock)
  el.textContent = net.lost
    ? tr('Reconnecting…', 'পুনঃসংযোগ…')
    : net.room.seats.some((p) => !p.connected)
      ? tr('Opponent offline • Waiting 30s', 'প্রতিপক্ষ অফলাইন • ৩০ সেকেন্ড অপেক্ষা')
      : net.blocked
        ? tr('Match paused', 'খেলা স্থগিত')
        : '● ' +
          tr('Live', 'লাইভ') +
          ' · ' +
          net.ping +
          ' ms · ' +
          Math.floor(sec / 60) +
          ':' +
          String(sec % 60).padStart(2, '0')
}
function connect(type) {
  const digits = $('#roomCode')
    .value.trim()
    .replace(/[০-৯]/g, (digit) => digit.charCodeAt(0) - 0x09e6)
    .toUpperCase()
    .replace(/^BADMINTON-/, '')
  serverURL = $('#endpoint')?.value.trim() || ''
  if (direct && type === 'quick' && !serverURL) {
    onlineError = 'hosting'
    show('lobby')
    return
  }
  if (type === 'join' && !/^\d{6}$/.test(digits)) {
    onlineError = 'invalid'
    show('lobby')
    return
  }
  onlineError = ''
  const options = {
    type,
    code: 'BADMINTON-' + digits,
    id: opt.player,
    arena: opt.arena,
    period: period(),
    kit: opt.kit,
    assist: opt.assist,
    direct: direct && !serverURL && type !== 'quick',
    url: serverURL,
  }
  const ui = {
    room(r) {
      if (!net.game) {
        if (!r.playing) show('lobby')
      } else {
        if (net.blocked) clearInputs()
        // A pause toggled while offline must not strand the local player.
        if (!net.lost && screen === 'court' && r.seats[r.seat].paused)
          net.send({ type: 'pause', value: false })
        netInfo()
      }
    },
    error(error) {
      leaveOnline()
      onlineError = error
      show('lobby')
    },
    start(match) {
      game = match
      tutorial = true
      audio.startMatch()
      show('court')
    },
    event: onEvent,
    refresh() {
      if (screen === 'court') hudMessage()
    },
  }
  net = new Online(options, ui)
  show('lobby')
}
// The gold reticle belongs to the next stroke. It is independent of the
// movement stick and uses the same camera transform at every zoom.
let aim = null,
  dragging = null
const servicePoints = () => (game.phase === 'serve' && !game.receiver ? game.score.points[0] : null)
const canAim = () => screen === 'court' && !net?.blocked && (game.phase === 'serve' || game.phase === 'play')
function markTarget(value) {
  aim = value
  const el = $('#aim')
  if (!el) return
  el.hidden = !value
  if (value) trackTarget()
}
function trackTarget() {
  const el = $('#aim')
  if (!el || !aim || !view) return
  const pixel = view.projectTarget(aim)
  el.style.transform = 'translate3d(' + pixel.x + 'px,' + pixel.y + 'px,0)'
}
function dragShot(e) {
  const held = pointers.get(e.pointerId)
  if (!held || held.button.id === 'jump' || !canAim()) return
  const dx = e.clientX - held.x,
    dy = e.clientY - held.y
  if (!held.drag && Math.hypot(dx, dy) < 8) return
  held.drag = true
  dragging = e.pointerId
  const target = dragTarget(dx, dy, held.radius, servicePoints())
  markTarget(target)
  held.button.classList.add('targeting')
}
function courtAim(e) {
  if (!canAim() || dragging !== null || e.target.closest('button,#stick,#score,.zoom')) return
  const pos = view?.courtPoint(e.clientX, e.clientY)
  if (!pos || Math.abs(pos.x) > 3.65 || pos.depth > 8) return
  markTarget(pos.depth < -0.15 ? null : targetFor(pos, servicePoints()))
}

function action(shot) {
  if (net) {
    if (!net.blocked) net.send({ type: 'action', shot, aim })
  } else game.action(shot, 0, aim)
}

const venues = () => tr(['Dhaka', 'Arena', 'League', 'Hall'], ['ঢাকা', 'অ্যারেনা', 'লিগ', 'হল'])
function timeOptions() {
  const labels = tr(['Dusk', 'Night'], ['সন্ধ্যা', 'রাত'])
  return `<div class="opts periods" role="group" aria-label="${tr('Time of day', 'সময়')}">${periods
    .map(
      ({ id, icon: key }, index) =>
        `<button type="button" data-do="set-period-${id}" aria-pressed="${id === period()}" class="${id === period() ? 'chosen' : ''}">${icon(key)}${labels[index]}</button>`,
    )
    .join('')}</div>`
}

function modeContent() {
  return `<div class="mode-copy"><strong>${modes()[opt.mode]}</strong><small>${subtitles()[opt.mode]}</small></div>${modeArt(opt.mode)}`
}
function home() {
  const venue = opt.arena === 3 ? tr('Fazlul Huq Hall', 'ফজলুল হক হল') : venues()[opt.arena]
  const play = tr('Play', 'খেলো')
  return `<section class="home">
  <header class="mast"><h1 aria-label="BADMINTON">${wordmark}</h1>
  ${btn('language', tr('বাংলা', 'EN'), 'round')}${circle('settings', 'settings', tr('Settings', 'সেটিংস'))}</header>
  <div class="venue">${btn('venue', venue, 'place', icon('pin') + venue + icon('right'))}${timeOptions()}</div>
  <div class="shotlist">${shots.map((s, i) => btn('help', moves()[i], '', artButton(s) + moves()[i])).join('')}</div>
  <div class="match-mode" data-mode="${opt.mode}">
  ${btn('setup', tr('Match setup', 'ম্যাচ সেটআপ'), 'mode', modeContent())}
  ${nav('mode', opt.mode, 3)}</div>
  ${btn('online', onlineName(), 'onlineBtn', icon('friends') + onlineName() + '<i></i>' + icon('right'))}
  ${card()}${btn('play', play, 'primary', icon('play') + play)}${btn('play-live', tr('Play directly', 'সরাসরি খেলো'), 'smallLink liveLink', tr('Play directly', 'সরাসরি খেলো') + icon('arrow'))}<a class="credit" href="https://web.facebook.com/md.ar.emon.2024" target="_blank" rel="noopener noreferrer">made by AR Emon</a></section>`
}
function choose(key, label, values, modifier = '') {
  return `<div class="setting ${modifier}"><label>${label}</label><div class="opts">${values.map((v, i) => btn('set-' + key + '-' + i, v, i === Number(opt[key]) ? 'chosen' : '')).join('')}</div></div>`
}
function assistOptions() {
  const label = tr('Follow shuttle', 'শাটল অনুসরণ')
  const choice = (on, text) =>
    `<button type="button" data-do="set-assist-${Number(on)}" aria-pressed="${opt.assist === on}" class="${opt.assist === on ? 'chosen' : ''}">${text}</button>`
  return `<div class="setting toggle"><label>${label}</label><div class="opts" role="group" aria-label="${label}">${choice(true, tr('On', 'চালু'))}${choice(false, tr('Off', 'বন্ধ'))}</div></div>`
}
function setup() {
  return title(
    tr('Match setup', 'ম্যাচ সেটআপ'),
    choose(
      'mode',
      tr('Game mode', 'খেলার ধরন'),
      tr(['Cup', 'Quick', 'Classic'], ['কাপ', 'দ্রুত', 'ক্লাসিক']),
    ) +
      choose(
        'level',
        tr('Difficulty', 'কঠিনতার মাত্রা'),
        tr(['Easy', 'Medium', 'Hard', 'Pro'], ['সহজ', 'মাঝারি', 'কঠিন', 'প্রো']),
      ) +
      choose('arena', tr('Venue', 'কোর্ট'), venues()) +
      '<div class="setting"><label>' +
      tr('Time of day', 'সময়') +
      '</label>' +
      timeOptions() +
      '</div>' +
      assistOptions() +
      '<p>' +
      subtitles()[opt.mode] +
      '</p><p>' +
      tr(
        'Singles • ' + (opt.mode === 1 ? 'One game.' : '21 points per game. Win by two, capped at 30.'),
        'সিঙ্গেলস • ' + (opt.mode === 1 ? 'এক গেম।' : 'গেম প্রতি ২১ পয়েন্ট। ২ পয়েন্টে জয়, সর্বোচ্চ ৩০।'),
      ) +
      '</p>' +
      btn('play', tr('Start match', 'ম্যাচ শুরু'), 'primary') +
      btn('help', tr('How to play', 'কীভাবে খেলবে'), 'secondary'),
  )
}
function settings() {
  return title(
    tr('Settings', 'সেটিংস'),
    choose('bn', 'Language • ভাষা', ['English', 'বাংলা'], 'toggle') +
      choose(
        'quality',
        tr('Graphics', 'গ্রাফিক্স'),
        tr(['Low', 'Medium', 'High', 'Ultra'], ['লো', 'মাঝারি', 'হাই', 'আল্ট্রা']),
      ) +
      netPalette() +
      assistOptions() +
      choose('mute', tr('Sound', 'শব্দ'), tr(['On', 'Off'], ['চালু', 'বন্ধ']), 'toggle') +
      ['music', 'effects', 'crowd', 'voice']
        .map(
          (id, i) =>
            `<div class="setting volume"><label for="${id}">${tr(['Music', 'Sound effects', 'Crowd', 'Voice'], ['সংগীত', 'সাউন্ড ইফেক্ট', 'দর্শক', 'কণ্ঠ'])[i]}<b>${num(opt[id])}</b></label><input id="${id}" type="range" value="${opt[id]}" min="0" max="100"></div>`,
        )
        .join('') +
      (audio.english
        ? `<div class="opts commentary">${btn('set-deviceVoice-0', 'বাংলা · MP3', !opt.deviceVoice ? 'chosen' : '')}${btn('set-deviceVoice-1', 'English · Device', opt.deviceVoice ? 'chosen' : '')}</div>`
        : '') +
      saveButton(),
  )
}
function help() {
  const info = tr(
    [
      'Lift it deep to push your rival back.',
      'Land it just behind the net.',
      'High return? Jump + Smash (Space + K) for extra speed.',
      'Reach low or distant shots.',
    ],
    [
      'উঁচু শটে প্রতিপক্ষকে পেছনে ঠেলো।',
      'নেটের কাছেই শাটল ফেলো।',
      'উঁচু শাটলে লাফ + স্ম্যাশ (Space + K) দিলে গতি বাড়বে।',
      'দূরের বা নিচু শাটল বাঁচাও।',
    ],
  )
  return title(
    tr('How to play', 'কীভাবে খেলবে'),
    '<div class="guide">' +
      shots
        .map(
          (s, i) =>
            artButton(s) +
            '<div><b>' +
            moves()[i] +
            ' · ' +
            ['J', 'L', 'K', 'I'][i] +
            '</b><p>' +
            info[i] +
            '</p></div>',
        )
        .join('') +
      '</div><p>' +
      tr(
        'Drag a shot button and release, or tap the far court, then hit. Gold shows your target, blue the incoming shuttle. Serve diagonally. Keys 1–9 aim, with 7–9 deep.',
        'শট বোতাম টেনে ছাড়ো বা বিপক্ষের কোর্টে ট্যাপ করে শট মারো। সোনালি চিহ্ন তোমার লক্ষ্য, নীলটি আসা শাটলের। সার্ভ আড়াআড়ি। ১–৯ দিয়ে লক্ষ্য বাছো, ৭–৯ দূরের জন্য।',
      ) +
      '</p><p>' +
      tr(
        'Move with the stick, WASD or arrows. Follow shuttle is optional in Settings. Jump with the purple button or Space. Esc pauses.',
        'জয়স্টিক, WASD বা তীর দিয়ে নড়ো। সেটিংসে শাটল অনুসরণ বদলাও। লাফাতে বেগুনি বোতাম বা Space চাপো। Esc বিরতি।',
      ) +
      '</p>' +
      saveButton(),
  )
}
// Edits stay in the preview until Save. Returning to the player card
// leaves the choice of athlete and the match record intact.
let draft
const racketLabels = () => tr(['Balanced', 'Control', 'Power'], ['ব্যালান্স', 'কন্ট্রোল', 'পাওয়ার'])
const swatches = ['#fa4532', '#ffcb25', '#25d8be', '#376afc', '#af68fa', '#f9f4eb', '#16203a']
const hex = (color) => '#' + color.toString(16).padStart(6, '0')
const netColors = [
  [defaultNetColor, 'Yellow', 'হলুদ'],
  [0xfffaf0, 'White', 'সাদা'],
  [0x35ebba, 'Mint', 'মিন্ট'],
  [0x46caff, 'Sky blue', 'আকাশি'],
  [0xb78aff, 'Violet', 'বেগুনি'],
  [0xff5353, 'Red', 'লাল'],
  [0x151b2c, 'Black', 'কালো'],
]
function netTintName(color) {
  const preset = netColors.find(([value]) => value === color)
  return preset ? tr(preset[1], preset[2]) : hex(color).toUpperCase()
}
function netPalette() {
  const label = tr('Net color', 'নেটের রং')
  const color = hex(opt.netColor)
  return `<div class="setting net-colors" role="group" aria-label="${label}" style="--net:${color}">
    <div class="net-label"><span>${label}</span>
      <svg viewBox="0 0 98 24" aria-hidden="true">
        <defs><pattern id="cord" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 2H4M2 0V4" fill="none" stroke="currentColor" stroke-opacity=".72" stroke-width=".75"/></pattern></defs>
        <path fill="url(#cord)" stroke="currentColor" d="M4 3Q49 6 94 3V21H4Z"/>
        <path fill="none" d="M4 3Q49 6 94 3" stroke="currentColor" stroke-width="2.5"/>
        <path d="M3 0V24M95 0V24" stroke="#b5bdca" stroke-width="2.4"/>
      </svg>
      <output>${netTintName(opt.netColor)}</output>
    </div>
    <div class="palette">
    ${netColors.map(([value, en, bn]) => `<button type="button" data-net="${hex(value)}" style="--chip:${hex(value)}" aria-label="${tr(en, bn)}" aria-pressed="${opt.netColor === value}"></button>`).join('')}
    <label class="picker" style="--chip:var(--net)"><input type="color" id="netColor" value="${color}" aria-label="${tr('Custom net color', 'নেটের জন্য নিজের রং')}"></label>
    </div></div>`
}
function changeNetColor(hexValue) {
  opt.netColor = netColor(parseInt(hexValue.slice(1), 16))
  const panel = $('.net-colors')
  panel.style.setProperty('--net', hexValue)
  panel.querySelector('output').textContent = netTintName(opt.netColor)
  for (const chip of panel.querySelectorAll('[data-net]'))
    chip.setAttribute('aria-pressed', chip.dataset.net === hexValue)
  if ($('#netColor').value !== hexValue) $('#netColor').value = hexValue
  persist()
}
function palette(slot, index, values) {
  const label = tr(['Racket', 'Jersey', 'Trim', 'Shorts'], ['র‍্যাকেট', 'জার্সি', 'বর্ডার', 'শর্টস'])[index]
  const color = hex(values[slot])
  return `<div class="palette" role="group" aria-label="${label}"><span>${label}</span>
    ${swatches.map((v) => `<button type="button" data-color="${slot}" data-value="${v}" style="--chip:${v}" aria-label="${label} ${v}" aria-pressed="${color === v}"></button>`).join('')}
    <label style="--chip:${color}" class="picker"><input type="color" value="${color}" data-color="${slot}" aria-label="${label} ${tr('custom color', 'নিজের রং')}"></label></div>`
}
function locker() {
  const values = uniform(athletes[opt.player], draft)
  const reach = Math.round(rackets[draft.racket].reach * 100)
  return `<section class="sheet locker">
    <h2>${tr('My player', 'আমার খেলোয়াড়')}</h2>${circle('close', 'close', tr('Cancel', 'বাতিল'))}
    <div class="fitting">
      <button class="photo" data-do="turn" aria-label="${tr('Turn player', 'ঘুরিয়ে দেখো')}"><canvas id="portrait" data-full="front" width="300" height="450"></canvas><span>↻</span></button>
      <div class="details"><label for="nickname">${tr('Player name', 'খেলোয়াড়ের নাম')}</label>
      <input id="nickname" type="text" maxlength="18" autocomplete="off" placeholder="${athletes[opt.player].name[+opt.bn]}" value="${draft.nickname}">
      <span>${tr('Smash power', 'স্ম্যাশ পাওয়ার')}</span>
      <b id="force">${num(rackets[draft.racket].power)}%</b>
      <small id="reach">${tr('Reach', 'নাগাল')} ${reach > 0 ? '+' : ''}${num(reach)} ${tr('cm', 'সেমি')}</small></div>
    </div>
    <div class="models" role="group" aria-label="${tr('Racket type', 'র‍্যাকেটের ধরন')}">${rackets
      .map(
        (r, i) =>
          `<button data-racket="${i}" aria-pressed="${draft.racket === i}"><svg viewBox="0 0 24 44" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="13" rx="${8 * r.width}" ry="11" stroke-width="${2.4 * r.thickness}"/><path d="M12 24v17m0-9v9" stroke-linecap="round"/><path d="M6 10h12M6 15h12M10 4v18M14 4v18" opacity=".5" stroke-width="1"/></svg><span>${racketLabels()[i]}<small>${num(r.power)}%</small></span></button>`,
      )
      .join('')}</div>
    <div class="colors">${colorSlots.map((slot, i) => palette(slot, i, values)).join('')}</div>
    <div class="lockerActions">${btn('resetKit', tr('Reset', 'রিসেট'), 'secondary')}${btn('saveKit', tr('Save', 'সেভ করো'), 'primary')}</div></section>`
}
function updateKit(change) {
  draft = equipment({ ...draft, ...change })
  const canvas = $('#portrait')
  delete canvas.dataset.loaded
  const r = rackets[draft.racket]
  const reach = Math.round(r.reach * 100)
  $('#force').textContent = num(r.power) + '%'
  $('#reach').textContent =
    tr('Reach', 'নাগাল') + ' ' + (reach > 0 ? '+' : '') + num(reach) + ' ' + tr('cm', 'সেমি')
  for (const b of ui.querySelectorAll('[data-racket]'))
    b.setAttribute('aria-pressed', +b.dataset.racket === draft.racket)
  const values = uniform(athletes[opt.player], draft)
  for (const el of ui.querySelectorAll('[data-color]')) {
    const color = hex(values[el.dataset.color])
    if (el.type === 'color') {
      el.value = color
      el.parentElement.style.setProperty('--chip', color)
    } else el.setAttribute('aria-pressed', el.dataset.value === color)
  }
}
function profile() {
  return title(
    tr('Choose player', 'খেলোয়াড় বাছাই'),
    card(true) +
      nav('player', opt.player, athletes.length) +
      '<div class="record">' +
      ['wins', 'losses', 'titles']
        .map(
          (s, i) =>
            '<div><b>' +
            num(opt[s]) +
            '</b>' +
            tr(['Wins', 'Losses', 'Cups'], ['জয়', 'হার', 'কাপ'])[i] +
            '</div>',
        )
        .join('') +
      '</div>' +
      btn(
        'locker',
        tr('Edit name, racket & kit', 'নাম, র‍্যাকেট ও পোশাক বদলাও'),
        'editKit secondary',
        icon('edit') + tr('Edit name, racket & kit', 'নাম, র‍্যাকেট ও পোশাক বদলাও'),
      ) +
      saveButton(),
  )
}
function zoomText() {
  return num((opt.zoom / 100).toFixed(2).replace(/0$/, '')) + '×'
}
function zoomButtons() {
  return (
    '<div class="zoom" role="group" aria-label="' +
    tr('Camera zoom', 'ক্যামেরা জুম') +
    '">' +
    btn('zoom-out', tr('Zoom out', 'জুম কমাও'), '', '−') +
    btn('zoom-reset', tr('Reset zoom', 'জুম রিসেট'), '', '<span>' + zoomText() + '</span>') +
    btn('zoom-in', tr('Zoom in', 'জুম বাড়াও'), '', '+') +
    '</div>'
  )
}
function updateZoom(value) {
  opt.zoom = cameraZoom(value)
  const readout = $('.zoom span')
  if (!readout) return
  readout.textContent = zoomText()
  $('[data-do="zoom-out"]').disabled = opt.zoom === zoomMin
  $('[data-do="zoom-in"]').disabled = opt.zoom === zoomMax
}
function changeZoom(value) {
  updateZoom(value)
  persist()
}
function hud() {
  return `<div class="hud">${circle('mute', opt.mute ? 'mute' : 'sound', tr('Sound', 'শব্দ'))}${circle('pause', 'pause', tr('Pause', 'বিরতি'))}
  ${zoomButtons()}${net ? '<div id="netInfo"></div>' : ''}<div id="score" role="status" aria-live="polite"></div><span id="rally"></span><div id="hint" role="status"></div>
  <div id="aim" aria-hidden="true" hidden><i></i></div><div id="stick"><div id="thumb"></div><kbd>W A S D</kbd></div>
  <button id="jump" class="action" data-shot="jump" aria-label="${tr('Jump', 'লাফ')}">${artButton('jump')}<kbd>Space</kbd></button>
  ${shots.map((s, i) => `<button id="${s}" class="action" aria-label="${moves()[i]}" data-shot="${s}">${artButton(s)}<kbd>${['J', 'L', 'K', 'I'][i]}</kbd></button>`).join('')}</div>`
}
const serveMark =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffd267" d="m5 18 1-9 9 9-9 1-2 3zm2-11 9-5 6 6-5 9-3-3 5-7-7 5z"/></svg>'
function scoreboard() {
  const score = $('#score')
  if (!score) return
  const { server, points, games } = game.score
  const key = [server, ...points, ...games].join('-')
  if (score.dataset.key !== key) {
    score.dataset.key = key
    score.innerHTML =
      game.players
        .map((p, i) => {
          const active = server === i
          const label = name(p.id, p.kit)
          const award = game.phase === 'point' && game.winner === i
          const mark = active ? '<i aria-label="' + tr('Serving', 'সার্ভ') + '">' + serveMark + '</i>' : ''
          return (
            '<div class="team' +
            (award ? ' scored' : '') +
            '">' +
            '<div class="team-name"><span>' +
            label +
            '</span><small aria-label="' +
            tr('Games won ', 'গেম জয় ') +
            num(games[i]) +
            '">' +
            [0, 1].map((n) => '<u class="' + (games[i] > n ? 'won' : '') + '"></u>').join('') +
            '</small></div>' +
            mark +
            '<b>' +
            num(points[i]) +
            '</b></div>'
          )
        })
        .join('') + '<em>VS</em>'
  }
  $('#rally').textContent = game.hits > 1 ? tr('Rally ', 'র‍্যালি ') + num(game.hits) : ''
}
function hint(text, big = false) {
  const h = $('#hint')
  if (h) {
    h.innerHTML = text
    h.classList.toggle('big', big)
  }
}
function pause() {
  return (
    '<section class="dialog"><h2>' +
    tr('Paused', 'বিরতি') +
    '</h2><p>' +
    (net ? onlineName() : modes()[opt.mode]) +
    (!net && opt.mode === 0 ? ' • ' + tr('Round ', 'রাউন্ড ') + num(round + 1) : '') +
    '</p>' +
    (net ? '' : timeOptions()) +
    '<div class="cameraSetting">' +
    tr('Camera zoom', 'ক্যামেরা জুম') +
    zoomButtons() +
    '</div>' +
    btn('resume', tr('Resume', 'চালিয়ে যাও'), 'primary') +
    btn('help', tr('How to play', 'কীভাবে খেলবে'), 'secondary') +
    btn('settings', tr('Settings', 'সেটিংস'), 'secondary') +
    btn('home', tr('Main menu', 'মূল মেনু'), 'secondary') +
    '</section>'
  )
}
function result() {
  let win = game.winner === 0,
    next = !net && win && opt.mode === 0 && round < 2
  const bits = win
    ? '<div class="confetti">' +
      Array.from(
        { length: 55 },
        (_, i) =>
          `<i style="--flight:${2.2 + Math.random() * 1.5}s;--drift:${Math.random() * 144 - 72}px;left:${Math.random() * 95}%;background:${['#fff2ae', '#fa7539', '#f6b63e', '#fff', '#34ceaa'][i % 5]};animation-delay:-${Math.random() * 3}s"></i>`,
      ).join('') +
      '</div>'
    : ''
  return (
    bits +
    '<section class="dialog">' +
    (win ? icon('cup') : '') +
    '<h2>' +
    (!win
      ? tr('Game over', 'তুমি হেরেছ')
      : next
        ? tr('Round won!', 'রাউন্ড জয়!')
        : !net && opt.mode === 0
          ? tr('Champion!', 'চ্যাম্পিয়ন!')
          : tr('You win!', 'তুমি জিতেছ!')) +
    '</h2><p>' +
    name(game.players[0].id, game.players[0].kit) +
    ' vs ' +
    name(game.players[1].id, game.players[1].kit) +
    '</p><div class="results">' +
    game.score.history
      .map((pair) => '<div><b>' + num(pair[0]) + '</b>–<b>' + num(pair[1]) + '</b></div>')
      .join('') +
    '</div>' +
    btn(
      net ? 'online' : next ? 'next' : 'play',
      net ? onlineName() : next ? tr('Next round', 'পরের রাউন্ড') : tr('Play again', 'আবার খেলো'),
      'primary',
    ) +
    btn('home', tr('Main menu', 'মূল মেনু'), 'secondary') +
    '</section>'
  )
}
function hudMessage() {
  scoreboard()
  switch (game.phase) {
    case 'serve':
      hint(
        game.receiver
          ? tr('Get ready to receive', 'সার্ভের জন্য প্রস্তুত হও')
          : tr('Serve · Drag a shot to aim', 'তোমার সার্ভ · শট টেনে লক্ষ্য ঠিক করো'),
      )
      break
    case 'play':
      hint(
        !game.receiver && tutorial
          ? opt.assist
            ? tr('Time your shot', 'সময়মতো শট চাপো')
            : tr('Move to the ring and hit', 'নীল বৃত্তে গিয়ে মারো')
          : '',
      )
      break
    case 'point':
      hint(pointText(), true)
      break
    case 'count':
      countdown()
  }
}
function pointText() {
  const won = game.winner === 0
  const special = won && game.last === 'jumpSmash' && game.reason === 'in'
  const text =
    game.outcome === 'match'
      ? tr('Match!', 'ম্যাচ!')
      : game.outcome === 'game'
        ? tr('Game!', 'গেম!')
        : game.reason === 'net'
          ? tr('Net!', 'নেট!')
          : game.reason === 'out'
            ? tr('Out!', 'আউট!')
            : special
              ? tr('Jump smash!', 'জাম্প স্ম্যাশ!')
              : won
                ? tr('Your point!', 'তোমার পয়েন্ট!')
                : tr('Point lost', 'পয়েন্ট হারালে')
  return (
    '<span class="point-call">' +
    text +
    '</span><small>' +
    name(game.players[game.winner].id, game.players[game.winner].kit) +
    ' +' +
    num(1) +
    ' • ' +
    num(game.hits) +
    tr(' shots', ' শট') +
    '</small>'
  )
}
function countdown() {
  const n = Math.max(1, Math.ceil(game.timer))
  if (n === previousCount) {
    if (game.timer < 0.23) $('#faceoff')?.classList.add('leaving')
    return
  }
  previousCount = n
  audio.play('tick')
  const mode =
    (net ? onlineName() : modes()[opt.mode]) +
    (!net && opt.mode === 0 ? ' • ' + tr('Round ', 'রাউন্ড ') + num(round + 1) : '')
  const [home, away] = game.players.map((p) => name(p.id, p.kit))
  // Keep the face-off on screen and only restart the dial on each beat.
  if (!$('#faceoff')) {
    hint(
      '<div id="faceoff"><div class="match-label">' +
        mode +
        '</div><div class="duel"><span>' +
        home +
        '</span><b>VS</b><span>' +
        away +
        '</span></div><div class="beat"></div></div>',
      true,
    )
  }
  $('.beat').innerHTML =
    '<div class="count"><svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="38" pathLength="100"/></svg>' +
    num(n) +
    '</div>'
}
function onEvent(event, d) {
  if (event === 'hit') {
    if (d.i === 0) markTarget(null)
    if (d.i === 0 && d.shot !== 'serve') tutorial = false
    audio.hit(d, game.hits, game.flight?.time ?? 0)
    hudMessage()
  } else if (event === 'serve') {
    hudMessage()
    audio.serve(game.score.points.every((n) => !n))
  } else if (event === 'score') {
    markTarget(null)
    game.reason = d.reason
    hudMessage()
    audio.point(d, game.hits)
  } else if (event === 'end') {
    const win = game.winner === 0
    opt[win ? 'wins' : 'losses']++
    if (!net && win && round === 2 && opt.mode === 0) opt.titles++
    persist()
    audio.finish(win)
    show('result')
  } else audio.play(event, d)
}
const input = { x: 0, z: 0 },
  keys = new Set(),
  pointers = new Map()
let stick = null,
  joyX = 0,
  joyZ = 0
function controls() {
  input.x =
    joyX ||
    Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'))
  input.z =
    joyZ ||
    Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'))
  let len = Math.max(1, Math.hypot(input.x, input.z))
  input.x /= len
  input.z /= len
  if (net && screen === 'court') net.move(input)
  if ($('#thumb')) $('#thumb').style.transform = 'translate(' + input.x * 38 + 'px,' + input.z * 38 + 'px)'
}
function clearInputs() {
  markTarget(null)
  dragging = null
  touches.clear()
  pinch = null
  keys.clear()
  stick = null
  joyX = joyZ = 0
  pointers.clear()
  controls()
}
function show(s) {
  clearInputs()
  if (['help', 'profile', 'settings'].includes(s) && screen !== s && screen !== 'locker') from = screen
  ui.classList.toggle('arrive', screen !== s)
  ui.classList.toggle('show-athlete', s === 'profile' && screen === 'profile')
  screen = s
  document.documentElement.lang = opt.bn ? 'bn' : 'en'
  document.body.className = ['court', 'pause', 'result'].includes(s) ? '' : 'menu'
  ui.innerHTML = { home, lobby, profile, locker, settings, setup, help, pause, result, court: hud }[s]()
  if (s === 'court' || s === 'pause') updateZoom(opt.zoom)
  if ($('#endpoint')) $('#endpoint').value = serverURL
  if (s === 'court') {
    previousCount = 0
    hudMessage()
  }
}
function newGame(playing = false) {
  game = new Rally(
    {
      player: opt.player,
      kits: [opt.kit],
      assists: [opt.assist],
      rival: (opt.player + 1 + round) % 4,
      quick: opt.mode === 1,
      level: Math.min(3, opt.level + round),
    },
    onEvent,
  )
  if (playing) {
    tutorial = true
    audio.startMatch()
    show('court')
  }
}
function activate(action) {
  if (action === 'venue') return show('setup')
  if (action === 'locker' || action === 'resetKit') {
    draft = equipment(action === 'locker' ? opt.kit : null)
    show('locker')
    return
  }
  if (action === 'turn') {
    const canvas = $('#portrait')
    canvas.dataset.full = canvas.dataset.full === 'back' ? 'front' : 'back'
    canvas.dataset.spinning = '1'
    delete canvas.dataset.loaded
    return
  }
  if (screen === 'locker' && (action === 'saveKit' || action === 'close')) {
    if (action === 'saveKit') {
      opt.kit = draft
      persist()
      newGame()
      if (view) view.background = null
    }
    draft = null
    show('profile')
    return
  }
  if (action === 'play-live') {
    location.assign('https://emonone2.github.io/badminton/?v=1.6')
    return
  }
  if (action === 'online') {
    useServer = false
    if (direct) serverURL = ''
  }
  if (action === 'server') {
    useServer = true
    show('lobby')
    return
  }
  if (action.startsWith('zoom-')) {
    changeZoom(action === 'zoom-reset' ? 100 : opt.zoom + (action === 'zoom-in' ? 10 : -10))
    return
  }
  audio.begin()
  if (action === 'online' || action === 'leave' || (net && action === 'home')) {
    leaveOnline()
    onlineError = ''
    show(action === 'online' ? 'lobby' : 'home')
    return
  }
  if (['create', 'quick', 'join'].includes(action)) return connect(action)
  if (action === 'ready') return net.send({ type: 'ready' })
  if (action === 'copy') {
    const el = $('[data-do="copy"]')
    const code = net.room.code.slice(-6)
    navigator.clipboard
      ?.writeText(code)
      .then(() => (el.textContent = tr('Copied', 'কপি হয়েছে')))
      .catch(() => (el.textContent = code))
    if (!navigator.clipboard) el.textContent = code
    return
  }
  if (net && (action === 'pause' || action === 'resume'))
    net.send({ type: 'pause', value: action === 'pause' })
  if (action === 'pause' || action === 'resume') audio.set(action === 'pause' ? 'menu' : 'court')
  if (action === 'mute') {
    opt.mute = !opt.mute
    audio.sync()
    persist()
    $('[data-do="mute"]').innerHTML = icon(opt.mute ? 'mute' : 'sound')
    return
  }
  audio.play('tap')
  if (action === 'play' || action === 'next') {
    round = action === 'next' ? round + 1 : 0
    newGame(true)
    return
  }
  if (action === 'home') {
    audio.set('menu')
    round = 0
    newGame()
    show('home')
    return
  }
  if (action === 'resume') {
    show('court')
    return
  }
  if (action === 'close' || action === 'done') {
    show(screen === 'setup' ? 'home' : from)
    return
  }
  if (action === 'language') {
    opt.bn = !opt.bn
  } else if (action.startsWith('set-')) {
    const [, id, v] = action.split('-')
    opt[id] = typeof opt[id] === 'boolean' ? !!Number(v) : +v
    if (id === 'assist') {
      if (net) {
        net.options.assist = opt.assist
        net.send({ type: 'assist', value: opt.assist })
      } else game.setAssist(0, opt.assist)
    }
    if (id === 'quality') view?.resize(+v)
    if (id === 'deviceVoice') {
      audio.cancelVoice()
      audio.preview('voice')
    }
    audio.sync()
  } else if (action.includes('-')) {
    const [id, dir] = action.split('-')
    const count = id === 'player' ? 4 : 3
    opt[id] = (opt[id] + (dir === 'next' ? 1 : -1) + count) % count
    newGame()
  } else {
    show(action)
    return
  }
  persist()
  // Keep the live portrait and focus intact when cycling through matches or lights.
  if (action.startsWith('set-period-')) {
    for (const button of ui.querySelectorAll('.periods button')) {
      const selected = button.dataset.do === action
      button.classList.toggle('chosen', selected)
      button.setAttribute('aria-pressed', selected)
    }
    return
  }
  if (screen === 'home' && action.startsWith('mode-')) {
    const panel = $('.match-mode')
    panel.dataset.mode = opt.mode
    panel.querySelector('.mode').innerHTML = modeContent()
    panel.querySelectorAll('.dots i').forEach((dot, i) => dot.classList.toggle('on', i === opt.mode))
    return
  }
  show(screen)
}
ui.addEventListener('click', (e) => {
  const model = e.target.closest('[data-racket]')
  if (model) return updateKit({ racket: +model.dataset.racket })
  const tint = e.target.closest('[data-net]')
  if (tint) return changeNetColor(tint.dataset.net)
  const chip = e.target.closest('button[data-color]')
  if (chip) return updateKit({ [chip.dataset.color]: parseInt(chip.dataset.value.slice(1), 16) })
  const a = e.target.closest('[data-do]')
  if (a) activate(a.dataset.do)
  else if (e.detail === 0 && e.target.closest('[data-shot]'))
    action(e.target.closest('[data-shot]').dataset.shot)
})
ui.addEventListener('input', (e) => {
  const el = e.target
  if (el.id === 'nickname') return updateKit({ nickname: el.value })
  if (el.id === 'netColor') return changeNetColor(el.value)
  if (el.type === 'color') return updateKit({ [el.dataset.color]: parseInt(el.value.slice(1), 16) })
  if (el.type === 'range') {
    opt[el.id] = +el.value
    el.previousElementSibling.querySelector('b').textContent = num(el.value)
    audio.sync()
    persist()
  }
})
ui.addEventListener('change', (e) => {
  if (e.target.id === 'netColor' && e.target.value !== hex(opt.netColor)) changeNetColor(e.target.value)
  if (e.target.type === 'range') audio.preview(e.target.id)
})
window.addEventListener(
  'wheel',
  (e) => {
    if (screen !== 'court' || e.ctrlKey || !e.deltaY) return
    e.preventDefault()
    changeZoom(opt.zoom - Math.sign(e.deltaY) * Math.min(10, Math.ceil(Math.abs(e.deltaY) / 6)))
  },
  { passive: false },
)
// A pinch must start on open court. Two thumbs using the stick and shots
// must never move the camera.
const touches = new Map()
let pinch
function separation() {
  const [a, b] = touches.values()
  return Math.hypot(a.x - b.x, a.y - b.y)
}
window.addEventListener('pointerdown', (e) => {
  if (screen !== 'court' || e.button !== 0 || e.target.closest('button,#stick') || touches.size >= 2) return
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (touches.size === 2) {
    pinch = { distance: Math.max(10, separation()), value: opt.zoom }
    for (const point of touches.values()) point.zooming = true
  }
})
window.addEventListener('pointermove', (e) => {
  if (!touches.has(e.pointerId)) return
  Object.assign(touches.get(e.pointerId), { x: e.clientX, y: e.clientY })
  if (pinch) updateZoom((pinch.value * separation()) / pinch.distance)
})
for (const type of ['pointerup', 'pointercancel'])
  window.addEventListener(type, (e) => {
    const touch = touches.get(e.pointerId)
    if (type === 'pointerup' && touch && !touch.zooming) courtAim(e)
    if (touches.delete(e.pointerId) && pinch) {
      persist()
      pinch = null
    }
  })
function moveStick(e) {
  if (e.pointerId !== stick) return
  const r = $('#stick').getBoundingClientRect()
  joyX = (e.clientX - r.left - r.width / 2) / (r.width * 0.32)
  joyZ = (e.clientY - r.top - r.height / 2) / (r.height * 0.32)
  if (Math.hypot(joyX, joyZ) < 0.1) joyX = joyZ = 0
  controls()
}
ui.addEventListener('pointerdown', (e) => {
  audio.begin()
  if (screen !== 'court') return
  const b = e.target.closest('[data-shot],#stick')
  if (!b) return
  e.preventDefault()
  b.setPointerCapture(e.pointerId)
  if (b.id === 'stick') {
    stick = e.pointerId
    moveStick(e)
  } else {
    if (pointers.size && b.id !== 'jump' && [...pointers.values()].some((h) => h.button.id !== 'jump')) return
    pointers.set(e.pointerId, {
      button: b,
      x: e.clientX,
      y: e.clientY,
      previous: aim,
      radius: Math.min(54, b.getBoundingClientRect().width * 0.52),
    })
    b.classList.add('pressed')
    if (b.id === 'jump') action('jump')
  }
})
ui.addEventListener('pointermove', moveStick)
ui.addEventListener('pointermove', dragShot)
function release(e) {
  if (stick === e.pointerId) {
    stick = null
    joyX = joyZ = 0
    controls()
  }
  const held = pointers.get(e.pointerId)
  if (!held) return
  const b = held.button
  if (e.type === 'pointerup' && b.id !== 'jump' && canAim()) {
    dragShot(e)
    const hits = game.hits
    action(b.dataset.shot)
    if (!net && hits === game.hits && b.id !== 'dive') audio.play('tap')
  } else if (held.drag && canAim()) markTarget(held.previous)
  if (dragging === e.pointerId) dragging = null
  b.classList.remove('pressed', 'targeting')
  pointers.delete(e.pointerId)
}
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) ui.addEventListener(ev, release)
const bindings = { KeyJ: 'clear', KeyL: 'drop', KeyK: 'smash', KeyI: 'dive', Space: 'jump' }
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (screen === 'court' || screen === 'pause') {
    const zoomKey = { Equal: 10, NumpadAdd: 10, Minus: -10, NumpadSubtract: -10, Digit0: 0, Numpad0: 0 }[
      e.code
    ]
    if (zoomKey !== undefined) {
      e.preventDefault()
      changeZoom(zoomKey === 0 ? 100 : opt.zoom + zoomKey)
      return
    }
  }
  if (e.repeat) return
  if (e.code === 'Escape') {
    if (screen === 'lobby') activate('leave')
    else if (screen === 'court') activate('pause')
    else if (screen === 'pause') activate('resume')
    else if (!['result', 'home'].includes(screen)) activate('close')
    return
  }
  if (screen !== 'court') return
  e.preventDefault()
  audio.begin()
  if (/^(Digit|Numpad)[1-9]$/.test(e.code) && canAim()) {
    const n = Number(e.code.slice(-1)) - 1
    markTarget(dragTarget((n % 3) - 1, 1 - Math.floor(n / 3), 1, servicePoints()))
  } else if (bindings[e.code]) {
    const id = bindings[e.code]
    if (id === 'jump') keys.add(e.code)
    if (
      id === 'smash' &&
      keys.has('Space') &&
      !game.receiver &&
      !game.players[0].air &&
      game.phase === 'play'
    )
      action('jump')
    $('#' + id)?.classList.add('pressed')
    action(id)
  } else {
    keys.add(e.code)
    controls()
  }
})
window.addEventListener('keyup', (e) => {
  keys.delete(e.code)
  controls()
  if (screen === 'court' && bindings[e.code]) $('#' + bindings[e.code])?.classList.remove('pressed')
})
function suspend() {
  if (!net && screen === 'court') activate('pause')
  clearInputs()
}
window.addEventListener('blur', suspend)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspend()
  audio.visibility()
})
function resize() {
  let scale = Math.min(innerWidth / 360, innerHeight / 640)
  document.body.style.setProperty('--scale', scale)
  document.body.style.setProperty('--area', innerWidth / scale + 'px')
  document.body.style.setProperty('--extra', Math.max(0, (innerHeight / scale - 640) * 0.37) + 'px')
  view?.resize(opt.quality)
}
let lastFrame = 0
function frame(ms) {
  requestAnimationFrame(frame)
  const court = screen === 'court'
  if (document.hidden || (!court && ms - lastFrame < 1000 / 30)) return
  let dt = Math.min((ms - lastFrame) / 1000, 0.18)
  lastFrame = ms
  initialTime += dt
  if (court) {
    if (net) {
      net.move(input)
      net.render(dt)
      netInfo()
    } else for (let left = dt; left > 0; left -= 1 / 120) game.update(Math.min(1 / 120, left), input)
    if (game.phase === 'count') countdown()
    const active = game.request?.shot
    if (screen === 'court') {
      for (const id of shots) $('#' + id).classList.toggle('pending', id === active)
      $('#dive').classList.toggle('recover', game.players[0].rest > 0 && active !== 'dive')
    }
  }
  const replay = game.replay?.sample(game)
  if (court && screen === 'court') {
    const hud = $('.hud')
    hud.classList.toggle('decided', game.phase === 'point' && game.outcome === 'match')
    if (replay) $('#hint').style.setProperty('--progress', replay.progress)
    if (hud.classList.contains('replaying') !== !!replay) {
      hud.classList.toggle('replaying', !!replay)
      if (replay) {
        const speed = game.replay.flight.launchSpeed
        hint(
          speed
            ? tr('↻  Jump smash', '↻  জাম্প স্ম্যাশ') +
                ' · ' +
                num(Math.round(speed * 3.6)) +
                tr(' km/h', ' কিমি/ঘণ্টা')
            : tr('↻  Smash replay', '↻  স্ম্যাশ রিপ্লে'),
        )
      } else hudMessage()
    }
  }
  view.draw(
    replay ?? game,
    net?.game
      ? { ...opt, arena: net.room.arena, period: period(net.room.period ?? null) }
      : { ...opt, kit: draft ?? opt.kit, period: period() },
    initialTime,
    dt,
    document.body.className === 'menu',
  )
  if (aim && court) trackTarget()
}
async function start() {
  // Paint the menu before creating either renderer. Decode the two rigs
  // alongside the fonts. The opening never holds up a tap or a key.
  const loader = $('#loader')
  const reveal = () => {
    if (screen === 'home') ui.classList.add('arrive')
  }
  const dismiss = () => {
    reveal()
    loader.remove()
    window.removeEventListener('pointerdown', dismiss)
    window.removeEventListener('keydown', dismiss)
  }
  loader.addEventListener('animationstart', (e) => {
    if (e.target === loader) reveal()
  })
  loader.addEventListener('animationend', (e) => {
    if (e.target === loader) dismiss()
  })
  window.addEventListener('pointerdown', dismiss, { once: true })
  window.addEventListener('keydown', dismiss, { once: true })
  const paint = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  resize()
  newGame()
  show('home')
  const opening = loader.querySelector('.opening-court').getAnimations?.()[0]
  window.addEventListener('resize', resize)
  await Promise.all([
    loadRigs(),
    paint(),
    document.fonts.load('700 30px Game', 'কোর্ট'),
    document.fonts.load('800 40px Game', 'BADMINTON'),
  ])
  view = new View()
  resize()
  const canvas = $('#portrait')
  if (canvas) view.portrait(canvas, opt.player, 0, opt.kit)
  if (loader.isConnected) {
    const elapsed = opening?.currentTime ?? 0
    loader.style.setProperty('--remaining', Math.max(0, 1130 - elapsed) + 'ms')
    loader.classList.add('ready')
  }
  lastFrame = performance.now()
  requestAnimationFrame(frame)
}
start().catch((e) => {
  $('#loader')?.remove()
  ui.innerHTML =
    '<section class="dialog"><h2>BADMINTON</h2><p>Open in a browser with WebGL 2 enabled to play.</p></section>'
  console.error(e)
})
