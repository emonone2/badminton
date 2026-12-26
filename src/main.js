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
  arena: 0,
  assist: true,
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
const persist = () => {
  try {
    localStorage.setItem('badminton1', JSON.stringify(opt))
  } catch {}
}
const audio = new Sound(opt, recording)
const tr = (en, bn) => (opt.bn ? bn : en)
const num = (n) => (opt.bn ? String(n).replace(/\d/g, (x) => '০১২৩৪৫৬৭৮৯'[x]) : String(n))
const name = (i) => athletes[i].name[+opt.bn]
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
  <div class="bio"><header>${name(opt.player)} ${icon(select ? 'right' : 'edit')}</header>
  <small>${tr(['Power hitter', 'Speedster', 'Tactician', 'All-rounder'], ['জোরে মারে', 'দ্রুত পায়ে', 'কৌশলী', 'অলরাউন্ডার'])[opt.player]}</small>
  ${['power', 'speed', 'control'].map((key, i) => `<div class="stat">${tr(['Power', 'Speed', 'Technique'], ['পাওয়ার', 'স্পিড', 'টেকনিক'])[i]}<i><b style="width:${a[key]}%"></b></i></div>`).join('')}
  <div class="rank"><em>${rating >= 1250 ? 'Pro' : rating >= 1100 ? 'Ace' : 'Rookie'}</em>${num(rating)}</div></div>`
  return btn(select ? 'player-next' : 'profile', tr('Choose player', 'খেলোয়াড় বাছাই'), 'profile', inner)
}
function home() {
  return `<section class="home"><h1>BADMINTON</h1>
  <p class="tag">${tr('Winter mist, hot tea<br>and a night on court!', 'কুয়াশা, গরম চা আর<br>রাতের কোর্টে উত্তেজনা!')}</p>
  <div class="home-tools">${circle('settings', 'settings', tr('Settings', 'সেটিংস'))}${btn('language', tr('বাংলা', 'EN'), 'round')}</div>
  <div class="shotlist">${shots.map((s, i) => btn('help', moves()[i], '', artButton(s) + moves()[i])).join('')}</div>
  ${btn('setup', tr('Match setup', 'ম্যাচ সেটআপ'), 'mode', '<strong>' + modes()[opt.mode] + '</strong><small>' + subtitles()[opt.mode] + '</small>' + icon('cup'))}
  ${nav('mode', opt.mode, 3)}
  <div class="you">${tr('You', 'তুমি')}</div>${card()}${btn('play', tr('Play', 'খেলো'), 'primary')}</section>`
}
function choose(key, label, values) {
  return `<div class="setting"><label>${label}</label><div class="opts">${values.map((v, i) => btn('set-' + key + '-' + i, v, i === Number(opt[key]) ? 'chosen' : '')).join('')}</div></div>`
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
      choose(
        'arena',
        tr('Venue', 'কোর্ট'),
        tr(['Old Dhaka', 'Arena', 'Midnight'], ['পুরান ঢাকা', 'অ্যারেনা', 'মধ্যরাত']),
      ) +
      choose(
        'assist',
        tr('Movement', 'চলাফেরা'),
        tr(['Manual', 'Auto chase'], ['ম্যানুয়াল', 'অটো দৌড়']),
      ) +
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
    choose('bn', 'Language • ভাষা', ['English', 'বাংলা']) +
      choose(
        'quality',
        tr('Graphics', 'গ্রাফিক্স'),
        tr(['Low', 'Medium', 'High', 'Ultra'], ['লো', 'মাঝারি', 'হাই', 'আল্ট্রা']),
      ) +
      choose('mute', tr('Sound', 'শব্দ'), tr(['On', 'Off'], ['চালু', 'বন্ধ'])) +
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
      'Attack a high return. Jump first for extra power.',
      'Reach low or distant shots.',
    ],
    [
      'উঁচু শটে প্রতিপক্ষকে পেছনে ঠেলো।',
      'নেটের কাছেই শাটল ফেলো।',
      'উঁচু শাটলে মারো। শক্তি বাড়াতে আগে লাফাও।',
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
        'Serve with a shot. As the shuttle comes back, press a shot before it lands. The blue ring marks its landing spot.',
        'শট দিয়ে সার্ভ করো। শাটল ফিরলে মাটিতে পড়ার আগেই শট চাপো। নীল বৃত্তে শাটল পড়বে।',
      ) +
      '</p><p>' +
      tr(
        'Move and aim with the stick, WASD or arrows. Release to auto chase when enabled. Space jumps. Esc pauses.',
        'জয়স্টিক, WASD বা তীরচিহ্ন দিয়ে নড়ো ও লক্ষ্য ঠিক করো। অটো দৌড় চালু থাকলে স্টিক ছেড়ে দাও। Space লাফ, Esc বিরতি।',
      ) +
      '</p>' +
      saveButton(),
  )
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
      saveButton(),
  )
}
function hud() {
  return `<div class="hud">${circle('mute', opt.mute ? 'mute' : 'sound', tr('Sound', 'শব্দ'))}${circle('pause', 'pause', tr('Pause', 'বিরতি'))}
  <div id="score"></div><span id="rally"></span><div id="hint" role="status"></div>
  <div id="stick"><div id="thumb"></div><kbd>W A S D</kbd></div>
  <button id="jump" data-shot="jump">${tr('Jump', 'লাফ')}<span class="space"> · Space</span></button>
  ${shots.map((s, i) => `<button id="${s}" class="action" aria-label="${moves()[i]}" data-shot="${s}">${artButton(s)}<kbd>${['J', 'L', 'K', 'I'][i]}</kbd></button>`).join('')}</div>`
}
function scoreboard() {
  let score = $('#score')
  if (!score) return
  const { server, points, games } = game.score
  score.innerHTML =
    game.players
      .map(
        (p, i) =>
          `<div>${name(p.id)}<b>${server === i ? '<i></i>' : ''}${num(points[i])}</b><small>${num(games[i])}</small></div>`,
      )
      .join('') + '<em>VS</em>'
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
    modes()[opt.mode] +
    (opt.mode === 0 ? ' • ' + tr('Round ', 'রাউন্ড ') + num(round + 1) : '') +
    '</p>' +
    btn('resume', tr('Resume', 'চালিয়ে যাও'), 'primary') +
    btn('help', tr('How to play', 'কীভাবে খেলবে'), 'secondary') +
    btn('settings', tr('Settings', 'সেটিংস'), 'secondary') +
    btn('home', tr('Main menu', 'মূল মেনু'), 'secondary') +
    '</section>'
  )
}
function result() {
  let win = game.winner === 0,
    next = win && opt.mode === 0 && round < 2
  const bits = win
    ? '<div class="confetti">' +
      Array.from(
        { length: 55 },
        (_, i) =>
          `<i style="left:${Math.random() * 95}%;background:${['#fff2ae', '#fa7539', '#f6b63e', '#fff', '#34ceaa'][i % 5]};animation-delay:-${Math.random() * 3}s"></i>`,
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
        : opt.mode === 0
          ? tr('Champion!', 'চ্যাম্পিয়ন!')
          : tr('You win!', 'তুমি জিতেছ!')) +
    '</h2><p>' +
    name(opt.player) +
    ' vs ' +
    name(game.players[1].id) +
    '</p><div class="results">' +
    game.score.history
      .map((pair) => '<div><b>' + num(pair[0]) + '</b>–<b>' + num(pair[1]) + '</b></div>')
      .join('') +
    '</div>' +
    btn(
      next ? 'next' : 'play',
      next ? tr('Next round', 'পরের রাউন্ড') : tr('Play again', 'আবার খেলো'),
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
          : tr('Your serve — press a shot', 'তোমার সার্ভ – একটা শট বোতাম চাপো'),
      )
      break
    case 'play':
      hint(
        !game.receiver && tutorial
          ? opt.assist
            ? tr('Press a shot to return', 'ফেরাতে শট চাপো')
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
    text +
    '<small>' +
    name(game.players[game.winner].id) +
    ' +' +
    num(1) +
    ' • ' +
    num(game.hits) +
    tr(' shots', ' শট') +
    '</small>'
  )
}
function countdown() {
  const n = Math.ceil(game.timer)
  if (n !== previousCount) {
    previousCount = n
    audio.play('tick')
    hint(
      '<span class="count">' +
        num(n) +
        '</span><small>' +
        modes()[opt.mode] +
        (opt.mode === 0 ? ' • ' + tr('Round ', 'রাউন্ড ') + num(round + 1) : '') +
        '</small>',
      true,
    )
  }
}
function onEvent(event, d) {
  if (event === 'hit') {
    if (d.i === 0 && d.shot !== 'serve') tutorial = false
    audio.hit(d, game.hits, game.flight.time)
    hudMessage()
  } else if (event === 'serve') {
    hudMessage()
    audio.serve(game.score.points.every((n) => !n))
  } else if (event === 'score') {
    game.reason = d.reason
    hudMessage()
    audio.point(d, game.hits)
  } else if (event === 'end') {
    const win = game.winner === 0
    opt[win ? 'wins' : 'losses']++
    if (win && round === 2 && opt.mode === 0) opt.titles++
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
  if ($('#thumb')) $('#thumb').style.transform = 'translate(' + input.x * 38 + 'px,' + input.z * 38 + 'px)'
}
function clearInputs() {
  keys.clear()
  stick = null
  joyX = joyZ = 0
  pointers.clear()
  controls()
}
function show(s) {
  clearInputs()
  if (['help', 'profile', 'settings'].includes(s) && screen !== s) from = screen
  screen = s
  document.documentElement.lang = opt.bn ? 'bn' : 'en'
  document.body.className = ['court', 'pause', 'result'].includes(s) ? '' : 'menu'
  ui.innerHTML = { home, profile, settings, setup, help, pause, result, court: hud }[s]()
  if (s === 'court') {
    previousCount = 0
    hudMessage()
  }
}
function newGame(playing = false) {
  game = new Rally(
    {
      player: opt.player,
      rival: (opt.player + 1 + round) % 4,
      assist: opt.assist,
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
  audio.begin()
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
    if (id === 'quality') view.resize(+v)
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
  show(screen)
}
ui.addEventListener('click', (e) => {
  const a = e.target.closest('[data-do]')
  if (a) activate(a.dataset.do)
  else if (e.detail === 0 && e.target.closest('[data-shot]'))
    game.action(e.target.closest('[data-shot]').dataset.shot)
})
ui.addEventListener('input', (e) => {
  const el = e.target
  if (el.type === 'range') {
    opt[el.id] = +el.value
    el.previousElementSibling.querySelector('b').textContent = num(el.value)
    audio.sync()
    persist()
  }
})
ui.addEventListener('change', (e) => {
  if (e.target.type === 'range') audio.preview(e.target.id)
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
    pointers.set(e.pointerId, b)
    b.classList.add('pressed')
    const hits = game.hits
    game.action(b.dataset.shot)
    if (hits === game.hits && b.dataset.shot !== 'jump' && b.dataset.shot !== 'dive') audio.play('tap')
  }
})
ui.addEventListener('pointermove', moveStick)
function release(e) {
  if (stick === e.pointerId) {
    stick = null
    joyX = joyZ = 0
    controls()
  }
  pointers.get(e.pointerId)?.classList.remove('pressed')
  pointers.delete(e.pointerId)
}
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) ui.addEventListener(ev, release)
const bindings = { KeyJ: 'clear', KeyL: 'drop', KeyK: 'smash', KeyI: 'dive', Space: 'jump' }
window.addEventListener('keydown', (e) => {
  if (e.repeat) return
  if (e.code === 'Escape') {
    if (screen === 'court') activate('pause')
    else if (screen === 'pause') activate('resume')
    else if (!['result', 'home'].includes(screen)) activate('close')
    return
  }
  if (screen !== 'court') return
  e.preventDefault()
  audio.begin()
  if (bindings[e.code]) {
    const id = bindings[e.code]
    $('#' + id)?.classList.add('pressed')
    game.action(id)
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
  if (screen === 'court') activate('pause')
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
  view.resize(opt.quality)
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
    for (let left = dt; left > 0; left -= 1 / 120) game.update(Math.min(1 / 120, left), input)
    if (game.phase === 'count') countdown()
    const active = game.request?.shot
    if (screen === 'court') {
      for (const id of shots) $('#' + id).classList.toggle('pending', id === active)
      $('#dive').classList.toggle('recover', game.players[0].rest > 0 && active !== 'dive')
    }
  }
  view.draw(game, opt, initialTime, dt, document.body.className === 'menu')
}
async function start() {
  await document.fonts.ready
  await Promise.all([
    document.fonts.load('700 30px Game', 'কোর্ট'),
    document.fonts.load('800 40px Game', 'BADMINTON'),
  ])
  view = new View()
  resize()
  window.addEventListener('resize', resize)
  newGame()
  show('home')
  requestAnimationFrame(frame)
}
start().catch((e) => {
  ui.innerHTML =
    '<section class="dialog"><h2>BADMINTON</h2><p>Open in a browser with WebGL 2 enabled to play.</p></section>'
  console.error(e)
})
