'use strict';

const rows = [
  ['scene-stranger-11', 'whalefall', 'scene-stranger-01', 'voyage', 'scene-wednesday-03', 'moss', 'scene-sheldon-01', 'pillars'],
  ['liriver', 'scene-breaking-04', 'sunflower', 'scene-wednesday-01', 'starrynight', 'scene-shameless-16', 'monument', 'scene-stranger-02'],
  ['scene-shameless-14', 'moonillusion', 'scene-sheldon-03', 'paleblue', 'scene-stranger-12', 'silk', 'scene-wednesday-04', 'qingming'],
  ['pompeii', 'scene-sheldon-04', 'sahara', 'scene-breaking-02', 'mobius', 'scene-shameless-13', 'tardigrade', 'scene-wednesday-05']
];
const cardWords = {
  whalefall: ['whale fall', '鲸落'],
  voyage: ['voyage', '远航'],
  moss: ['moss', '苔藓'],
  pillars: ['nebula', '星云'],
  liriver: ['mist', '薄雾'],
  sunflower: ['sunflower', '向日葵'],
  starrynight: ['starry', '繁星满天的'],
  monument: ['illusion', '错觉'],
  moonillusion: ['moonlight', '月光'],
  paleblue: ['planet', '行星'],
  silk: ['silk', '丝绸'],
  qingming: ['riverside', '河畔'],
  pompeii: ['ruins', '遗迹'],
  sahara: ['dune', '沙丘'],
  mobius: ['loop', '环'],
  tardigrade: ['tardigrade', '水熊虫']
};
const landing = document.querySelector('.landing');
const gallery = document.querySelector('.gallery');

rows.forEach((tiles, index) => {
  const reel = document.createElement('div');
  const strip = document.createElement('div');
  const frames = document.createElement('div');
  reel.className = 'reel';
  strip.className = 'strip';
  frames.className = 'frames';
  strip.style.setProperty('--duration', [148, 164, 155, 171][index] + 's');
  strip.style.setProperty('--delay', [-11, -136, -27, -151][index] + 's');
  strip.style.setProperty('--offset', [-4, -9, -14, -8][index] + '%');
  if (index % 2) strip.style.setProperty('--direction', 'reverse');

  for (const tile of tiles) {
    const art = document.createElement('img');
    art.src = '/account/gallery/' + tile + '.webp';
    art.alt = '';
    art.decoding = 'async';
    const words = cardWords[tile];
    if (!words) {
      art.className = 'tile scene';
      frames.append(art);
      continue;
    }

    const card = document.createElement('figure');
    card.className = 'tile word-card';
    const caption = document.createElement('figcaption');
    const headword = document.createElement('strong');
    const meaning = document.createElement('span');
    headword.lang = 'en';
    headword.textContent = words[0];
    meaning.textContent = words[1];
    caption.append(headword, meaning);
    card.append(art, caption);
    frames.append(card);
  }
  strip.append(frames, frames.cloneNode(true));
  reel.append(strip);
  gallery.append(reel);
});
landing.classList.add('motion-ready');

const motion = document.querySelector('#motion');
motion.hidden = false;
motion.addEventListener('click', () => {
  const paused = landing.classList.toggle('paused');
  motion.setAttribute('aria-pressed', String(paused));
});

const dialog = document.querySelector('dialog');
const form = document.querySelector('#accountForm');
const toggle = document.querySelector('#switch');
const message = document.querySelector('#message');
const submit = document.querySelector('#submit');
const password = document.querySelector('#password');
const close = dialog.querySelector('.close');
const identityField = document.querySelector('#username');
const code = document.querySelector('#code');
const sendCode = document.querySelector('#sendCode');
const guidance = document.querySelector('#guidance');
const emailEnabled = document.body.dataset.emailRegistration === 'true';
let registering = false;
let busy = false;
let resendAt = 0;
let resendTimer;

function setMode(register) {
  registering = register;
  const useEmail = registering && emailEnabled;
  const mode = useEmail ? 'email' : 'text';
  if (identityField.type !== mode) identityField.value = '';
  identityField.type = mode;
  identityField.name = useEmail ? 'email' : 'username';
  identityField.autocomplete = useEmail ? 'email' : 'username';
  identityField.maxLength = registering && !useEmail ? 24 : 254;
  identityField.minLength = registering && !useEmail ? 3 : 0;
  document.querySelector('#identityLabel').textContent = registering
    ? (useEmail ? '邮箱' : '用户名')
    : (emailEnabled ? '邮箱或用户名' : '用户名');
  identityField.placeholder = registering
    ? (useEmail ? 'name@example.com' : '例如 moci001（仅英文/数字，勿填邮箱或中文）')
    : (emailEnabled ? '邮箱或用户名' : '请输入注册时的英文/数字用户名');
  password.placeholder = registering ? '至少 10 位字符' : '请输入密码';
  document.querySelector('#verificationFields').hidden = !useEmail;
  code.required = useEmail;
  code.disabled = !useEmail;
  code.value = '';
  document.querySelector('#formTitle').textContent = registering ? '注册墨词' : '登录墨词';
  guidance.hidden = !registering;
  guidance.textContent = useEmail ? '验证码 10 分钟内有效，密码至少 10 个字符。'
    : '用户名仅支持 3–24 位英文字母、数字、下划线或短横线（以字母或数字开头，不能填邮箱或中文）；密码至少 10 个字符。';
  password.autocomplete = registering ? 'new-password' : 'current-password';
  submit.textContent = registering ? '注册并开始学习' : '登录';
  toggle.textContent = registering ? '已有账号？登录' : '还没有账号？注册';
  password.value = '';
  message.textContent = '';
}

function updateSendButton() {
  const seconds = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
  sendCode.disabled = busy || seconds > 0;
  sendCode.textContent = seconds ? `${seconds} 秒后重发` : '发送验证码';
  if (!seconds) clearInterval(resendTimer);
}

function setBusy(value) {
  busy = value;
  submit.disabled = toggle.disabled = close.disabled = busy;
  identityField.readOnly = busy;
  updateSendButton();
}

function showMessage(text, success = false) {
  message.textContent = text;
  message.classList.toggle('success', success);
}

function accountRequest(endpoint, data) {
  return fetch('/api/account/' + endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}

for (const trigger of document.querySelectorAll('[data-account-mode]')) {
  trigger.addEventListener('click', () => {
    setMode(trigger.dataset.accountMode === 'register');
    dialog.showModal();
    identityField.focus();
  });
}
toggle.addEventListener('click', () => setMode(!registering));
close.addEventListener('click', () => dialog.close());
dialog.addEventListener('cancel', event => {
  if (busy) event.preventDefault();
});
dialog.addEventListener('close', () => {
  password.value = '';
  message.textContent = '';
});

identityField.addEventListener('input', () => { code.value = ''; });
sendCode.addEventListener('click', async () => {
  if (!registering || !emailEnabled || busy || !identityField.reportValidity()) return;
  setBusy(true);
  showMessage('');
  try {
    const res = await accountRequest('register/code', { email: identityField.value });
    const result = await res.json();
    if (!res.ok) {
      showMessage(result.error || '验证码暂时发不出去。');
      return;
    }
    resendAt = Date.now() + 60_000;
    clearInterval(resendTimer);
    resendTimer = setInterval(updateSendButton, 1000);
    showMessage('请查收验证码，若未收到也可以检查垃圾邮件。', true);
    code.focus();
  } catch {
    showMessage('暂时无法连接，请稍后重试。');
  } finally {
    setBusy(false);
  }
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy) return;
  setBusy(true);
  showMessage('');
  try {
    const res = await accountRequest(registering ? 'register' : 'login', Object.fromEntries(new FormData(form)));
    const result = await res.json();
    if (!res.ok) {
      showMessage(result.error || '操作未完成。');
      return;
    }
    location.replace('/');
  } catch {
    showMessage('暂时无法连接，请稍后重试。');
  } finally {
    setBusy(false);
  }
});
