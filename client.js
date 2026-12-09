(function () {
  'use strict';
  const C = HealthCore;
  const P = HealthProgress;
  const APP_RELEASE = {version:'0.21.0',date:'2026-12-09'};
  const $ = id => document.getElementById(id);
  const escape = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  function formatSleep(minutes) {
    const total = Math.round(minutes);
    return `${Math.floor(total / 60)}h ${total % 60}m`;
  }
  function sleepInputs(prefix, minutes, large = false) {
    const hours = minutes === null ? '' : Math.floor(minutes / 60);
    const remainder = minutes === null ? '' : minutes % 60;
    return `<div class="field-pair" role="group" aria-label="${large ? 'Sleep duration' : 'Sleep goal'}"><div class="field"><label for="${prefix}-hours">Hours</label><input id="${prefix}-hours" name="${prefix}-hours" class="${large ? 'big-input' : ''}" type="number" inputmode="numeric" min="0" max="24" step="1" value="${hours}" placeholder="0"></div><div class="field"><label for="${prefix}-minutes">Minutes</label><input id="${prefix}-minutes" name="${prefix}-minutes" class="${large ? 'big-input' : ''}" type="number" inputmode="numeric" min="0" max="59" step="1" value="${remainder}" placeholder="0"></div></div>`;
  }
  function readSleep(prefix, optional = false) {
    const hoursText = $(prefix + '-hours').value.trim(), minutesText = $(prefix + '-minutes').value.trim();
    if (hoursText === '' && minutesText === '') {
      if (optional) return null;
      throw new Error('Enter the hours and minutes you slept.');
    }
    const hours = Number(hoursText || 0), minutes = Number(minutesText || 0);
    if (!Number.isInteger(hours) || !Number.isInteger(minutes) || hours < 0 || hours > 24 || minutes < 0 || minutes > 59 || hours * 60 + minutes > 1440) throw new Error('Use whole hours and 0–59 minutes, up to 24 hours total.');
    return hours * 60 + minutes;
  }
  const paths = {
    supplement:'m8 5 7 7m-9 7a5 5 0 0 1 0-7l6-6a5 5 0 0 1 7 7l-6 6a5 5 0 0 1-7 0Z', check:'m5 12 4 4L19 6', chevron:'m9 5 7 7-7 7', back:'m15 5-7 7 7 7', plus:'M12 5v14M5 12h14', close:'m6 6 12 12M18 6 6 18',
    settings:'M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1 1-3ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8',
    today:'M8 3v4m8-4v4M4 10h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1M8 15l2 2 5-5',
    history:'M4 4v6h6M5 9a8 8 0 1 1-1 6m8-8v5l3 2', trends:'M4 4v16h16M7 15l4-5 4 2 5-7',
    weight:'M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2M8 9a4 4 0 0 1 8 0m-4 0 2-3',
    moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11', lift:'M5 7v10M2 9v6M19 7v10m3-8v6M5 12h14',
    cardio:'M3 12h4l3-7 4 14 3-7h4', sport:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M4 7l16 10M7 4l10 16M3 12h18',
    leaf:'M20 4C8 2 3 7 5 15c5 7 15 2 15-11ZM4 20 15 9', food:'M4 3v6a3 3 0 0 0 6 0V3M7 3v18M18 3v18m0-18c-4 3-4 8 0 8',
    fruit:'M12 6c-5-4-11 2-7 10 3 6 5 3 7 3s4 3 7-3c4-8-2-14-7-10Zm0 0c0-4 3-4 5-4',
    drink:'M6 4h12l-2 11H8L6 4Zm6 11v5m-4 0h8', calendar:'M7 3v4m10-4v4M4 10h16M4 5h16v15H4V5',
    export:'M12 3v12m-4-8 4-4 4 4M5 14v6h14v-6', edit:'m4 16-1 5 5-1L20 8l-4-4L4 16Zm9-9 4 4', cloud:'M6 18a5 5 0 0 1-1-10 7 7 0 0 1 13 0 5 5 0 0 1 0 10', clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18m0 4v5l3 2'
  };
  function icon(name, extra='') { return `<svg class="icon ${extra}" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name] || paths.check}"/></svg>`; }
  // Decorative emoji always accompany a readable label; assistive technology skips them.
  const sectionEmojis = {
    today:'☀️', trends:'📈', history:'🗓️', settings:'⚙️', weight:'⚖️', sleep:'🌙',
    steps:'👟', exercise:'💪', food:'🥗', water:'💧', alcohol:'🍺', fasting:'⏱️',
    supplements:'🥤', sleepAids:'🌙', erin:'❤️', notes:'📝', zyn:'📋', fruit:'🍎', veggie:'🥦',
    snacks:'🍿', eatingOut:'🍽️', consistency:'🌱', outlook:'🔭', patterns:'🔎',
    health:'❤️', connection:'🔗', security:'🔐', data:'🗂️', goals:'🎯', finish:'✅'
  };
  function emoji(key, extra='') { return `<span class="section-emoji ${extra}${key==='weight'?' scale-icon':''}" aria-hidden="true">${key==='weight'?icon('weight'):sectionEmojis[key] || sectionEmojis.notes}</span>`; }
  function sectionTitle(label, key, level=2) { return `<h${level} class="section-title">${emoji(key)}<span>${label}</span></h${level}>`; }
  function logGroup(id, title, subtitle, content) {
    return `<section class="log-group" id="log-${id}" aria-labelledby="log-${id}-title"><div class="log-group-heading"><span class="log-step" aria-hidden="true">${{body:1,nutrition:2,context:3}[id]}</span><div><h2 id="log-${id}-title" tabindex="-1">${title}</h2><p class="tiny">${subtitle}</p></div></div><div class="log-group-body">${content}</div></section>`;
  }
  const state = { settings: C.clone(C.DEFAULTS), days: [], selected: '', today: '', tab: 'today', historyMonth: '', historyView: 'calendar', loaded: false, workoutsReady:false, queue: [], busy: false, failure: null, lastSaved: false, spreadsheetUrl: '', import: null };
  const preview = document.body.dataset.mode === 'preview';
  const pages = document.body.dataset.mode === 'pages';
  const previewKey = 'daily-health-preview-v1';
  let connectionGeneration=0;
  let privacyLocked=false, resumeDialog=false, authenticationBusy=false;
  let snapshotOnly=false,snapshotSavedAt=0,snapshotFailed=false,loadingLog=null;
  let previewHealthConnection={revision:0,paired:false,sleep:false,steps:false,exercise:false,exerciseSupport:1,endpoint:'https://example.invalid/daily-health-sync',results:{}};
  let toastTimer;
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'save-' + Date.now() + '-' + Math.random().toString(36).slice(2));
  const readPreview = () => { try {
    const data = JSON.parse(localStorage.getItem(previewKey)) || { settings: C.clone(C.DEFAULTS), days: [], goals: [], forecasts: [] };
    data.days = data.days.map(day => ({ ...C.blankDay(day.date), ...day }));
    return data;
  } catch { return { settings: C.clone(C.DEFAULTS), days: [], goals: [], forecasts: [] }; } };
  function storePreview(data) { localStorage.setItem(previewKey, JSON.stringify(data)); }
  async function previewApi(method, request) {
    const data = readPreview(), today = C.today(data.settings.timezone);
    if (method === 'getHealthSyncStatus') return C.clone(previewHealthConnection);
    if (['createHealthSyncKey','saveHealthSyncPreferences','revokeHealthSyncKey'].includes(method)) {
      if(request.baseRevision!==previewHealthConnection.revision)throw new Error('Sync settings changed. Refresh and try again.');
      previewHealthConnection.revision++;
      if(method==='revokeHealthSyncKey')Object.assign(previewHealthConnection,{paired:false,sleep:false,steps:false,exercise:false});
      else Object.assign(previewHealthConnection,{sleep:request.sleep,steps:request.steps,exercise:request.exercise ?? previewHealthConnection.exercise,...(method==='createHealthSyncKey'?{paired:true}:{})});
      return {...C.clone(previewHealthConnection),...(method==='createHealthSyncKey'?{key:'preview-only-key-not-valid-for-a-real-sheet'}:{})};
    }
    if (method === 'getBootstrap') return { ...data, today, mode: 'preview', capabilities:{workouts:1}, spreadsheetUrl: '' };
    if (method === 'saveDay') {
      const index = data.days.findIndex(d => d.date === request.date), old = index < 0 ? C.blankDay(request.date) : data.days[index];
      if (old.mutationId === request.mutationId) return { ok: true, day: old };
      if (old.revision !== request.baseRevision) return { ok: false, conflict: true, day: old };
      const day = C.applyPatch(old, request.patch, data.settings, today, request.action);
      Object.assign(day, { revision: old.revision + 1, mutationId: request.mutationId, updatedAt: new Date().toISOString(), createdAt: old.createdAt || new Date().toISOString() });
      if (index < 0) data.days.push(day); else data.days[index] = day;
      storePreview(data); return { ok: true, day };
    }
    if (method === 'saveSettings') {
      if (data.settings.revision !== request.baseRevision) return { ok: false, conflict: true, settings: data.settings };
      data.settings = C.validateSettings({...request.settings,displayName:Object.hasOwn(request.settings,'displayName')?request.settings.displayName:data.settings.displayName ?? C.DEFAULTS.displayName,customActivities:request.settings.customActivities ?? data.settings.customActivities ?? C.DEFAULTS.customActivities}); data.settings.revision++;
      data.goals.push([today, JSON.stringify(data.settings)]); storePreview(data);
      return { ok: true, settings: data.settings, today: C.today(data.settings.timezone) };
    }
    if (method === 'deleteDay') {
      const old = data.days.find(d => d.date === request.date);
      if (old && old.revision !== request.baseRevision) return { ok: false, conflict: true, day: old };
      data.days = data.days.filter(d => d.date !== request.date); storePreview(data); return { ok: true };
    }
    if (method === 'exportData') return { ...data, schemaVersion: C.VERSION, exportedAt: new Date().toISOString() };
    if (method === 'importData') {
      const imported = C.validateImport(request.data, today), empty = data.days.length === 0;
      const existing = new Set(data.days.map(d => d.date)), added = imported.days.filter(d => !existing.has(d.date));
      data.days.push(...added.map(d => ({ ...d, revision: 1, mutationId: uid() })));
      if (empty) { data.settings = imported.settings; data.goals = request.data.goals || []; data.forecasts = request.data.forecasts || []; }
      storePreview(data); return { added: added.length, skipped: imported.days.length - added.length };
    }
    if (method === 'recordForecast') return { ok: true };
    throw new Error('Unknown preview action.');
  }
  function api(method, request) {
    if(privacyLocked){const error=new Error('Your log is locked. Unlock to continue.');error.signIn=true;return Promise.reject(error);}
    if(snapshotOnly&&method!=='getBootstrap')return Promise.reject(new Error('Wait for your latest log before making changes.'));
    if (!navigator.onLine) return Promise.reject(new Error('You are offline. Reconnect, then retry your save.'));
    if (preview) return previewApi(method, request);
    // The hosted UI can update before Google's two deployments. Keep existing settings editable.
    if(method==='saveSettings' && !state.workoutsReady && request?.settings){request=C.clone(request);delete request.settings.customActivities;}
    if (pages) return HealthConnection.call(method, request);
    if (!(window.google && google.script && google.script.run)) return Promise.reject(new Error('Open the deployed Google Apps Script app to connect to your Sheet.'));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('The save could not be confirmed. Retry to check it safely.')), 30000);
      const runner = google.script.run.withSuccessHandler(result => { clearTimeout(timer); resolve(result); }).withFailureHandler(error => { clearTimeout(timer); reject(new Error(error.message || 'Could not connect to Google.')); });
      runner[method](request);
    });
  }
  function showConnection(message) {
    document.body.classList.add('connection-locked');
    $('connection-message').textContent = message || (HealthConnection.ready()
      ? 'Connect with the Google account that owns your log.'
      : 'Your Google connection is being set up. Check back shortly.');
    $('connect-google').disabled = !HealthConnection.ready();
    $('connect-google').textContent = HealthConnection.rememberedUntil() ? 'Try again' : 'Connect Google';
    const protectedDevice=HealthConnection.passkeyEnabled();
    $('unlock-passkey').hidden=!HealthConnection.supportsPasskey();
    $('unlock-passkey').disabled=false;
    $('remember-device').closest('label').hidden=false;
    $('connection-help').textContent=protectedDevice?'Keep Remember this device checked to skip sign-in when you return.':'Set up Face ID / passkey in Settings after connecting Google.';
  }
  async function connectGoogle(button) {
    button.disabled = true;authenticationBusy=true;
    try {
      if(button.id==='connect-google'&&HealthConnection.rememberedUntil()){await load();return;}
      const connection=await HealthConnection.connect({remember:button.id!=='connect-google'||$('remember-device')?.checked!==false});
      if(privacyLocked)await resumePrivatePage();
      else if (!state.loaded) await load();
      else { toast('Google connected. You can retry your save.'); render(); }
      if(connection.warning)toast(connection.warning);
    } catch (error) {
      if (!state.loaded) showConnection(error.message);
      else toast(error.message);
    } finally { button.disabled = false;authenticationBusy=false; }
  }
  function lockPrivatePage() {
    if(!pages||!state.loaded||privacyLocked||authenticationBusy||HealthConnection.passkeyBusy()||!HealthConnection.passkeyEnabled())return;
    privacyLocked=true;resumeDialog=$('editor').open;
    HealthConnection.lock();
    if(resumeDialog)$('editor').close();
    $('toast').hidden=true;
    showConnection('Your log is locked. Unlock to continue. Pending changes stay here until you close this page.');
  }
  async function resumePrivatePage() {
    privacyLocked=false;
    if(!state.loaded){await load();return;}
    document.body.classList.remove('connection-locked');render();
    if(resumeDialog&&$('dialog-content').childNodes.length){$('editor').showModal();resumeDialog=false;}
    if(state.failure?.signIn)state.failure=null;
    if(state.queue.length)pump();
  }
  async function unlockWithPasskey() {
    const button=$('unlock-passkey');button.disabled=true;authenticationBusy=true;
    $('connect-google').disabled=true;$('connection-message').textContent='Confirm your passkey on your device…';
    try{const connection=await HealthConnection.unlockPasskey({remember:$('remember-device').checked});await resumePrivatePage();if(connection.warning)toast(connection.warning);}
    catch(error){showConnection(error.message);}
    finally{authenticationBusy=false;button.disabled=false;$('connect-google').disabled=false;}
  }
  function setupPasskey() {
    if(state.queue.length||state.busy||healthBusy){toast('Finish your pending save first.');return;}
    openDialog(dialogHead('Set up Face ID / passkey')+'<p>Confirm your Google account, then create a passkey on this device. On iPhone, Face ID or your device passcode unlocks your log. Choose Remember this device when unlocking to stay signed in for 90 days. Use Lock now or Log out to end access sooner.</p><p id="passkey-error" class="tiny danger" role="alert"></p><div class="dialog-actions"><button class="primary" id="prepare-passkey">Confirm with Google</button><button class="primary" id="create-passkey" hidden>Create passkey</button></div>');
    $('prepare-passkey').onclick=async e=>{
      e.currentTarget.disabled=true;authenticationBusy=true;
      try{await HealthConnection.preparePasskey();$('prepare-passkey').hidden=true;$('create-passkey').hidden=false;}
      catch(error){$('passkey-error').textContent=error.message;$('prepare-passkey').disabled=false;}
      finally{authenticationBusy=false;}
    };
    $('create-passkey').onclick=async e=>{
      e.currentTarget.disabled=true;authenticationBusy=true;
      try{await HealthConnection.createPasskey();clearSignedInPage('Passkey ready. Unlock with Face ID / passkey to open your log.');}
      catch(error){$('passkey-error').textContent=error.message;$('create-passkey').hidden=true;$('prepare-passkey').hidden=false;$('prepare-passkey').disabled=false;}
      finally{authenticationBusy=false;}
    };
  }
  function removePasskeys() {
    if(state.queue.length||state.busy||healthBusy){toast('Finish your pending save first.');return;}
    openDialog(dialogHead('Remove all passkeys?')+'<p>This revokes every Daily Health passkey and its active visits. Connect Google to access your log afterward. You can also delete the old passkey from your device’s Passwords app.</p><p id="passkey-error" class="tiny danger" role="alert"></p><div class="dialog-actions"><button class="primary" id="remove-passkeys-confirm">Confirm with Google</button></div>');
    $('remove-passkeys-confirm').onclick=async e=>{
      e.currentTarget.disabled=true;authenticationBusy=true;
      try{await HealthConnection.removePasskeys();clearSignedInPage('Passkeys removed. Connect Google to continue.');}
      catch(error){$('passkey-error').textContent=error.message;$('remove-passkeys-confirm').disabled=false;}
      finally{authenticationBusy=false;}
    };
  }
  async function logOut() {
    if(!pages||!state.loaded)return;
    if(state.queue.length||state.busy||healthBusy){toast('Finish saving your pending changes before logging out.');return;}
    const pending=HealthConnection.disconnect();clearSignedInPage('Logged out of Daily Health. Connect Google to open your log.');
    const result=await pending;
    if(!result.revoked&&!state.loaded)showConnection('Logged out here. Remote logout could not be confirmed. Connect again when online, then use Log out all devices.');
  }
  function clearSignedInPage(message) {
    $('log-out').hidden=true;
    snapshotOnly=false;snapshotSavedAt=0;snapshotFailed=false;loadingLog=null;updateStartupStatus();
    connectionGeneration++;privacyLocked=false;resumeDialog=false;
    Object.assign(state,{settings:C.clone(C.DEFAULTS),days:[],selected:'',today:'',tab:'today',historyMonth:'',historyView:'calendar',loaded:false,queue:[],busy:false,failure:null,lastSaved:false,spreadsheetUrl:'',import:null});
    healthReview=null;healthConnection=null;$('main').replaceChildren();$('editor').close();$('dialog-content').replaceChildren();$('import-file').value='';$('toast').hidden=true;
    showConnection(message||'Signed out of Daily Health. Connect Google to open your log.');
  }
  function savedDay(date) { return state.days.find(d => d.date === date) || C.blankDay(date); }
  function visibleDay(date=state.selected) {
    let day = C.clone(savedDay(date));
    state.queue.filter(q => q.date === date).forEach(q => { day = C.applyPatch(day, q.patch, state.settings, state.today, q.action); });
    return day;
  }
  function putDay(day) { const index = state.days.findIndex(d => d.date === day.date); if (index < 0) state.days.push(day); else state.days[index] = day; }
  function toast(message, undo) {
    clearTimeout(toastTimer); $('toast').innerHTML = escape(message) + (undo ? '<button id="undo-action">Undo</button>' : ''); $('toast').hidden = false;
    if (undo) $('undo-action').onclick = () => { undo(); $('toast').hidden = true; };
    toastTimer = setTimeout(() => $('toast').hidden = true, undo ? 7000 : 4000);
  }
  function queueSave(patch, action) {
    if(snapshotOnly){toast('Wait for your latest log before making changes.');return;}
    if (state.failure) { toast('Retry your pending save first.'); return; }
    if (!navigator.onLine) { toast('Connect to the internet to save an entry.'); return; }
    const old = visibleDay();
    try { C.applyPatch(old, patch, state.settings, state.today, action); } catch (error) { toast(error.message); return; }
    const task = { date: state.selected, patch, action, mutationId: uid() };
    state.queue.push(task); render(); pump();
    if (!action && !Object.hasOwn(patch,'workoutLog')) {
      const before = Object.fromEntries(Object.keys(patch).map(k => [k, old[k]]));
      toast('Entry updated', () => { if (state.selected === task.date) queueSave(before); });
    }
  }
  async function pump() {
    if (privacyLocked || state.busy || state.failure || !state.queue.length) return;
    state.busy = true;
    const generation=connectionGeneration;
    while (state.queue.length && !state.failure && !privacyLocked) {
      const task = state.queue[0];
      if (!task.request) task.request = { ...task, baseRevision: savedDay(task.date).revision };
      try {
        const result = await api('saveDay', task.request);
        if(generation!==connectionGeneration)return;
        if (result.conflict) {
          putDay(result.day); state.queue = [];
          state.failure = { retryable: false, message: 'This day changed in another window. The latest entry is shown. Review it and make your change again.' };
        } else { putDay(result.day); state.queue.shift(); state.lastSaved = true; }
      } catch (error) { if(generation!==connectionGeneration)return;state.failure = { retryable: true, message: error.message, signIn: error.signIn }; }
      render();
    }
    state.busy = false; render();
  }
  function safeNavigate(fn) { if(snapshotOnly)return; if (state.queue.length || state.busy || healthBusy) { toast('Let your pending entry finish saving first.'); return; } fn(); render(); window.scrollTo({ top: 0, behavior: 'instant' }); }
  function longDate(date, options={month:'long',day:'numeric'}) { return new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', { ...options, timeZone:'UTC' }); }
  function heading(title, subtitle) {
    const saving = state.queue.length > 0;
    const greeting = state.tab==='today' && state.settings.displayName ? '<p class="personal-greeting">Hi, '+escape(state.settings.displayName)+' <span aria-hidden="true">👋</span></p>' : '';
    return `<div class="page-heading"><div>${greeting}<h1>${emoji(({today:'today',trends:'trends',history:'history',settings:'settings',health:'health'})[state.tab], 'page-emoji')}<span>${title}</span></h1><p class="subtitle">${subtitle}</p></div><div class="save-state ${state.failure?'error':''}" role="status">${state.failure||saving||state.lastSaved?icon(state.failure?'clock':saving?'cloud':'check'):''}${state.failure?'Not saved':saving?'Saving…':state.lastSaved?'Saved':''}</div></div>`;
  }
  const habitEmojis = {fruit:'🍎',veggie:'🥦',protein:'🍗',chipsPretzels:'🥨',sweets:'🍪',ateOut:'🍽️',beer:'🍺',margarita:'🍹',proteinShake:'🥤',collagen:'🧬',creatine:'💪',melatonin:'🌙',gummy:'🍬',nyquil:'💤'};
  function chip(key, label, glyph, day) {
    const symbol=habitEmojis[key];
    return `<button type="button" id="habit-${key}" class="chip ${symbol?'habit-tile':''}" data-habit="${key}" aria-pressed="${day[key]===true}">${icon('check','check')}${symbol?'<span class="choice-icon" aria-hidden="true">'+symbol+'</span>':glyph?icon(glyph,'habit-icon'):''}<span>${label}</span></button>`;
  }
  function releaseFooter() { return `<footer class="app-release" aria-label="App version and update date"><span>Daily Health · Version ${APP_RELEASE.version}</span><span>Updated <time datetime="${APP_RELEASE.date}">${longDate(APP_RELEASE.date,{month:'short',day:'numeric',year:'numeric'})}</time></span></footer>`; }
  const waterLabels = { '0':'0', under50:'<50', '50to100':'50–100', over100:'>100' };
  const ratingLabels = { great:'Great', average:'Average', poor:'Poor' };
  const patternLabels = { sleep:'Sleep', steps:'Watch steps', fasting:'Fasting', alcohol:'Alcohol', water:'Water', quality:'Overall eating', fruit:'Fruit', veggie:'Veggie', protein:'Protein', chipsPretzels:'Chips/Pretzels', sweets:'Sweets', ateOut:'Eating out', zyn:'Zyn' };
  const patternState = { direction:'before', factor:'sleep' };
  const healthPreferencesKey = 'daily-health-sync-directions-v1';
  let healthPreferences = { sleep:true, steps:true, weight:true, exercise:false };
  try { const saved=JSON.parse(localStorage.getItem(healthPreferencesKey)||'null'); if(saved) for(const key of ['sleep','steps','weight','exercise']) if(typeof saved[key]==='boolean')healthPreferences[key]=saved[key]; } catch {}
  let healthBusy=false, healthReview=null, healthConnection=null, healthConnectionError='', healthStatusBusy=false;
  async function refreshHealthConnection() {
    if(healthStatusBusy||healthBusy||state.busy||state.queue.length)return;
    healthStatusBusy=true;healthConnectionError='';if(state.tab==='health')render();
    const generation=connectionGeneration;
    try {
      const [connection,latest]=await Promise.all([api('getHealthSyncStatus'),api('getBootstrap')]);
      if(generation!==connectionGeneration)return;
      healthConnection=connection;state.workoutsReady=latest.capabilities?.workouts===1;state.days=latest.days;state.settings=latest.settings;state.today=latest.today;
      if(healthConnection.paired) {healthPreferences.sleep=healthConnection.sleep;healthPreferences.steps=healthConnection.steps;healthPreferences.exercise=healthConnection.exercise===true;}
    } catch(error) {healthConnectionError=error.message;}
    finally {healthStatusBusy=false;if(state.tab==='health')render();}
  }
  function healthConnectionCard() {
    const connection=healthConnection,paired=connection?.paired;
    const status=paired?'Ready for your iPhone automation':'Connect your iPhone once';
    return `<section class="card settings-card">${sectionTitle('Automatic imports','connection')}<p class="settings-intro">Your iPhone can send sleep, Watch steps, and enabled exercise samples when you open Messages. After the one-time setup, there is no paste or daily sync button.</p><p><strong>${status}</strong></p>${['sleep','steps',...(connection?.exerciseSupport===1?['exercise']:[])].map(kind=>{
      const result=connection?.results?.[kind];
      return `<div class="settings-row"><span>${kind==='sleep'?'Sleep':kind==='exercise'?'Exercise minutes':'Watch steps'}</span><span>${result?`${result.ok?'Received':'Needs attention'} · ${escape(new Date(result.at).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))}`:'Not received yet'}</span></div>${result&&!result.ok?`<p class="tiny danger">${escape(result.message)}</p>`:''}${result?.ok&&result.sourceMode==='unavailable'?'<p class="tiny">Sleep stages received; Shortcuts did not provide a device name.</p>':''}${result?.protected?'<p class="tiny">Manually entered values were kept.</p>':''}`;
    }).join('')}<p class="tiny">A connection key alone does not install the automation. First complete the iPhone steps and check for a received time here. Apple Health may be unavailable while the phone is locked.</p><p class="tiny danger" role="status">${escape(healthConnectionError)}</p><div class="health-actions"><button class="primary health-action" id="health-pair" ${!connection?.endpoint||healthStatusBusy?'disabled':''}>${paired?'Replace connection key':'Connect iPhone'}</button><button class="secondary health-action" id="health-sync-refresh" ${healthStatusBusy?'disabled':''}>${healthStatusBusy?'Checking…':'Refresh status'}</button></div>${paired?'<button class="text-button danger" id="health-revoke">Disconnect automatic imports</button>':''}${preview?'<p class="tiny">Preview only: these connection details cannot access a real Sheet.</p>':!connection?.endpoint&&!healthStatusBusy&&!healthConnectionError?'<p class="tiny">The automatic connection is being prepared.</p>':''}<a class="health-guide-link" href="https://health.theaubuchonfamily.com/apple-health-setup.html#automatic" target="_blank" rel="noopener">One-time iPhone setup ${icon('chevron')}</a></section>`;
  }
  async function pairHealthPhone() {
    if(healthBusy||!healthConnection?.endpoint)return;
    openDialog(dialogHead(healthConnection.paired?'Replace iPhone connection?':'Connect your iPhone')+`<p>This key lets your iPhone send sleep, Watch steps, and enabled exercise samples to your private log. It cannot read your log or change your weight or food entries. ${healthConnection.paired?'Replacing it stops the old key immediately; update every connected Shortcut with the new key.':''}</p><p class="tiny">Keep the key private. You can disconnect it from this page at any time.</p><p id="health-pair-error" class="tiny danger" role="alert"></p><button class="primary" id="health-create-key">Create connection key</button>`);
    $('health-create-key').onclick=async()=>{
      healthBusy=true;$('health-create-key').disabled=true;$('close-dialog').disabled=true;
      try {
        const result=await api('createHealthSyncKey',{baseRevision:healthConnection.revision,sleep:healthPreferences.sleep,steps:healthPreferences.steps,...(healthConnection.exerciseSupport===1?{exercise:healthPreferences.exercise}:{})});
        const {key,...connection}=result;healthConnection=connection;
        openDialog(dialogHead('Add this to your iPhone')+`<p>Copy these into the last steps of your Daily Health Shortcuts. The key is shown only here and is cleared when you close this window.</p><label for="health-sync-url">Connection address</label><input id="health-sync-url" type="text" readonly autocomplete="off" value="${escape(connection.endpoint)}"><button class="secondary" id="health-copy-url">Copy address</button><label for="health-sync-key">Private connection key</label><input id="health-sync-key" type="password" readonly autocomplete="off" value="${escape(key)}"><button class="secondary" id="health-copy-key">Copy key</button><p class="tiny" id="health-copy-status" role="status"></p><a class="health-guide-link" href="https://health.theaubuchonfamily.com/apple-health-setup.html#automatic" target="_blank" rel="noopener">Finish iPhone setup ${icon('chevron')}</a><p class="tiny">In the request use <strong>kind: sleep</strong> for Sleep or <strong>kind: steps</strong> for Steps, or <strong>kind: exercise</strong> for workout timing. Leave the key out of the address.</p>`);
        for(const [button,id] of [['health-copy-url','health-sync-url'],['health-copy-key','health-sync-key']]) $(button).onclick=async()=>{
          try {await navigator.clipboard.writeText($(id).value);$('health-copy-status').textContent='Copied. Paste it into your Shortcut.';}
          catch {$(id).type='text';$(id).focus();$(id).select();$('health-copy-status').textContent='Touch and hold the selected value, then choose Copy.';}
        };
        render();
      }catch(error){$('health-pair-error').textContent=error.message;$('health-create-key').disabled=false;}
      finally{healthBusy=false;$('close-dialog').disabled=false;render();}
    };
  }
  function disconnectHealthPhone() {
    if(healthBusy||!healthConnection?.paired)return;
    openDialog(dialogHead('Disconnect automatic imports?')+'<p>Your current iPhone key will stop working. Your saved entries will stay in your log.</p><p id="health-pair-error" class="tiny danger" role="alert"></p><button class="primary" id="health-revoke-confirm">Disconnect</button>');
    $('health-revoke-confirm').onclick=async()=>{
      healthBusy=true;$('health-revoke-confirm').disabled=true;$('close-dialog').disabled=true;
      try{healthConnection=await api('revokeHealthSyncKey',{baseRevision:healthConnection.revision});healthPreferences.sleep=false;healthPreferences.steps=false;healthPreferences.exercise=false;$('editor').close();render();toast('Automatic imports disconnected');}
      catch(error){$('health-pair-error').textContent=error.message;$('health-revoke-confirm').disabled=false;}
      finally{healthBusy=false;$('close-dialog').disabled=false;render();}
    };
  }
  async function changeHealthDirection(input) {
    if(healthBusy||healthStatusBusy)return;
    const key=input.dataset.healthDirection,next=input.value==='on',previous=healthPreferences[key];
    if(key!=='weight'&&!healthConnection&&!preview){toast('Refresh sync status before changing this direction.');render();return;}
    healthBusy=true;input.disabled=true;
    try{
      if(key!=='weight'&&healthConnection?.paired){healthConnection=await api('saveHealthSyncPreferences',{baseRevision:healthConnection.revision,sleep:key==='sleep'?next:healthPreferences.sleep,steps:key==='steps'?next:healthPreferences.steps,...(healthConnection.exerciseSupport===1?{exercise:key==='exercise'?next:healthPreferences.exercise}:{})});}
      healthPreferences[key]=next;
      try{localStorage.setItem(healthPreferencesKey,JSON.stringify(healthPreferences));}catch{}
    }catch(error){healthPreferences[key]=previous;toast(error.message);}
    finally{healthBusy=false;render();}
  }
  function renderAppleHealth() {
    const directions=[...(healthConnection?.exerciseSupport===1?[['exercise','Exercise minutes','iPhone Shortcuts → Daily Health']]:[]),['sleep','Sleep','Apple Health → Daily Health'],['steps','Watch steps','Apple Health → Daily Health'],['weight','Weight','Daily Health → Apple Health']];
    return heading('Apple Health','Connected to your routine')+healthConnectionCard()+`<section class="card settings-card">${sectionTitle('Your directions','settings')}<p class="settings-intro">When connected, turning a direction off also stops its incoming automatic imports. Weight uses your iPhone Shortcut when you choose to send a saved reading.</p>${directions.map(([key,label,direction])=>`<div class="field"><label for="health-direction-${key}">${label}</label><select id="health-direction-${key}" data-health-direction="${key}" ${healthBusy||healthStatusBusy?'disabled':''}><option value="on" ${healthPreferences[key]?'selected':''}>${direction}</option><option value="off" ${healthPreferences[key]?'':'selected'}>Off</option></select></div>`).join('')}<p class="tiny">Automatic imports preserve manual entries and corrections. Exercise samples suggest timing and exercise minutes; they do not verify workout duration. Your daily workout grade stays optional.</p></section><section class="card settings-card">${sectionTitle('Exercise samples','exercise')}<p class="settings-intro">Keep recording workouts in JEFIT. Add Exercise Minutes to your existing iPhone collection routine, then choose Lift, Cardio, or Sports here. No additional app is needed.</p><p class="tiny">Exercise minutes can include activity outside workouts and can be shorter than lifting or golf. Suggested windows stay separate from actual durations; you choose which workout they belong to.</p><a class="health-guide-link" href="${preview?'/':'https://health.theaubuchonfamily.com/'}apple-health-setup.html#workouts" target="_blank" rel="noopener">Add exercise samples ${icon('chevron')}</a></section>
    <details class="health-manual"><summary>${emoji('data')} Manual import backup</summary><section class="card settings-card">${sectionTitle('Bring in sleep','sleep')}<p class="settings-intro">Run Daily Health Sleep on your iPhone, then return here and paste its result. Review each night before saving.</p><div class="health-actions"><a class="secondary health-action ${healthPreferences.sleep?'':'disabled-link'}" ${healthPreferences.sleep?`href="${AppleHealthBridge.shortcutUrl('Daily Health Sleep')}"`:'aria-disabled="true"'}>Run sleep Shortcut</a><button class="primary health-action" id="health-import-sleep" ${healthPreferences.sleep?'':'disabled'}>Paste sleep</button></div><p class="tiny">Sleep is stored in your private Sheet. Existing entries are only replaced if you select them in the review.</p></section>
    <section class="card settings-card">${sectionTitle('Bring in Watch steps','steps')}<p class="settings-intro">Run Daily Health Steps, then paste its result. Watch counts may differ from Apple Health’s combined total. Import after the day ends for a complete day.</p><div class="health-actions"><a class="secondary health-action ${healthPreferences.steps?'':'disabled-link'}" ${healthPreferences.steps?`href="${AppleHealthBridge.shortcutUrl('Daily Health Steps')}"`:'aria-disabled="true"'}>Run steps Shortcut</a><button class="primary health-action" id="health-import-steps" ${healthPreferences.steps?'':'disabled'}>Paste steps</button></div></section>
    </details><section class="card settings-card">${sectionTitle('Send a saved weight','weight')}<p class="settings-intro">Choose a day with a saved home-scale weight. Your iPhone Shortcut checks for an existing weight that day before adding one.</p><div class="field"><label for="health-weight-date">Weight date</label><input id="health-weight-date" type="date" max="${state.today}" value="${state.selected}"></div><button class="primary health-action" id="health-export-weight" ${healthPreferences.weight?'':'disabled'}>Review weight to send</button><p class="tiny">Apple Health confirms the save in Shortcuts. Sending a weight does not change your Daily Health log.</p></section><button class="text-button" id="health-back-settings">Back to Settings</button>`;
  }
  function openSleepImport(kind='sleep') {
    if(!healthPreferences[kind])return;
    const label=kind==='steps'?'Steps':'Sleep',field=kind==='steps'?'steps':'sleepMinutes';
    openDialog(dialogHead('Import '+label.toLowerCase())+`<p class="settings-intro">Paste the result from Daily Health ${label}. Nothing is saved until you review it.</p><label class="sr-only" for="health-sleep-text">${label} Shortcut result</label><textarea id="health-sleep-text" class="health-paste" rows="7" placeholder="Paste your result here" spellcheck="false" autocomplete="off"></textarea><p id="health-error" class="tiny danger" role="alert"></p><div class="dialog-actions"><button class="secondary" id="health-read-clipboard">Paste from clipboard</button><button class="primary" id="health-review-sleep">Review days</button></div>`);
    $('health-read-clipboard').onclick=async()=>{try{$('health-sleep-text').value=await navigator.clipboard.readText();}catch{$('health-error').textContent='Touch and hold the text box, then choose Paste.';}};
    $('health-review-sleep').onclick=async()=>{
      const button=$('health-review-sleep'),text=$('health-sleep-text').value;button.disabled=true;healthBusy=true;$('close-dialog').disabled=true;
      try {
        const latest=await api('getBootstrap');state.settings=C.validateSettings(latest.settings);state.days=latest.days.map(d=>({...C.blankDay(d.date),...d}));state.today=latest.today;
        const imported=(kind==='steps'?AppleHealthBridge.parseSteps:AppleHealthBridge.parseSleep)(text,state.settings.timezone,state.today);
        if(!imported.days.length)throw new Error(kind==='steps'?'No Apple Watch step samples were found. Check the Shortcut’s Source and Health permissions.':'No time asleep was found. Check the Shortcut’s Health permissions and date range.');
        healthReview={kind,field,rows:AppleHealthBridge.samplePlan(imported.days,state.days,field),usedWatch:imported.usedWatch,tasks:null,done:0};
        showSleepReview();
      }catch(error){button.disabled=false;$('health-error').textContent=error.message;}finally{healthBusy=false;$('close-dialog').disabled=false;}
    };
  }
  function showSleepReview() {
    const review=healthReview,steps=review.kind==='steps',format=n=>steps?n.toLocaleString()+' steps':formatSleep(n);
    openDialog(dialogHead(steps?'Review Watch steps':'Review sleep')+`<p class="settings-intro">${steps?'Watch samples only; iPhone counts are excluded. Today’s count may be incomplete.':'Awake time is excluded and overlapping samples count once. Nights use the date the sleep session ended.'} ${review.usedWatch?'Using Apple Watch samples.':'No Apple Watch source label was found; check these totals carefully.'} Check the oldest day in case the date range cuts it short.</p><div class="health-review-list">${review.rows.map((row,i)=>`<label class="health-review-row"><input type="checkbox" data-health-row="${i}" ${row.selected?'checked':''} ${row.unchanged?'disabled':''}><span><strong>${longDate(row.date,{month:'short',day:'numeric'})}</strong><span>${format(row[review.field])}</span><small>${row.unchanged?'Already matches — no change':row.previous===null?'New entry':`Replace ${format(row.previous)} only if selected`}</small></span></label>`).join('')}</div><p id="health-import-status" class="tiny" role="status">Existing entries start unselected.</p><p id="health-error" class="tiny danger" role="alert"></p><button class="text-button" id="health-reconnect" hidden>Reconnect Google</button><div class="dialog-actions"><button class="secondary" id="health-cancel-review">Cancel</button><button class="primary" id="health-save-sleep">Save selected days</button></div>`);
    document.querySelectorAll('[data-health-row]').forEach(input=>input.onchange=()=>review.rows[Number(input.dataset.healthRow)].selected=input.checked);
    $('health-cancel-review').onclick=()=>{$('editor').close();healthReview=null;};
    $('health-reconnect').onclick=async()=>{authenticationBusy=true;try{await HealthConnection.connect();$('health-reconnect').hidden=true;$('health-error').textContent='Connected. Resume the import.';}catch(error){$('health-error').textContent=error.message;}finally{authenticationBusy=false;}};
    $('health-save-sleep').onclick=saveSleepImport;
  }
  async function saveSleepImport() {
    if(healthBusy||!healthReview||!healthPreferences[healthReview.kind])return;
    const review=healthReview;
    if(!review.tasks)review.tasks=review.rows.filter(row=>row.selected&&!row.unchanged).map(row=>({date:row.date,baseRevision:row.revision,mutationId:uid(),patch:{[review.field]:row[review.field]}}));
    if(!review.tasks.length){$('health-error').textContent='Select at least one changed day.';review.tasks=null;return;}
    healthBusy=true;
    ['health-save-sleep','health-cancel-review','close-dialog'].forEach(id=>$(id).disabled=true);
    document.querySelectorAll('[data-health-row]').forEach(input=>input.disabled=true);
    $('health-error').textContent='';
    try {
      while(review.done<review.tasks.length) {
        $('health-import-status').textContent=`Saving day ${review.done+1} of ${review.tasks.length}…`;
        const result=await api('saveDay',review.tasks[review.done]);
        if(result.conflict){putDay(result.day);review.conflict=true;throw new Error('A day changed elsewhere. Close this review and paste again to compare the latest entries. Completed saves are already in your log.');}
        if(!result.ok)throw new Error('The save was not confirmed. Resume to check it safely.');
        putDay(result.day);review.done++;
      }
      const count=review.done;healthReview=null;state.lastSaved=true;$('editor').close();render();toast(`${count} ${count===1?'day':'days'} saved`);
    } catch(error) {
      $('health-error').textContent=error.message;
      $('health-import-status').textContent=`${review.done} of ${review.tasks.length} days confirmed saved.`;
      $('health-save-sleep').textContent='Resume import';
      if(error.signIn&&pages)$('health-reconnect').hidden=false;
    } finally {
      healthBusy=false;
      if($('health-save-sleep')){
        $('health-save-sleep').disabled=!!review.conflict;
        $('health-cancel-review').disabled=false;$('close-dialog').disabled=false;
      }
    }
  }
  function reviewHealthWeight() {
    if(!healthPreferences.weight)return;
    try {
      const date=$('health-weight-date').value, day=savedDay(date);
      const payload=AppleHealthBridge.weightPayload(day,state.settings,state.today);
      openDialog(dialogHead('Send weight')+`<p>${longDate(date,{weekday:'short',month:'long',day:'numeric'})}</p><p class="trend-metric">${C.formatWeight(day.weightKg,state.settings.unit)} <span class="metric-unit">${state.settings.unit}</span></p><p class="settings-intro">Open your Daily Health Weight Shortcut to add this home-scale reading to Apple Health. It must check for an existing weight first. The entry uses noon in your log timezone, or the current time if noon has not passed.</p><a id="health-run-weight" class="primary health-action health-guide-link" href="${escape(AppleHealthBridge.shortcutUrl('Daily Health Weight',payload))}">Open iPhone Shortcut</a><p class="tiny">Not set up yet? Follow the weight steps in <a href="https://health.theaubuchonfamily.com/apple-health-setup.html#weight" target="_blank" rel="noopener">iPhone setup</a>. The save is confirmed by Shortcuts, not this page.</p>`);
    }catch(error){toast(error.message);}
  }
  function workoutRating(day) {
    if (!C.hasWorkout(day)) return '';
    return `<div class="workout-grade"><h4 id="workout-grade-title">Daily rating</h4><div class="rating-options" role="group" aria-labelledby="workout-grade-title">${C.WORKOUT_RATINGS.map(value=>`<button type="button" class="chip rating-choice" id="rating-${value}" data-rating="${value}" aria-pressed="${day.workoutRating===value}">${ratingLabels[value]}</button>`).join('')}</div></div>`;
  }
  function renderWorkoutPatterns() {
    const {direction,factor}=patternState, result=C.workoutPatterns(state.days,state.today,direction,factor);
    const before=direction==='before';
    const metric=before?'Average workout grade':factor==='sleep'?'Average sleep after workout':factor==='steps'?'Average steps after workout':factor==='fasting'?'Following days with fasting logged':factor==='water'?'Following days with 50+ oz water':factor==='quality'?'Following days rated Healthy':factor==='alcohol'?'Following days with alcohol':`Following days with ${patternLabels[factor]}`;
    const timing=before?(factor==='sleep'?'Uses the night ending on the workout date.':'Uses the calendar day before each workout.'):(factor==='sleep'?'Uses the night ending on the day after each workout.':'Uses the calendar day after each workout.');
    const groups=result.groups.map(g=>`<div class="pattern-row"><div><strong>${before?escape(g.key):ratingLabels[g.key]+' workouts'}</strong><span class="tiny">${g.count} matched ${g.count===1?'day':'days'}</span></div><div class="pattern-value">${result.ready&&g.count>=result.minimum?(before?`${g.mean.toFixed(1)}<small> / 3</small>`:factor==='sleep'?`${formatSleep(g.mean*60)}`:factor==='steps'?`${Math.round(g.mean).toLocaleString()}<small> steps</small>`:`${Math.round(g.mean)}<small>%</small>`):'<span class="tiny">Keep logging</span>'}</div></div>`).join('');
    return `<section class="card wide" id="workout-patterns"><div class="row">${sectionTitle('Workouts & habits','patterns')}<span class="tiny">Last 90 days</span></div><p class="outlook-note">${result.ratedCount} rated workout ${result.ratedCount===1?'day':'days'}. Explore what came before and what followed.</p><div class="pattern-directions" role="group" aria-label="Workout comparison timing">${['before','after'].map(value=>`<button class="chip" data-pattern-direction="${value}" aria-pressed="${direction===value}">${value==='before'?'Before workouts':'After workouts'}</button>`).join('')}</div><div class="field"><label for="pattern-factor">Compare with</label><select id="pattern-factor">${Object.entries(patternLabels).map(([key,label])=>`<option value="${key}" ${factor===key?'selected':''}>${label}</option>`).join('')}</select></div><h3>${escape(metric)}</h3><p class="tiny amount-help">${timing}</p>${groups||'<p class="outlook-note">Add workout grades and nearby habit entries to start a comparison.</p>'}<p class="outlook-note">${result.ready?'':`Comparisons appear with at least ${result.minimum} matched days in each of two groups. `}${before?'Grade scale: 1 = Poor, 2 = Average, 3 = Great. ':''}Missing entries are excluded. These are associations; other factors may matter.</p></section>`;
  }
  function renderErinPatterns() {
    const groups=C.erinPatterns(state.days,state.today);
    const value=metric=>metric.logged?`<strong>${Math.round(metric.count/metric.logged*100)}%</strong><span class="tiny">${metric.count} of ${metric.logged} logged</span>`:'<span class="tiny">No entries</span>';
    return `<section class="card wide" id="erin-patterns"><div class="row">${sectionTitle('Days with Erin','erin')}<span class="tiny">Last 90 days</span></div><p class="outlook-note">Compare days you spent together with days you marked No.</p><table class="erin-comparison"><thead><tr><th scope="col">Same-day log</th>${groups.map(g=>`<th scope="col"><span aria-hidden="true">${erinFace(g.withErin)}</span> ${g.withErin?'With Erin':'Without Erin'}<span class="tiny">${g.count} ${g.count===1?'day':'days'}</span></th>`).join('')}</tr></thead><tbody>${[['unhealthy','Unhealthy days'],['noWorkout','No workout']].map(([key,label])=>`<tr><th scope="row">${label}</th>${groups.map(g=>`<td>${value(g[key])}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="outlook-note">Blank Erin answers and missing outcomes are excluded. No workout counts only when exercise is marked complete. These patterns do not establish what caused a change.</p></section>`;
  }
  function erinFace(value) { return value === true ? '🥰' : value === false ? '😢' : ''; }
  function erinEntry(day, past) {
    const face = erinFace(day.erin);
    return `<section class="card erin-card"><div class="erin-heading">${sectionTitle('Erin','erin',3)}<span class="erin-status" ${face?`role="img" aria-label="${day.erin?'Day with Erin':'Day without Erin'}"`:'aria-hidden="true"'}>${face}</span></div><p class="settings-intro" id="erin-question">Did you spend time with Erin ${past?'that day':'today'}?</p><div class="chips equal" role="group" aria-labelledby="erin-question">${[true,false].map(value=>`<button type="button" class="chip" id="erin-${value?'yes':'no'}" data-erin="${value}" aria-pressed="${day.erin===value}"><span>${value?'YES':'NO'}</span></button>`).join('')}</div></section>`;
  }
  function amountButtons(key, values, day) {
    const water = key === 'waterOzRange';
    return `<div class="amount-options ${water?'water-options':''}" role="group" aria-label="${water?'Daily water in ounces':'Total alcoholic drinks for the day'}">${values.map(value => {
      const label = water ? waterLabels[value] : value.replace('-', '–');
      return `<button type="button" class="chip amount-choice" id="amount-${key}-${value}" data-amount="${key}" data-value="${value}" aria-pressed="${day[key]===value}" aria-label="${escape(label)} ${water?'ounces of water':'drinks'}"><span>${escape(label)}</span>${water?'<small>oz</small>':''}</button>`;
    }).join('')}</div>`;
  }
  function sleepAidsEntry(day) {
    return `<section class="card sleep-aids-card">${sectionTitle('Sleep Aids','sleepAids',3)}<div class="sleep-aid-options" role="group" aria-label="Sleep aids">${C.SLEEP_AIDS.map(key=>chip(key,C.SLEEP_AID_LABELS[key],null,day)).join('')}</div><p class="tiny" style="margin-top:13px">For the night of ${longDate(day.date,{month:'short',day:'numeric'})}. Logging the next morning? Choose the previous day.</p></section>`;
  }
  function progressDays() {
    const map = new Map(state.days.map(d => [d.date, d]));
    state.queue.forEach(q => map.set(q.date, visibleDay(q.date)));
    return [...map.values()];
  }
  function scoreNumber(value) { return value === null ? '—' : value.toLocaleString('en-US',{maximumFractionDigits:3}); }
  function scoreSteps(score) {
    if(!score.steps)return '';
    return '<div class="score-steps"><span>👟 Steps<strong>'+scoreNumber(score.steps.count)+'</strong></span><span>Step points<strong>'+scoreNumber(score.steps.points)+' / 10</strong></span></div>';
  }
  function scoreFormula(score) {
    if(!score.steps)return 'Original score · sleep, food and training count equally.';
    if(score.total===null)return score.steps.points===null?'Add your Apple Fitness step count to complete this score.':'Complete the remaining habits to see your final score.';
    return scoreNumber(score.baseTotal)+' × 0.90 + '+scoreNumber(score.steps.points)+' = '+scoreNumber(score.total)+' / 100';
  }
  function progressCard(date) {
    const score = P.score(progressDays(), date);
    return `<section class="card progress-card" aria-label="Daily Progress Score"><div class="progress-top"><div>${sectionTitle('Daily Progress','goals')}<p class="tiny">${score.steps?'Habits · 90 points + steps · 10 points':'Habits for weight & fitness · original score'}</p></div><div class="progress-number score-${P.band(score.total)}"><strong>${scoreNumber(score.total)}</strong><span>${score.total === null ? 'incomplete' : 'out of 100'}</span></div></div>${scoreSteps(score)}<div class="progress-domains">${[['sleep','Sleep'],['food','Food basics'],['training','7-day training']].map(([key,label])=>`<span>${label}<strong>${score.domains[key].value === null ? '—' : Math.round(score.domains[key].value) + '/100'}</strong></span>`).join('')}</div><p class="tiny score-formula">${scoreFormula(score)}</p><div class="progress-actions"><button class="text-button" data-score-date="${date}">See breakdown</button><button class="text-button" id="open-score-calendar">View calendar ${icon('chevron')}</button></div>${score.total === null ? `<p class="tiny">${score.ready} of ${score.areas} areas ready. Missing entries stay unscored.</p>` : '<p class="tiny">A habit guide, not a medical assessment.</p>'}</section>`;
  }
  function progressMethod() {
    return `<details class="score-method"><summary>How this score works</summary><p>Starting December 9, 2026, your final score is your original daily score × 0.90, plus 1 point per 1,000 steps, capped at 10 step points and 100 total points. Partial steps count: 7,500 earns 7.5 points. Earlier dates keep the original score. The original score is the rounded average of sleep duration, food basics, and seven-day training consistency. The weights and training targets are starting app rules, not a validated health or weight-loss formula.</p><p><strong>Sleep:</strong> 7 to under 9 hours earns 100; 9 to under 10 earns 90; 6 to under 7 earns 70; 5 to under 6 or 10+ earns 40; 4 to under 5 earns 20; under 4 earns 0. These bands adapt the <a href="https://www.ahajournals.org/doi/pdf/10.1161/CIR.0000000000001123" target="_blank" rel="noopener">American Heart Association’s sleep measure</a> to a single night. Sleep needs vary; this is not a sleep assessment or a reason to restrict sleep. This is not an AHA Life’s Essential 8 score.</p><p><strong>Food basics:</strong> fruit, vegetables, and protein each earn one third of this area when marked Yes. The checkboxes do not measure portions, calories, or overall diet quality. A protein shake has no separate bonus. <a href="https://www.niddk.nih.gov/health-information/weight-management/choosing-a-safe-successful-weight-loss-program" target="_blank" rel="noopener">NIDDK’s weight-management guidance</a> supports sustainable eating, activity, and tracking progress; it does not establish these points.</p><p><strong>Training:</strong> half comes from reaching 3 active days in the trailing 7 days; half from reaching 2 lifting days. Lifting also counts as activity. Each part stops at its target, so extra workouts do not earn extra points and rest days can still score well. These are fixed starting targets. The <a href="https://www.cdc.gov/physical-activity-basics/guidelines/adults.html" target="_blank" rel="noopener">adult activity guidelines</a> recommend 150 moderate-intensity minutes (or 75 vigorous minutes) and strength work on 2 days weekly. The app does not measure duration, intensity, or muscle groups, so it cannot confirm those guidelines are met.</p><p><strong>Missing information:</strong> an empty field is unknown, not No. A score appears only when the three habit areas are known and, from December 9 onward, the step count is known. Zero steps earns zero step points; a blank count keeps the final score pending. Finishing a day’s log confirms unselected habits as No. Each date uses the rules in effect for that date and only the seven training days ending on it.</p><p><strong>Your results:</strong> weight remains a separate trend. Steps count toward the score from December 9, 2026. The saved count is used automatically when available. Your current Shortcut imports Watch steps, which may differ from Apple Fitness’s combined total; tap Steps to enter the Fitness total if needed. Manual corrections are protected from later imports. Erin, alcohol, nicotine, fasting, supplements, and sleep aids do not change this score; that does not mean they have no health effects. Sleep duration belongs to the night ending on the selected date; Sleep Aids belong to the night starting on that date.</p><p>This score has not learned from your data and does not predict weight loss or fitness gains. Later, we can examine associations with your weight and training progress; those patterns would not prove cause and effect. Calendar colors simply group scores: 80–100, 50 to under 80, and under 50. They are not medical risk categories.</p></details>`;
  }
  function openProgress(date) {
    const score = P.score(progressDays(), date), { sleep, food, training } = score.domains;
    const value = d => d.value === null ? 'Incomplete' : Math.round(d.value) + ' / 100';
    openDialog(dialogHead('Daily Progress') + `<p class="tiny">${longDate(date,{weekday:'long',month:'long',day:'numeric',year:'numeric'})}</p><div class="score-dialog-total score-${P.band(score.total)}"><strong>${scoreNumber(score.total)}</strong><span>${score.total === null ? score.ready + ' of ' + score.areas + ' areas ready' : score.steps ? 'out of 100 · habits 90 + steps 10' : 'out of 100 · each area counts equally'}</span></div>${scoreSteps(score)}<p class="tiny score-formula">${scoreFormula(score)}</p><div class="score-breakdown"><section><h3>🌙 Sleep <span>${value(sleep)}</span></h3><p>${sleep.value === null ? 'Add sleep duration for the night ending on this date.' : formatSleep(sleep.minutes) + ' logged for the night ending on this date.'}</p></section><section><h3>🥗 Food basics <span>${value(food)}</span></h3><p>${food.yes} of 3 marked Yes: fruit, vegetables, and protein.${food.missing.length ? ' Still unknown: ' + food.missing.map(k=>k==='veggie'?'vegetables':k).join(', ') + '. Finish this day’s log to confirm unselected items as No.' : ' All three entries are known.'}</p></section><section><h3>💪 7-day training <span>${value(training)}</span></h3><p>${longDate(training.start,{month:'short',day:'numeric'})}–${longDate(date,{month:'short',day:'numeric'})}: ${training.active} active day${training.active===1?'':'s'} toward 3; ${training.strength} lifting day${training.strength===1?'':'s'} toward 2.</p><p>${training.value === null ? 'Some exercise entries are unknown. Review the days below; missing entries are never counted as rest days.' : training.value === 100 ? 'Both weekly targets reached. Rest days can keep full training points.' : 'This area is based on seven days, so a rest day does not automatically mean zero.'}</p>${training.value === null ? `<div class="score-missing-days">${training.missingDates.filter(d=>d>='1900-01-01').map(d=>`<button class="text-button" data-review-date="${d}">${longDate(d,{month:'short',day:'numeric'})}</button>`).join('')}</div>` : ''}</section></div>${score.total === null ? '<p class="tiny">No overall score yet. Complete the missing entries above; there is no penalty for leaving information blank.</p>' : score.steps ? '<p class="tiny">The original habit score contributes up to 90 points. Steps contribute up to 10, including partial points. Tap Edit this day to add or correct your Apple Fitness steps.</p>' : '<p class="tiny">The overall score is the rounded average of the three unrounded area scores.</p>'}<button class="primary score-edit" id="score-edit-day">Edit this day</button>${progressMethod()}`);
    $('score-edit-day').onclick=()=>safeNavigate(()=>{state.selected=date;state.tab='today';$('editor').close();});
    document.querySelectorAll('[data-review-date]').forEach(b=>b.onclick=()=>safeNavigate(()=>{state.selected=b.dataset.reviewDate;state.tab='today';$('editor').close();}));
  }
  const historyWorkoutSymbols={lift:'💪',cardio:'👟',sport:'🏅'};
  function historyWorkoutCategories(day) {
    const flags=C.workoutFlags(C.workoutLog(day));
    return C.EXERCISE.filter(key=>flags[key]===true);
  }
  function renderCalendar(month) {
    const cells=P.calendar(state.days,month,state.today,state.settings.weekStart);
    const weekday=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const ready=cells.filter(c=>c && !c.future && c.score.total!==null);
    const average=ready.length ? Math.round(ready.reduce((sum,c)=>sum+c.score.total,0)/ready.length) : null;
    return `<div class="calendar-summary"><strong>${average===null?'Your progress, day by day':average+' / 100 average'}</strong><span class="tiny">${ready.length} scored day${ready.length===1?'':'s'} this month · incomplete days excluded</span></div><div class="score-calendar">${Array.from({length:7},(_,i)=>`<span class="calendar-weekday">${weekday[(i+state.settings.weekStart)%7]}</span>`).join('')}${cells.map(cell=>{
      if(!cell)return '<span class="calendar-blank" aria-hidden="true"></span>';
      const {date,future,score}=cell, day=savedDay(date), workouts=historyWorkoutCategories(day), face=day.erin===true?erinFace(true):'';
      const drinks=day.beer===true||day.margarita===true||C.DRINK_RANGES.includes(day.alcoholDrinks);
      const status=future?'Future date':score.total===null?(score.hasEntries?'Score incomplete':'No entries'):'Progress score '+score.total+' out of 100';
      const label=longDate(date,{weekday:'long',month:'long',day:'numeric',year:'numeric'})+'. '+status+(workouts.length?'. Workouts: '+workouts.map(key=>workoutCategoryLabels[key]).join(', '):'')+(face?'. With Erin':'')+(drinks?'. Drinks logged':'');
      return `<button class="calendar-day ${score?.total!=null && String(score.total).length>4?'score-fractional':''} score-${P.band(score?.total??null)} ${date===state.today?'calendar-today':''}" data-score-date="${date}" aria-label="${escape(label)}" ${date===state.today?'aria-current="date"':''} ${future?'disabled':''}><span class="calendar-date">${Number(date.slice(-2))}</span><strong>${future?'':scoreNumber(score.total)}</strong><span class="calendar-icons" aria-hidden="true"><span>${future?'':workouts.map(key=>'<span>'+historyWorkoutSymbols[key]+'</span>').join('')}</span><span>${future?'':(face?'<span>'+face+'</span>':'')+(drinks?'<span>🍺</span>':'')}</span></span></button>`;
    }).join('')}</div><div class="calendar-legend tiny"><span class="score-high">80–100</span><span class="score-mid">50–&lt;80</span><span class="score-low">&lt;50</span><span>— incomplete / no entries</span></div><p class="tiny">Tap a day for its breakdown or to edit. Colors describe habit scores, not medical risk.</p>`;
  }
  function renderToday() {
    const d = visibleDay(), past = state.selected !== state.today;
    const previous = state.days.filter(x => x.date < d.date && x.weightKg !== null).sort((a,b)=>b.date.localeCompare(a.date))[0];
    return heading(past?'Daily log':'Today', past?`Editing ${longDate(d.date)}`:'Your daily check-in') + `
    <div class="date-bar"><button class="icon-button" id="prev-day" aria-label="Previous day">${icon('back')}</button><div class="date-picker"><input id="selected-date" type="date" value="${d.date}" max="${state.today}" min="1900-01-01" aria-label="Choose a day to view or edit"><label for="selected-date">Edit date</label></div><button class="icon-button" id="next-day" aria-label="Next day" ${past?'':'disabled'}>${icon('chevron')}</button></div>
    ${past?'<button id="back-today" class="back-today">Back to today</button>':''}
    ${state.failure?`<div class="error-box" role="alert">${escape(state.failure.message)}${state.failure.signIn?'<p><button id="reconnect-google">Reconnect Google</button></p>':''}<button id="retry-save">${state.failure.retryable?'Retry save':'Continue editing'}</button></div>`:''}
    ${progressCard(d.date)}
    <nav class="log-jumps" aria-label="Daily log sections"><button type="button" data-jump="body"><span aria-hidden="true">👟</span>Body</button><button type="button" data-jump="nutrition"><span aria-hidden="true">🥗</span>Food & drink</button><button type="button" data-jump="context"><span aria-hidden="true">🌙</span>My day</button></nav>
    <div class="daily-sections">
    ${logGroup('body','Body & activity','Measurements, sleep, and workouts.', `
      <div class="summary-grid"><section class="card">${sectionTitle('Weight','weight',3)}<button id="edit-weight" class="metric-button" aria-label="${d.weightKg===null?'Enter':'Edit'} weight"><span class="metric-value ${d.weightKg===null?'metric-empty':''}">${d.weightKg===null?(d.weightStatus==='away'?'Away':'Add'):C.formatWeight(d.weightKg,state.settings.unit)}</span>${d.weightKg!==null?`<span class="metric-unit">${state.settings.unit}</span>`:''}</button><p class="metric-caption">${previous?`Last: ${C.formatWeight(previous.weightKg,state.settings.unit)} ${state.settings.unit}`:'Your home scale'}</p><button id="away" class="text-button" aria-label="${d.weightStatus==='away'?'Clear away status':'Away from home scale'}">${d.weightStatus==='away'?'Clear away':'Away?'}</button></section><section class="card">${sectionTitle('Sleep','sleep',3)}<button id="edit-sleep" class="metric-button" aria-label="${d.sleepMinutes===null?'Enter':'Edit'} sleep"><span class="metric-value ${d.sleepMinutes===null?'metric-empty':''}">${d.sleepMinutes===null?'Add':formatSleep(d.sleepMinutes)}</span></button><p class="metric-caption">Night ending ${longDate(d.date,{month:'short',day:'numeric'})}</p><button id="sleep-shortcut" class="text-button">${d.sleepMinutes===null?'Log sleep':'Edit sleep'}</button></section><section class="card steps-card">${sectionTitle('Steps','steps',3)}<button id="edit-steps" class="metric-button" aria-label="${d.steps===null?'Enter':'Edit'} steps"><span class="metric-value ${d.steps===null?'metric-empty':''}">${d.steps===null?'Add':d.steps.toLocaleString()}</span></button><p class="metric-caption">Daily count · tap to edit</p></section></div>${renderWorkouts(d,past)}`)}
    ${logGroup('nutrition','Food & drink','Meals, hydration, and your daily routine.', `
      <div class="nutrition-grid"><section class="card food-card">${sectionTitle('Food','food',3)}<p class="tiny" style="margin-bottom:13px">How was the day overall?</p><div class="quality">${['healthy','unhealthy'].map(v=>`<button id="quality-${v}" class="chip" data-quality="${v}" aria-pressed="${d.quality===v}">${icon('check','check')}<span class="choice-icon" aria-hidden="true">${v==='healthy'?'🥗':'🍟'}</span><span>${v==='healthy'?'Healthy':'Unhealthy'}</span></button>`).join('')}</div>
      <div class="food-group"><h4>Food groups</h4><div class="chips equal">${chip('fruit','Fruit',null,d)}${chip('veggie','Veggies',null,d)}${chip('protein','Protein',null,d)}</div></div>
<div class="food-group"><h4>Snacks & eating out</h4><div class="chips equal">${chip('chipsPretzels','Chips / pretzels',null,d)}${chip('sweets','Sweets',null,d)}${chip('ateOut','Ate out','food',d)}</div></div></section><section class="card">${sectionTitle('Water','water',3)}${amountButtons('waterOzRange',C.WATER_RANGES,d)}<p class="tiny amount-help">Daily total in ounces.</p></section><section class="card">${sectionTitle('Alcohol','alcohol',3)}<div class="chips equal">${chip('beer','Beer',null,d)}${chip('margarita','Margarita',null,d)}</div><p class="amount-label">Total drinks for the day</p>${amountButtons('alcoholDrinks',C.DRINK_RANGES,d)}</section><section class="card">${sectionTitle('Fasting','fasting',3)}<div class="fasting-options" role="group" aria-label="Fasting duration">${C.FASTING_OPTIONS.map(option=>`<button type="button" class="chip" id="fasting-${option.key}" data-fasting="${option.key}" aria-pressed="${C.fastingChoice(d)===option.key}">${option.label}</button>`).join('')}</div><p class="tiny amount-help">Log on the day your fast ends. At 20 hours, choose 20–24.</p></section><section class="card supplements-card">${sectionTitle('Supplements','supplements',3)}<div class="supplement-options" role="group" aria-label="Daily supplements">${C.SUPPLEMENTS.map(key=>chip(key,C.SUPPLEMENT_LABELS[key],null,d)).join('')}</div></section></div>`)}
    ${logGroup('context','My day & evening','Personal habits, sleep aids, and notes.', `
      <div class="context-grid"><section class="card zyn-card"><div class="row"><div>${sectionTitle('Zyn','zyn',3)}<p class="tiny">Did you use it ${past?'that day':'today'}?</p></div><div class="segmented" role="group" aria-label="Zyn use"><button id="zyn-yes" data-zyn="true" aria-pressed="${d.zyn===true}">Yes</button><button id="zyn-no" data-zyn="false" aria-pressed="${d.zyn===false}">No</button></div></div>
    </section>${erinEntry(d,past)}${sleepAidsEntry(d)}<section class="card notes-card">${sectionTitle('Notes','notes',3)}${d.notes?`<p class="notes-text">${escape(d.notes)}</p>`:'<p class="settings-intro">Trips, work events, or anything else about your day.</p>'}<button id="edit-notes" class="full-button">${d.notes?'Edit note':'Add note'} ${icon('chevron')}</button></section></div>`)}
    <div class="daily-footer" id="log-finish"><details class="log-help"><summary>Tips for logging</summary><p>Tap a selected choice again to clear it. Unselected habits stay unknown until you finish the log, when they are confirmed as No. Erin stays optional; you can compare days in Trends.</p></details><button id="finish-day" class="finish ${C.complete(d)?'completed':''}" ${C.complete(d)?'disabled':''}>${emoji('finish')}<span>${C.complete(d)?'Log complete':past?"Finish this day’s log":"Finish today’s log"}</span></button><p class="finish-note">${C.complete(d)?'You can still edit any entry.':'Confirms unselected habits as “No.” '+(d.date>=P.STEPS_START?'Missing steps? We’ll ask for your Apple Fitness count. Other measurements':'Measurements')+', fasting, Erin, notes, and workout grades can stay blank.'}</p>${C.hasContent(savedDay(d.date))?'<button id="delete-day" class="text-button danger" style="display:block;margin:18px auto 0">Delete this day’s entries</button>':''}</div></div>`;
  }
  function chart(series) {
    if (!series.length) return `<div class="empty">${icon('trends')}Your weight chart starts with your first weigh-in.</div>`;
    const lo = Math.min(...series.map(d=>d.weight))-.4, hi = Math.max(...series.map(d=>d.weight))+.4;
    const first=series[0].date, last=series[series.length-1].date, span=Math.max(7,C.distance(first,last));
    const x=d=>40+C.distance(first,d.date)/span*470, y=n=>155-(n-lo)/(hi-lo)*128;
    const line=series.map((d,i)=>`${i?'L':'M'}${x(d).toFixed(1)} ${y(d.weight).toFixed(1)}`).join(' ');
    let avg=''; let previous=null;
    series.forEach(d=>{if(d.average!==null){avg+=(previous && C.distance(previous.date,d.date)<=7?'L':'M')+x(d).toFixed(1)+' '+y(d.average).toFixed(1)+' ';previous=d;}else previous=null;});
    return `<svg class="chart" viewBox="0 0 550 185" role="img" aria-label="Recorded weights and trailing seven-day average"><line x1="40" y1="155" x2="515" y2="155" stroke="var(--line)"/><line x1="40" y1="28" x2="515" y2="28" stroke="var(--line)"/><text x="0" y="32">${C.formatWeight(hi,state.settings.unit)}</text><text x="0" y="158">${C.formatWeight(lo,state.settings.unit)}</text><path d="${line}" fill="none" stroke="var(--blue)" stroke-width="1.5" opacity=".4"/>${series.map(d=>`<circle cx="${x(d)}" cy="${y(d.weight)}" r="3" fill="var(--blue)"/>`).join('')}<path d="${avg}" fill="none" stroke="var(--mint)" stroke-width="3" stroke-linecap="round"/><text x="40" y="180">${longDate(first,{month:'short',day:'numeric'})}</text><text x="515" y="180" text-anchor="end">${longDate(last,{month:'short',day:'numeric'})}</text></svg><div class="chart-legend"><span><i class="legend-dot"></i>Weigh-ins</span><span><i class="legend-dot mint"></i>7-day average</span></div>`;
  }
  function renderTrends() {
    const week=C.weekly(state.days,state.today,state.settings), series=C.weightSeries(state.days.filter(d=>C.distance(d.date,state.today)<90)), prediction=C.forecast(state.days,state.today);
    const last=series[series.length-1];
    const sleeps=state.days.filter(d=>d.date<=state.today&&C.distance(d.date,state.today)<7&&d.sleepMinutes!==null);
    const sleepAverage=sleeps.length?sleeps.reduce((sum,d)=>sum+d.sleepMinutes,0)/sleeps.length:null;
    const stepDays=state.days.filter(d=>d.date<=state.today&&C.distance(d.date,state.today)<7&&d.steps!=null);
    const stepAverage=stepDays.length?Math.round(stepDays.reduce((sum,d)=>sum+d.steps,0)/stepDays.length):null;
    return heading('Your trends','A little perspective on your progress')+`<div class="trends-grid"><section class="card wide"><div class="row">${sectionTitle('This week','history')}<span class="tiny">${state.settings.weightMode==='maintain'?'Maintaining':'Losing'} · ${state.settings.unit}</span></div><div class="week-dots">${week.dates.map(date=>`<div class="week-day"><span class="day-dot ${C.complete(savedDay(date))?'done':''} ${date===state.today?'today':''}">${C.complete(savedDay(date))?icon('check'):new Date(date+'T12:00:00Z').getUTCDate()}</span>${longDate(date,{weekday:'short'}).slice(0,3)}</div>`).join('')}</div><div class="stats"><div class="stat"><strong>${week.completed}<span> / ${week.elapsed}</span></strong><span>Days logged so far</span></div><div class="stat"><strong>${week.active}${state.settings.exerciseGoal?`<span> / ${state.settings.exerciseGoal}</span>`:''}</strong><span>Active days</span></div><div class="stat"><strong>${week.weighed}</strong><span>Weigh-ins</span></div></div></section>
    <section class="card wide"><div class="row">${sectionTitle('Weight','weight')}<span class="tiny">Last 90 days</span></div>${last?`<div class="trend-metric">${C.formatWeight(last.weight,state.settings.unit)} <span class="metric-unit">${state.settings.unit}</span></div><p class="tiny">Latest reading · ${longDate(last.date)}${last.average!==null?` · 7-day average ${C.formatWeight(last.average,state.settings.unit)} (${last.count} readings)`:''}</p>`:''}${chart(series)}${goalText()}</section>
    <section class="card">${sectionTitle('Weight outlook','outlook')}${prediction.ready?`<div class="trend-metric">${C.formatWeight(prediction.estimateKg,state.settings.unit)} <span class="metric-unit">${state.settings.unit}</span></div><p class="tiny">Next 7-day average · preliminary</p><p class="outlook-note">Recent-variability range: ${C.formatWeight(prediction.lowerKg,state.settings.unit)}–${C.formatWeight(prediction.upperKg,state.settings.unit)} ${state.settings.unit}.</p><p class="outlook-note">${prediction.detail} Data through ${longDate(prediction.dataThrough)}.</p>`:`<div class="empty" style="text-align:left;padding:24px 0 8px"><strong>${prediction.reason}</strong><p class="outlook-note">${prediction.detail}</p></div>`}</section>
    <section class="card">${sectionTitle('Daily consistency','consistency')}<div class="streaks" style="margin-top:18px">${['fruit','veggie'].map(k=>{const s=C.streak(state.days,k,state.today);return `<div class="streak-card"><span>${k==='fruit'?'Fruit':'Veggie'}</span><strong>${s.count} <span>${s.count===1?'day':'days'}</span></strong><span>Current streak</span></div>`;}).join('')}</div><p class="outlook-note">Missing dates interrupt a verified streak. Today stays open until midnight.</p></section>
    <section class="card wide"><div class="row">${sectionTitle('Watch steps','steps')}<span class="tiny">Last 7 days</span></div>${stepAverage===null?'<p class="outlook-note">Import or enter steps to see your daily average.</p>':`<div class="trend-metric">${stepAverage.toLocaleString()} <span class="metric-unit">steps / day</span></div><p class="outlook-note">Average across ${stepDays.length} logged ${stepDays.length===1?'day':'days'}. Missing days stay blank; today may be incomplete.</p>`}</section>
    <section class="card wide"><div class="row">${sectionTitle('Sleep','sleep')}<span class="tiny">Last 7 days</span></div>${sleepAverage===null?'<p class="outlook-note">Log your sleep to see your average here.</p>':`<div class="trend-metric">${formatSleep(sleepAverage)}</div><p class="outlook-note">Average across ${sleeps.length} logged ${sleeps.length===1?'night':'nights'}. Missing nights stay blank.</p>`}${state.settings.sleepGoalMinutes===null?'':`<p class="tiny">Your goal: ${formatSleep(state.settings.sleepGoalMinutes)}${sleeps.length?' · Met on '+sleeps.filter(d=>d.sleepMinutes>=state.settings.sleepGoalMinutes).length+' of '+sleeps.length+' logged nights':''}.</p>`}</section>
    ${renderWorkoutPatterns()}
    ${renderErinPatterns()}
</div>`;
  }
  function goalText() {
    const s=state.settings;
    if(s.weightMode==='maintain' && s.rangeMinKg!==null)return `<p class="outlook-note">Your maintenance range: ${C.formatWeight(s.rangeMinKg,s.unit)}–${C.formatWeight(s.rangeMaxKg,s.unit)} ${s.unit}</p>`;
    if(s.weightMode==='lose' && s.goalWeightKg!==null)return `<p class="outlook-note">Your optional goal: ${C.formatWeight(s.goalWeightKg,s.unit)} ${s.unit}</p>`;
    return '<p class="outlook-note">Add an optional weight goal in Settings.</p>';
  }
  function renderHistory() {
    const month=state.historyMonth||state.today.slice(0,7);
    return heading('History','Your daily progress, at a glance')+`<section class="card calendar-card"><div class="history-toolbar"><div class="segmented" role="group" aria-label="History view"><button data-history-view="calendar" aria-pressed="${state.historyView==='calendar'}">Calendar</button><button data-history-view="list" aria-pressed="${state.historyView==='list'}">List</button></div><div class="calendar-month"><button class="icon-button" id="prev-month" aria-label="Previous month" ${month<='1900-01'?'disabled':''}>${icon('back')}</button><input id="history-month" type="month" value="${month}" min="1900-01" max="${state.today.slice(0,7)}" aria-label="History month"><button class="icon-button" id="next-month" aria-label="Next month" ${month>=state.today.slice(0,7)?'disabled':''}>${icon('chevron')}</button></div></div>${state.historyView==='list'?renderHistoryList():renderCalendar(month)}</section>`;
  }
  function renderHistoryList() {
    const month=state.historyMonth||state.today.slice(0,7), first=month+'-01';
    const last=new Date(Number(month.slice(0,4)),Number(month.slice(5,7)),0).getDate();
    const dates=Array.from({length:last},(_,i)=>month+'-'+String(i+1).padStart(2,'0')).filter(date=>date<=state.today).reverse();
    return `<div class="history-list">${dates.map(date=>{const d=savedDay(date),workouts=historyWorkoutCategories(d);const info=[...(d.workoutLog?.entries || []).map(entry=>C.workoutName(entry)+' — '+workoutSummary(entry,d)),d.weightKg!==null?C.formatWeight(d.weightKg,state.settings.unit)+' '+state.settings.unit:null,d.sleepMinutes!==null?formatSleep(d.sleepMinutes)+' sleep':null,d.steps!==null?d.steps.toLocaleString()+' steps':null,d.quality,d.erin===true?erinFace(true)+" With Erin":d.erin===false?erinFace(false)+" Without Erin":null,C.fastingLabel(d,true),d.workoutRating?ratingLabels[d.workoutRating]+' workout':null,...C.SUPPLEMENTS.filter(key=>d[key]===true).map(key=>C.SUPPLEMENT_LABELS[key]),...C.SLEEP_AIDS.filter(key=>d[key]===true).map(key=>C.SLEEP_AID_LABELS[key])].filter(Boolean);return `<button class="history-row" data-edit-date="${date}"><span><span class="history-date">${longDate(date,{weekday:'short',month:'short',day:'numeric'})}${workouts.length?'<span class="history-workouts" role="img" aria-label="Workouts: '+workouts.map(key=>workoutCategoryLabels[key]).join(', ')+'">'+workouts.map(key=>historyWorkoutSymbols[key]).join('')+'</span>':''}</span><span class="history-detail" style="display:block">${info.length?escape(info.join(' · ')):C.hasContent(d)?'Partially logged':'No entries yet'}</span>${d.notes?'<span class="history-note">'+escape(d.notes.replace(/\s+/g,' ').slice(0,120))+(d.notes.replace(/\s+/g,' ').length>120?'…':'')+'</span>':''}</span><span class="history-status">${C.complete(d)?icon('check'):''}<span class="edit-link">${C.hasContent(d)?'Edit':'Add'}</span>${icon('chevron')}</span></button>`;}).join('')}</div>`;
  }
  function renderSettings() {
    const s=state.settings, value=n=>n===null?'':C.asUnit(n,s.unit).toFixed(1);
    const remembered=pages&&HealthConnection.rememberedUntil();
    const protectedDevice=pages&&HealthConnection.passkeyEnabled();
    const account = pages ? `<section class="card settings-card">${sectionTitle('Face ID / passkey','security')}<p class="settings-intro">${protectedDevice?'Passkey unlock is enabled here. Remember this device when signing in to stay connected for 90 days. Lock now or Log out ends access sooner.':'Create a passkey to unlock your log with Face ID on iPhone, or your device’s screen lock.'}</p>${HealthConnection.supportsPasskey()?'<button class="full-button" id="setup-passkey">'+(protectedDevice?'Add another passkey':'Set up Face ID / passkey')+'</button>':'<p class="tiny">Open Daily Health in Safari on your iPhone to set up a passkey.</p>'}${protectedDevice?'<div class="settings-row"><span>Take a break</span><button id="lock-passkey">Lock now</button></div>':''}<div class="settings-row"><span>Passkey recovery</span><button id="remove-passkeys">Remove all passkeys</button></div><p class="tiny">Your device may use its passcode instead of Face ID. Google sign-in remains available for recovery.</p></section><section class="card settings-card">${sectionTitle('Your connection','connection')}<p class="settings-intro">${remembered?'This device is remembered until '+new Date(remembered).toLocaleDateString()+'. Open the app anytime to continue.':'Signed in for this visit. Remember this device to skip sign-in next time.'}</p>${remembered?'':'<button class="secondary" id="reconnect-google">Remember this device</button>'}<div class="settings-row"><span>On this device</span><button id="disconnect-google">Log out</button></div><div class="settings-row"><span>Lost a device?</span><button id="signout-all">Log out all devices</button></div><p class="tiny">Signing out all devices ends their connections. To revoke passkeys too, use Remove all passkeys above.</p></section>` : '';
    return heading('Settings','Make this fit your routine')+`<form id="settings-form"><section class="card settings-card">${sectionTitle('Your preferences','settings')}<div class="field"><label for="displayName">Your name</label><input id="displayName" name="displayName" type="text" maxlength="60" autocomplete="given-name" value="${escape(s.displayName)}" placeholder="e.g. Scott" aria-describedby="display-name-help"><p id="display-name-help" class="tiny">Used in your daily greeting. Leave blank to hide it.</p></div><div class="field-pair"><div class="field"><label for="unit">Weight unit</label><select id="unit" name="unit"><option value="lb" ${s.unit==='lb'?'selected':''}>Pounds (lb)</option><option value="kg" ${s.unit==='kg'?'selected':''}>Kilograms (kg)</option></select></div><div class="field"><label for="weightMode">Current focus</label><select id="weightMode" name="weightMode"><option value="lose" ${s.weightMode==='lose'?'selected':''}>Losing weight</option><option value="maintain" ${s.weightMode==='maintain'?'selected':''}>Maintaining</option></select></div></div><p class="tiny">Changing your focus preserves your history.</p><label class="switch-label" for="sportEnabled" hidden><span>Show Sports in the older quick log</span><input type="checkbox" id="sportEnabled" name="sportEnabled" ${s.sportEnabled?'checked':''}></label><div class="field"><label for="timezone">Timezone</label><input id="timezone" name="timezone" value="${escape(s.timezone)}" required></div><div class="field"><label for="weekStart">Week starts on</label><select id="weekStart" name="weekStart"><option value="1" ${s.weekStart===1?'selected':''}>Monday</option><option value="0" ${s.weekStart===0?'selected':''}>Sunday</option></select></div><p class="tiny">Your log keeps this timezone while traveling. Existing dates do not move.</p></section><section class="card settings-card">${sectionTitle('Your goals','goals')}<p class="settings-intro">Optional targets to give your trends context.</p><div class="field"><label for="goalWeight">Optional target weight (${s.unit})</label><input type="number" step="0.1" min="0.1" id="goalWeight" name="goalWeight" value="${value(s.goalWeightKg)}" placeholder="No target"></div><div class="field-pair"><div class="field"><label for="rangeMin">Maintenance minimum (${s.unit})</label><input type="number" id="rangeMin" name="rangeMin" step="0.1" value="${value(s.rangeMinKg)}" placeholder="Optional"></div><div class="field"><label for="rangeMax">Maintenance maximum (${s.unit})</label><input type="number" id="rangeMax" name="rangeMax" step="0.1" value="${value(s.rangeMaxKg)}" placeholder="Optional"></div></div>${sectionTitle('Sleep goal','sleep',3)}${sleepInputs('sleep-goal',s.sleepGoalMinutes)}<p class="tiny">Leave both fields blank for no sleep goal.</p><div class="field-pair"><div class="field"><label for="exerciseGoal">Exercise days per week</label><input id="exerciseGoal" name="exerciseGoal" type="number" min="1" max="7" step="1" value="${s.exerciseGoal===null?'':s.exerciseGoal}" placeholder="Optional"></div></div><div id="settings-error" class="error-box" hidden></div></section><button class="finish settings-save" id="save-settings">Save preferences & goals</button></form>
    <section class="card settings-card">${sectionTitle('Apple Health','health')}<p class="settings-intro">Import sleep and Watch steps, and send saved weights using free iPhone Shortcuts.</p><button id="open-apple-health" class="full-button">Manage Apple Health ${icon('chevron')}</button></section>${account}<section class="card settings-card">${sectionTitle('Your data','data')}<p class="settings-intro">${preview?'This preview stores entries only in this browser. Your Google Sheet is separate.':'Your entries are stored in your private Google Sheet.'}</p>${state.spreadsheetUrl?`<div class="settings-row"><span>Private data Sheet</span><a href="${escape(state.spreadsheetUrl)}" target="_blank" rel="noopener">Open Sheet ${icon('chevron')}</a></div>`:''}<div class="settings-row"><span>Full backup</span><button id="export-json">Export JSON ${icon('export')}</button></div><div class="settings-row"><span>For a spreadsheet</span><button id="export-csv">Export CSV ${icon('export')}</button></div><div class="settings-row"><span>Restore missing days</span><button id="restore">Import backup ${icon('chevron')}</button></div><p class="tiny" style="margin-top:15px">Imports add missing dates without overwriting existing entries. Keep occasional backups in private storage.</p></section>`;
  }
  function render() {
    if(!state.loaded||privacyLocked)return;
    const focused=document.activeElement?.id;
    $('main').innerHTML=(state.tab==='today'?renderToday():state.tab==='trends'?renderTrends():state.tab==='history'?renderHistory():state.tab==='health'?renderAppleHealth():renderSettings())+releaseFooter();
    document.querySelectorAll('[data-tab]').forEach(b=>{if(b.dataset.tab===state.tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
    bind();
    updateStartupStatus();
    if(focused && $(focused)) $(focused).focus({preventScroll:true});
  }
  function updateStartupStatus() {
    const banner=$('startup-status');banner.hidden=!snapshotOnly;
    document.body.classList.toggle('snapshot-view',snapshotOnly);
    $('open-settings').disabled=snapshotOnly;
    document.querySelectorAll('[data-tab]').forEach(button=>button.disabled=snapshotOnly);
    if(!snapshotOnly){banner.replaceChildren();return;}
    const saved=new Date(snapshotSavedAt).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
    banner.innerHTML=`<span><strong>${snapshotFailed?'Showing your saved copy':'Updating your log…'}</strong><small>Saved ${escape(saved)} · ${snapshotFailed?'Reconnect to edit.':'Editing available when up to date.'}</small></span>${snapshotFailed?'<button id="retry-startup" type="button">Try again</button>':'<span class="spinner" aria-hidden="true"></span>'}`;
    if($('retry-startup'))$('retry-startup').onclick=load;
    $('main').querySelectorAll('button,input,select,textarea').forEach(control=>control.disabled=true);
  }
  function showSavedLog() {
    try{
      const snapshot=HealthConnection.readSnapshot();if(!snapshot)return false;
      const settings=C.validateSettings(snapshot.data.settings),dates=new Set();
      const days=snapshot.data.days.map(raw=>{
        const day=C.validateDay({...C.blankDay(raw.date),...raw});
        if(dates.has(day.date))throw new Error('Duplicate cached date');dates.add(day.date);return day;
      });
      const today=C.today(settings.timezone);
      Object.assign(state,{settings,days,today,selected:today,spreadsheetUrl:'',loaded:true});
      snapshotOnly=true;snapshotSavedAt=snapshot.savedAt;snapshotFailed=false;
      $('log-out').hidden=false;document.body.classList.remove('connection-locked');render();return true;
    }catch{return false;}
  }
  function openDialog(html) { $('dialog-content').innerHTML=html; if(privacyLocked)resumeDialog=true;else $('editor').showModal(); const close=$('close-dialog'); if(close)close.onclick=()=> $('editor').close(); }
  function dialogHead(title) { return `<div class="dialog-head"><h2>${title}</h2><button type="button" id="close-dialog" class="icon-button" aria-label="Close">${icon('close')}</button></div>`; }
  function editNotes() {
    const day=visibleDay(), notes=day.notes || '';
    openDialog(dialogHead('Daily notes')+`<p class="tiny">${longDate(day.date,{weekday:'long',month:'long',day:'numeric'})}</p><form id="notes-form"><div class="field"><label for="notes-value">What would you like to remember?</label><textarea id="notes-value" class="notes-input" rows="5" maxlength="${C.NOTES_LIMIT}" placeholder="Florida trip, work event, travel day…" aria-describedby="notes-help notes-count">${escape(notes)}</textarea><div class="row tiny"><span id="notes-help">Optional. Erase the text to clear your note.</span><span id="notes-count">${notes.length}/${C.NOTES_LIMIT}</span></div></div><p id="notes-error" class="tiny danger" role="alert"></p><div class="dialog-actions"><button type="button" id="cancel-notes" class="secondary">Cancel</button><button type="submit" class="primary">Save note</button></div></form>`);
    $('notes-value').oninput=()=>{$('notes-count').textContent=$('notes-value').value.length+'/'+C.NOTES_LIMIT;};
    $('cancel-notes').onclick=()=>$('editor').close();
    $('notes-form').onsubmit=event=>{
      event.preventDefault();
      try {
        if(state.failure)throw new Error('Retry your pending save first. Your note is still here.');
        if(!navigator.onLine)throw new Error('Reconnect to save your note. Your text is still here.');
        const value=$('notes-value').value, patch={notes:value.trim()?value:''};
        C.applyPatch(visibleDay(),patch,state.settings,state.today);
        if(patch.notes!==(visibleDay().notes||''))queueSave(patch);
        $('editor').close();
      }catch(error){$('notes-error').textContent=error.message;}
    };
  }
  const workoutCategoryLabels={lift:'Lift',cardio:'Cardio',sport:'Sports'};
  function workoutSummary(entry,day) {
    const details=C.workoutDetails(entry,day),part=C.WORKOUT_PERIODS[details.period];
    return [(part?part.icon+' '+part.label:null),details.startTime?(details.estimatedStart?'~':'')+details.startTime:null,entry.durationMinutes!==null?entry.durationMinutes+' min':details.exerciseMinutes!==null?details.exerciseMinutes+' exercise min (estimated)':'Duration not set',details.needsReview?'Review exercise link':null].filter(Boolean).join(' · ');
  }
  function workoutClock(time) {
    if(!time)return '';
    const [hour,minute]=time.split(':').map(Number);
    return `${hour%12 || 12}:${String(minute).padStart(2,'0')} ${hour<12?'AM':'PM'}`;
  }
  function workoutRow(entry,day) {
    const details=C.workoutDetails(entry,day),part=C.WORKOUT_PERIODS[details.period];
    const meta=[part?part.icon+' '+part.label:null,details.startTime?(details.estimatedStart?'~':'')+workoutClock(details.startTime):null,entry.durationMinutes===null && details.exerciseMinutes!==null?details.exerciseMinutes+' exercise min (est.)':null,details.needsReview?'Check iPhone time':null].filter(Boolean).join(' · ');
    return `<button type="button" class="workout-entry" data-edit-workout="${escape(entry.id)}" aria-label="Edit ${escape(C.workoutName(entry))}, ${escape(workoutSummary(entry,day))}">
      <span class="workout-entry-icon" aria-hidden="true">${entry.activity==='Other'?{lift:'🏋️',cardio:'🏃',sport:'🏓'}[entry.category]:C.WORKOUT_ICONS[entry.activity]}</span>
      <span class="workout-entry-text"><span class="workout-entry-heading"><strong>${escape(C.workoutName(entry))}</strong>${entry.durationMinutes!==null?`<b class="workout-minutes">${entry.durationMinutes} min</b>`:''}</span><span>${escape(meta || 'Add time or duration')}</span></span>${icon('chevron')}
    </button>`;
  }
  function renderWorkouts(day,past) {
    if(!state.workoutsReady)return `<section class="card">${sectionTitle('Exercise','exercise',3)}<div class="chips equal">${C.EXERCISE.map(key=>chip(key,workoutCategoryLabels[key],key,day)).join('')}</div><p class="tiny amount-help">Select anything you did ${past?'that day':'today'}. Detailed workouts will be available after the Google app update.</p>${workoutRating(day)}</section>`;
    const log=C.workoutLog(day),entries=log.entries.slice().sort((a,b)=>(C.workoutDetails(a,day).startTime || '99:99').localeCompare(C.workoutDetails(b,day).startTime || '99:99')),totals=C.workoutTotals(day);
    const sessions=C.exerciseSessions(day).filter(value=>value.reliable),unassigned=sessions.filter(value=>!entries.some(entry=>entry.exerciseAnchor!==null && entry.exerciseAnchor>=value.start && entry.exerciseAnchor<value.end));
    return `<section class="card workouts-card">
      ${sectionTitle('Workouts','exercise',3)}
      <div class="workout-add-options" role="group" aria-label="Add a workout">${C.EXERCISE.map(key=>`<button type="button" class="workout-category-tile workout-category-${key}" data-add-workout="${key}" aria-label="Add ${workoutCategoryLabels[key]} workout"><span class="workout-tile-icon" aria-hidden="true">${{lift:'🏋️',cardio:'🏃',sport:'🏓'}[key]}</span><span>${workoutCategoryLabels[key]}</span></button>`).join('')}</div>
      ${entries.length?`<div class="workout-list">${entries.map(entry=>workoutRow(entry,day)).join('')}</div><p class="tiny workout-total">${totals.count} workout${totals.count===1?'':'s'}${totals.actualMinutes?' · '+totals.actualMinutes+' min logged':''}</p>`:'<p class="workout-empty tiny">Tap an activity to log a workout.</p>'}
      ${totals.exerciseMinutes!==null?`<details class="workout-sync-details"><summary><span>⌚ iPhone activity</span><span>${totals.exerciseMinutes} exercise min</span></summary><p class="tiny">${unassigned.length?unassigned.length+' suggested time'+(unassigned.length===1?'':'s')+' available when you add a workout.':'Your activity is synced.'} Exercise minutes are an activity estimate, separate from workout duration.</p></details>`:''}
      ${workoutRating(day)}
    </section>`;
  }

  function editWorkout(id=null,category='lift') {
    if(!state.workoutsReady || state.failure){toast('Finish your pending save first.');return;}
    const day=visibleDay(),original=day.workoutLog?.entries.find(entry=>entry.id===id);
    if(id&&!original){toast('This workout changed. Open it again.');return;}
    const entry=original?C.clone(original):{id:uid(),category,activity:C.WORKOUT_ACTIVITIES[category][0],name:'',durationMinutes:null,startTime:null,periodOverride:null,exerciseAnchor:null};
    const sessions=C.exerciseSessions(day),available=sessions.filter(session=>session.reliable && !(day.workoutLog?.entries || []).some(value=>value.exerciseAnchor!==null && value.exerciseAnchor>=session.start && value.exerciseAnchor<session.end));
    if(!original && !(day.workoutLog?.entries.length) && available.length===1 && available[0].minutes/((available[0].end-available[0].start)/60000)>=0.7)entry.exerciseAnchor=available[0].anchor;
    openDialog(dialogHead(original?'Edit workout':'Log workout')+`
      <p class="tiny workout-date">${longDate(day.date,{weekday:'short',month:'short',day:'numeric'})}</p>
      <form id="workout-form">
        <div class="field-pair workout-category-fields">
          <div class="field"><label for="workout-category">Category</label><select id="workout-category">${C.EXERCISE.map(key=>`<option value="${key}" ${entry.category===key?'selected':''}>${workoutCategoryLabels[key]}</option>`).join('')}</select></div>
          <div class="field" id="workout-activity-field"><label for="workout-activity">Activity</label><select id="workout-activity"></select></div>
        </div>
        <div class="field" id="workout-custom-field"><label for="workout-custom">Activity name</label><input id="workout-custom" maxlength="80" value="${escape(entry.name)}" placeholder="Optional"><label class="workout-favorite"><input type="checkbox" id="workout-favorite" checked> Remember this activity</label></div>
        <div class="field-pair">
          <div class="field"><label for="workout-duration">Minutes</label><input id="workout-duration" type="number" inputmode="decimal" min="0.1" max="1440" step="0.1" value="${entry.durationMinutes??''}" placeholder="Optional"></div>
          <div class="field"><label for="workout-time">Start time</label><input id="workout-time" type="time" value="${entry.startTime || ''}" aria-describedby="workout-time-note"></div>
        </div>
        <input type="hidden" id="workout-period" value="${entry.periodOverride || ''}">
        <fieldset class="workout-period-field"><legend>Time of day</legend><div class="workout-period-options">${Object.entries(C.WORKOUT_PERIODS).map(([key,part])=>`<button type="button" class="workout-period-choice" data-workout-period="${key}" aria-pressed="false"><span aria-hidden="true">${part.icon}</span>${part.label}</button>`).join('')}</div><div class="workout-time-note"><span class="tiny" id="workout-time-note"></span><button type="button" class="text-button" id="workout-period-reset" hidden>Use start time</button></div></fieldset>
        <div class="field workout-iphone-field" ${sessions.length?'':'hidden'}>
          <label for="workout-exercise">⌚ iPhone time <span class="tiny">(optional)</span></label>
          <select id="workout-exercise" aria-describedby="workout-exercise-help"><option value="">Enter manually</option>${sessions.map(session=>`<option value="${session.anchor}" ${entry.exerciseAnchor!==null && entry.exerciseAnchor>=session.start && entry.exerciseAnchor<session.end?'selected':''} ${session.reliable?'':'disabled'}>~${workoutClock(session.startTime)} · ${session.minutes} exercise min${session.reliable?'':' · unavailable'}${(day.workoutLog?.entries || []).some(value=>value.id!==entry.id && value.exerciseAnchor!==null && value.exerciseAnchor>=session.start && value.exerciseAnchor<session.end)?' · in use':''}</option>`).join('')}</select>
          <p class="tiny" id="workout-exercise-help" hidden></p>
        </div>
        <details class="workout-help"><summary>About timing</summary><p>Enter your workout minutes from JEFIT or Fitness. An iPhone time is an estimate; its exercise minutes can differ from your workout duration. Your manual entries take priority.</p><p>🌅 Before 11 am · ☀️ 11 am–4:59 pm · 🌙 From 5 pm</p><p>Tap a selected time of day again to clear your choice.</p></details>
        <p id="workout-error" class="tiny danger" role="alert"></p>
        <div class="dialog-actions"><button type="button" class="secondary" id="workout-cancel">Cancel</button><button type="submit" class="primary">${original?'Save changes':'Save workout'}</button></div>
        ${original?'<button type="button" id="workout-delete" class="text-button danger">Remove workout</button>':''}
      </form>`);

    function activities(reset) {
      const key=$('workout-category').value,custom=[...new Set([...(state.settings.customActivities?.[key] || []),...state.days.flatMap(day=>day.workoutLog?.entries || []).filter(value=>value.category===key && value.activity==='Other' && value.name).map(value=>value.name)])].sort();
      $('workout-activity').innerHTML=C.WORKOUT_ACTIVITIES[key].map(value=>`<option value="${value}">${value==='Other'?'✨':C.WORKOUT_ICONS[value]} ${value==='Other'?'Other / custom':value}</option>`).join('')+custom.map(value=>`<option value="${escape('custom:'+value)}">${escape(value)}</option>`).join('');
      $('workout-activity').value=reset?C.WORKOUT_ACTIVITIES[key][0]:entry.activity;
      if(reset)$('workout-custom').value='';$('workout-activity-field').hidden=key==='lift';customField();
    }
    function customField(){const value=$('workout-activity').value;if(value.startsWith('custom:'))$('workout-custom').value=value.slice(7);$('workout-custom-field').hidden=value!=='Other'&&!value.startsWith('custom:');}
    function periodHelp(){
      const session=sessions.find(value=>value.anchor===Number($('workout-exercise').value));
      const manualTime=$('workout-time').value,override=$('workout-period').value;
      const period=C.workoutPeriod({startTime:manualTime || session?.startTime || null,periodOverride:override || null});
      document.querySelectorAll('[data-workout-period]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.workoutPeriod===period)));
      $('workout-period-reset').hidden=!override;
      $('workout-time-note').textContent=override?'':manualTime?'From start time':session?'From iPhone estimate':'';
      const assigned=session && (day.workoutLog?.entries || []).some(value=>value.id!==entry.id && value.exerciseAnchor!==null && value.exerciseAnchor>=session.start && value.exerciseAnchor<session.end);
      $('workout-exercise-help').hidden=!session;
      $('workout-exercise-help').textContent=session?(assigned?'Moves this time from another workout. ':'')+(manualTime?'Your start time is kept.':'Estimated start; confirm it matches.') : '';
    }
    activities(false);periodHelp();
    $('workout-category').onchange=()=>activities(true);$('workout-activity').onchange=customField;
    $('workout-time').oninput=periodHelp;$('workout-exercise').onchange=periodHelp;
    document.querySelectorAll('[data-workout-period]').forEach(button=>button.onclick=()=>{$('workout-period').value=$('workout-period').value===button.dataset.workoutPeriod?'':button.dataset.workoutPeriod;periodHelp();});
    $('workout-period-reset').onclick=()=>{$('workout-period').value='';periodHelp();};

    $('workout-cancel').onclick=()=>$('editor').close();
    async function save(remove=false) {
      try {
        if(state.failure || !navigator.onLine)throw new Error('Reconnect and finish any pending save before saving this workout.');
        const current=visibleDay();if(current.date!==day.date)throw new Error('The selected date changed. Close and reopen this workout.');
        const log=C.workoutLog(current),index=log.entries.findIndex(value=>value.id===entry.id);
        if(original && JSON.stringify(log.entries[index])!==JSON.stringify(original))throw new Error('This workout changed elsewhere. Close and reopen it before editing.');
        if(remove)log.entries.splice(index,1);
        else {const selected=$('workout-activity').value,activity=selected.startsWith('custom:')?'Other':selected,value={...entry,category:$('workout-category').value,activity,name:activity==='Other'?$('workout-custom').value.trim():'',durationMinutes:$('workout-duration').value===''?null:Number($('workout-duration').value),startTime:$('workout-time').value || null,periodOverride:$('workout-period').value || null,exerciseAnchor:$('workout-exercise').value?Number($('workout-exercise').value):null};const linked=sessions.find(session=>session.anchor===value.exerciseAnchor);if(linked)log.entries.forEach(other=>{if(other.id!==value.id && other.exerciseAnchor!==null && other.exerciseAnchor>=linked.start && other.exerciseAnchor<linked.end)other.exerciseAnchor=null;});if(index<0)log.entries.push(value);else log.entries[index]=value;}
        C.applyPatch(current,{workoutLog:log},state.settings,state.today);
        const saved=log.entries.find(value=>value.id===entry.id);
        if(!remove && saved.activity==='Other' && saved.name && $('workout-favorite').checked && !state.settings.customActivities[saved.category].includes(saved.name)) {
          const settings=C.clone(state.settings);settings.customActivities[saved.category].push(saved.name);C.validateSettings(settings);
          healthBusy=true;$('close-dialog').disabled=true;$('workout-form').querySelectorAll('button').forEach(button=>button.disabled=true);
          const result=await api('saveSettings',{baseRevision:settings.revision,settings});
          if(result.conflict){state.settings=C.validateSettings(result.settings);throw new Error('Settings changed elsewhere. Save again to keep your activity.');}
          state.settings=C.validateSettings(result.settings);
        }
        queueSave({workoutLog:log});$('editor').close();
      }catch(error){if($('workout-error'))$('workout-error').textContent=error.message;}finally{healthBusy=false;if($('workout-form')){$('close-dialog').disabled=false;$('workout-form').querySelectorAll('button').forEach(button=>button.disabled=false);}}
    }
    $('workout-form').onsubmit=event=>{event.preventDefault();save();};
    if($('workout-delete'))$('workout-delete').onclick=()=>{if(confirm('Remove this workout? All other entries for this day will stay.'))save(true);};
  }
  function editMetric(type) {
    const day=visibleDay(), weight=type==='weight', val=day.weightKg===null?'':C.asUnit(day.weightKg,state.settings.unit).toFixed(1);
    const fields=weight?`<div class="field"><label for="metric-value">Home-scale weight (${state.settings.unit})</label><input class="big-input" id="metric-value" type="number" inputmode="decimal" step=".1" min=".1" value="${val}" placeholder="Enter weight" required></div>`:sleepInputs('sleep',day.sleepMinutes,true);
    openDialog(dialogHead(weight?'Weight':'Sleep')+`<p class="tiny">${longDate(day.date,{weekday:'long',month:'long',day:'numeric'})}</p><form id="metric-form">${fields}<p id="metric-error" class="tiny danger" role="alert"></p><div class="dialog-actions"><button type="button" class="secondary" id="clear-metric">Clear</button><button class="primary">Done</button></div></form>`);
    $('clear-metric').onclick=()=>{queueSave(weight?{weightKg:null,weightStatus:'missing'}:{sleepMinutes:null});$('editor').close();};
    $('metric-form').onsubmit=e=>{e.preventDefault();try{
      const patch=weight?{weightKg:C.asKg(Number($('metric-value').value),state.settings.unit),weightStatus:'recorded'}:{sleepMinutes:readSleep('sleep')};
      C.applyPatch(day,patch,state.settings,state.today);
      if(weight){const last=state.days.filter(d=>d.weightKg!==null&&d.date<=day.date).sort((a,b)=>b.date.localeCompare(a.date))[0];if(last&&Math.abs(patch.weightKg-last.weightKg)>last.weightKg*.1&&!confirm('This weight is more than 10% different from your last reading. Save it?'))return;}
      queueSave(patch);$('editor').close();
    }catch(error){$('metric-error').textContent=error.message;}};
  }
  function bind() {
    document.querySelectorAll('[data-add-workout]').forEach(button=>button.onclick=()=>editWorkout(null,button.dataset.addWorkout));
    document.querySelectorAll('[data-edit-workout]').forEach(button=>button.onclick=()=>editWorkout(button.dataset.editWorkout));
    document.querySelectorAll('[data-jump]').forEach(button=>button.onclick=()=>{
      const title=$('log-'+button.dataset.jump+'-title');
      title.focus({preventScroll:true});
      title.scrollIntoView({block:'start',behavior:'instant'});
    });
    if($('setup-passkey'))$('setup-passkey').onclick=setupPasskey;
    if($('remove-passkeys'))$('remove-passkeys').onclick=removePasskeys;
    if($('lock-passkey'))$('lock-passkey').onclick=lockPrivatePage;
    if($('open-apple-health'))$('open-apple-health').onclick=()=>{safeNavigate(()=>state.tab='health');if(state.tab==='health')refreshHealthConnection();};
    if($('health-back-settings'))$('health-back-settings').onclick=()=>safeNavigate(()=>state.tab='settings');
    if($('health-import-sleep'))$('health-import-sleep').onclick=()=>openSleepImport('sleep');
    if($('health-import-steps'))$('health-import-steps').onclick=()=>openSleepImport('steps');
    if($('edit-steps'))$('edit-steps').onclick=editSteps;
    if($('health-export-weight'))$('health-export-weight').onclick=reviewHealthWeight;
    if($('health-pair'))$('health-pair').onclick=pairHealthPhone;
    if($('health-sync-refresh'))$('health-sync-refresh').onclick=refreshHealthConnection;
    if($('health-revoke'))$('health-revoke').onclick=disconnectHealthPhone;
    document.querySelectorAll('[data-health-direction]').forEach(input=>input.onchange=()=>changeHealthDirection(input));
    document.querySelectorAll('[data-rating]').forEach(button=>button.onclick=()=>queueSave({workoutRating:visibleDay().workoutRating===button.dataset.rating?null:button.dataset.rating}));
    document.querySelectorAll('[data-pattern-direction]').forEach(button=>button.onclick=()=>{patternState.direction=button.dataset.patternDirection;render();});
    if($('pattern-factor'))$('pattern-factor').onchange=e=>{patternState.factor=e.target.value;render();};
    document.querySelectorAll('[data-amount]').forEach(button=>button.onclick=()=>{
      const key=button.dataset.amount, value=button.dataset.value;
      queueSave({[key]:visibleDay()[key]===value?null:value});
    });
    if($('reconnect-google'))$('reconnect-google').onclick=e=>connectGoogle(e.currentTarget);
    if($('disconnect-google'))$('disconnect-google').onclick=logOut;
    if($('signout-all'))$('signout-all').onclick=()=>{
      if(state.queue.length||state.busy){toast('Finish your pending save first.');return;}
      openDialog(dialogHead('Log out all devices?')+'<p>This ends all remembered connections and passkey visits. Your saved log stays in your Sheet. Registered passkeys can still unlock a new visit; use Remove all passkeys to revoke them. Confirm with Google to continue.</p><p class="tiny danger" id="signout-error" role="alert"></p><button class="primary" id="signout-confirm">Confirm with Google</button>');
      $('signout-confirm').onclick=async e=>{e.currentTarget.disabled=true;authenticationBusy=true;try{await HealthConnection.signOutAll();clearSignedInPage('All devices are signed out.');}catch(error){$('signout-error').textContent=error.message;$('signout-confirm').disabled=false;}finally{authenticationBusy=false;}};
    };
    document.querySelectorAll('[data-habit]').forEach(b=>b.onclick=()=>{const day=visibleDay(),key=b.dataset.habit,current=C.EXERCISE.includes(key)?C.workoutLog(day).legacy[key]:day[key],done=C.EXERCISE.includes(key)?day.exerciseComplete:(C.SUPPLEMENTS.includes(key)||C.SLEEP_AIDS.includes(key))?C.complete(day):day.foodComplete;queueSave({[key]:current===true?(done?false:null):true});});
    document.querySelectorAll('[data-erin]').forEach(b=>b.onclick=()=>{const value=b.dataset.erin==='true';queueSave({erin:visibleDay().erin===value?null:value});});
    document.querySelectorAll('[data-quality]').forEach(b=>b.onclick=()=>queueSave({quality:visibleDay().quality===b.dataset.quality?null:b.dataset.quality}));
    document.querySelectorAll('[data-zyn]').forEach(b=>b.onclick=()=>queueSave({zyn:b.dataset.zyn==='true'}));
    document.querySelectorAll('[data-fasting]').forEach(b=>b.onclick=()=>{const option=C.FASTING_OPTIONS.find(o=>o.key===b.dataset.fasting),clear=C.fastingChoice(visibleDay())===option.key;queueSave({fastingHours:clear?null:option.hours,fastingRange:clear?null:option.range});});
    if($('edit-notes'))$('edit-notes').onclick=editNotes;
    if($('prev-day'))$('prev-day').onclick=()=>safeNavigate(()=>state.selected=C.addDays(state.selected,-1));
    if($('next-day'))$('next-day').onclick=()=>safeNavigate(()=>state.selected=C.addDays(state.selected,1));
    if($('selected-date'))$('selected-date').onchange=e=>safeNavigate(()=>{if(C.validDate(e.target.value)&&e.target.value<=state.today)state.selected=e.target.value;});
    if($('back-today'))$('back-today').onclick=()=>safeNavigate(()=>state.selected=state.today);
    if($('edit-weight'))$('edit-weight').onclick=()=>editMetric('weight');
    if($('edit-sleep'))$('edit-sleep').onclick=$('sleep-shortcut').onclick=()=>editMetric('sleep');
    if($('away'))$('away').onclick=()=>queueSave({weightKg:null,weightStatus:visibleDay().weightStatus==='away'?'missing':'away'});
    if($('finish-day'))$('finish-day').onclick=()=>{if(state.selected>=P.STEPS_START && visibleDay().steps===null)editSteps({finish:true});else queueSave({},'finish');};
    if($('retry-save'))$('retry-save').onclick=()=>{state.failure=null;render();pump();};
    document.querySelectorAll('[data-edit-date]').forEach(b=>b.onclick=()=>safeNavigate(()=>{state.selected=b.dataset.editDate;state.tab='today';}));
    if($('history-month'))$('history-month').onchange=e=>safeNavigate(()=>{if(P.validMonth(e.target.value)&&e.target.value<=state.today.slice(0,7))state.historyMonth=e.target.value;});
    document.querySelectorAll('[data-score-date]').forEach(b=>b.onclick=()=>{if(!snapshotOnly)openProgress(b.dataset.scoreDate);});
    document.querySelectorAll('[data-history-view]').forEach(b=>b.onclick=()=>safeNavigate(()=>state.historyView=b.dataset.historyView));
    if($('open-score-calendar'))$('open-score-calendar').onclick=()=>safeNavigate(()=>{state.historyMonth=state.selected.slice(0,7);state.historyView='calendar';state.tab='history';});
    if($('prev-month'))$('prev-month').onclick=()=>safeNavigate(()=>state.historyMonth=P.shiftMonth(state.historyMonth||state.today.slice(0,7),-1));
    if($('next-month'))$('next-month').onclick=()=>safeNavigate(()=>state.historyMonth=P.shiftMonth(state.historyMonth||state.today.slice(0,7),1));
    if($('delete-day'))$('delete-day').onclick=()=>{
      if(state.queue.length){toast('Wait for your save to finish.');return;}
      const day=savedDay(state.selected);
      openDialog(dialogHead('Delete this day?')+`<p>Remove the entries for ${longDate(day.date)}? Your other days will stay unchanged.</p><div class="dialog-actions"><button class="secondary" id="cancel-delete">Cancel</button><button class="primary" id="confirm-delete">Delete entries</button></div>`);
      $('cancel-delete').onclick=()=> $('editor').close();
      $('confirm-delete').onclick=async()=>{const b=$('confirm-delete');b.disabled=true;try{const r=await api('deleteDay',{date:day.date,baseRevision:day.revision});if(r.conflict){putDay(r.day);toast('This day changed. Review the latest entries before deleting.');}else{state.days=state.days.filter(d=>d.date!==day.date);toast('Entries deleted');}$('editor').close();render();}catch(e){b.disabled=false;toast(e.message);}};
    };
    if($('settings-form'))$('settings-form').onsubmit=savePreferences;
    if($('unit'))$('unit').onchange=e=>{
      const old=$('settings-form').dataset.unit||state.settings.unit,newUnit=e.target.value;
      ['goalWeight','rangeMin','rangeMax'].forEach(id=>{if($(id).value!=='')$(id).value=C.asUnit(C.asKg(Number($(id).value),old),newUnit).toFixed(1);});
      document.querySelectorAll('label[for=goalWeight],label[for=rangeMin],label[for=rangeMax]').forEach(l=>l.textContent=l.textContent.replace(/\((lb|kg)\)/,'('+newUnit+')'));
      $('settings-form').dataset.unit=newUnit;
    };
    if($('export-json'))$('export-json').onclick=()=>downloadBackup('json');
    if($('export-csv'))$('export-csv').onclick=()=>downloadBackup('csv');
    if($('restore'))$('restore').onclick=()=>{$('import-file').value='';$('import-file').click();};
  }
  function editSteps(options={}) {
    const day=visibleDay(),finish=options.finish===true;
    openDialog(dialogHead(finish?'Add steps to finish':'Daily steps')+`<p class="tiny">${longDate(day.date,{weekday:'long',month:'long',day:'numeric'})}</p><form id="steps-form"><div class="field"><label for="steps-value">Apple Fitness steps</label><input class="big-input" id="steps-value" type="number" inputmode="numeric" min="0" max="200000" step="1" value="${day.steps===null?'':day.steps}" placeholder="Enter steps" required></div><p class="tiny">${finish?'No step count has arrived for this day. Enter the number shown in Apple Fitness.':'Imported Watch steps may differ from Apple Fitness. Enter the Fitness total to correct it; future imports will keep your correction.'}</p>${day.date>=P.STEPS_START?'<p class="tiny">1 point per 1,000 steps, up to 10. Missing steps keep your score pending.</p>':''}<p class="tiny danger" id="steps-error" role="alert"></p><div class="dialog-actions"><button type="button" id="clear-steps" class="secondary">${finish?'Add later':'Clear'}</button><button class="primary">${finish?'Save & finish':'Done'}</button></div></form>`);
    $('clear-steps').onclick=()=>{if(finish)queueSave({},'finish');else queueSave({steps:null});$('editor').close();};
    $('steps-form').onsubmit=e=>{e.preventDefault();try{
      if($('steps-value').value.trim()==='')throw Error('Enter your step count, including 0 if you took no steps.');
      const patch={steps:Number($('steps-value').value)};C.applyPatch(day,patch,state.settings,state.today);
      if(finish)queueSave(patch,'finish');else queueSave(patch);$('editor').close();
    }catch(error){$('steps-error').textContent=error.message;}};
  }
  async function savePreferences(e) {
    e.preventDefault(); const form=e.target, f=new FormData(form), s=C.clone(state.settings), unit=f.get('unit');
    const number=name=>f.get(name)===''?null:Number(f.get(name));
    Object.assign(s,{displayName:String(f.get('displayName') ?? ''),unit,weightMode:f.get('weightMode'),timezone:String(f.get('timezone')).trim(),sportEnabled:f.has('sportEnabled'),weekStart:Number(f.get('weekStart')),exerciseGoal:number('exerciseGoal')});
    [['goalWeight','goalWeightKg'],['rangeMin','rangeMinKg'],['rangeMax','rangeMaxKg']].forEach(([field,key])=>s[key]=number(field)===null?null:C.asKg(number(field),unit));
    const b=$('save-settings');b.disabled=true;
    try{s.sleepGoalMinutes=readSleep('sleep-goal',true);C.validateSettings(s);const r=await api('saveSettings',{settings:s,baseRevision:state.settings.revision});if(!r.ok)throw new Error('Preferences changed elsewhere. Reload this page before saving.');state.settings=r.settings;state.today=r.today;state.lastSaved=true;render();toast('Preferences saved');}catch(error){b.disabled=false;$('settings-error').textContent=error.message;$('settings-error').hidden=false;}
  }
  async function downloadBackup(type) {
    try{const data=await api('exportData');let content,mime;
      if(type==='json'){content=JSON.stringify(data,null,2);mime='application/json';}
      else{content=[C.DAY_FIELDS.join(','),...data.days.map(d=>C.DAY_FIELDS.map(k=>C.csvCell(d[k])).join(','))].join('\r\n');mime='text/csv';}
      const url=URL.createObjectURL(new Blob([content],{type:mime}));const a=document.createElement('a');a.href=url;a.download=`daily-health-${state.today}.${type}`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);toast('Backup downloaded');
    }catch(error){toast(error.message);}
  }
  $('import-file').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{if(file.size>10_000_000)throw new Error('Choose a JSON export smaller than 10 MB.');const raw=JSON.parse(await file.text());const data=C.validateImport(raw,state.today);const missing=data.days.filter(d=>!state.days.some(x=>x.date===d.date)).length;
      openDialog(dialogHead('Restore backup')+`<p>${missing} missing days will be added. ${data.days.length-missing} existing dates will be skipped.</p><p class="outlook-note">${state.days.length===0?'This empty log will also restore your preferences and goal history.':'Your current entries and preferences will stay unchanged.'}</p><div class="dialog-actions"><button class="secondary" id="cancel-import">Cancel</button><button class="primary" id="confirm-import">Restore</button></div>`);
      $('cancel-import').onclick=()=> $('editor').close();
      $('confirm-import').onclick=async()=>{const b=$('confirm-import');b.disabled=true;try{const r=await api('importData',{data:raw});$('editor').close();await load();toast(`${r.added} days restored`);}catch(error){b.disabled=false;toast(error.message);}};
    }catch(error){toast(error.message);}
  };
  function load() {
    if(loadingLog)return loadingLog;
    const generation=connectionGeneration;
    snapshotFailed=false;if(snapshotOnly)updateStartupStatus();
    const pending=(async()=>{
      try{const data=await api('getBootstrap');if(generation!==connectionGeneration)return;state.workoutsReady=data.capabilities?.workouts===1;state.settings=C.validateSettings(data.settings);state.days=data.days.map(day=>({...C.blankDay(day.date),...day}));state.today=data.today;state.selected=snapshotOnly?state.today:state.selected||state.today;state.spreadsheetUrl=data.spreadsheetUrl;state.loaded=true;snapshotOnly=false;snapshotFailed=false;$('log-out').hidden=!pages;if(!privacyLocked)document.body.classList.remove('connection-locked');render();}
      catch(error){
        if(generation!==connectionGeneration)return;
        if(snapshotOnly){
          if(error.signIn){HealthConnection.forgetLocal();clearSignedInPage(error.message);}
          else{snapshotFailed=true;updateStartupStatus();}
          return;
        }
        if(pages&&(!state.loaded||privacyLocked)){showConnection(error.message);return;}
        $('main').innerHTML=`<div class="card"><h2>Couldn’t open your log</h2><p class="settings-intro">${escape(error.message)}</p><button id="reload" class="finish">Try again</button></div>`;$('reload').onclick=load;
      }
    })();
    loadingLog=pending;pending.finally(()=>{if(loadingLog===pending)loadingLog=null;});return pending;
  }
  $('log-out').onclick=logOut;
  $('open-settings').innerHTML=emoji('settings');$('open-settings').onclick=()=>safeNavigate(()=>state.tab=state.tab==='settings'?'today':'settings');
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=emoji(el.dataset.icon));
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>safeNavigate(()=>{state.tab=b.dataset.tab;if(state.tab==='today')state.selected=state.today;if(state.tab==='trends'&&!preview)api('recordForecast').catch(()=>{});}));
  document.querySelector('.brand').onclick=e=>{e.preventDefault();safeNavigate(()=>{state.tab='today';state.selected=state.today;});};
  window.addEventListener('beforeunload',e=>{if(state.queue.length||healthBusy){e.preventDefault();e.returnValue='';}});
  window.addEventListener('online',()=>{if(snapshotOnly)load();else if(state.failure?.retryable)toast('Back online. Retry your pending save.');});
  window.addEventListener('offline',()=>toast('Offline. Reconnect before saving changes.'));
  let lastResumeRefresh=0;
  document.addEventListener('visibilitychange',async()=>{
    if(document.hidden)return;
    if(privacyLocked)return;
    if(snapshotOnly){load();return;}
    if(document.hidden||!state.loaded||state.queue.length||state.busy||healthBusy||$('editor').open||Date.now()-lastResumeRefresh<15000)return;
    lastResumeRefresh=Date.now();
    const generation=connectionGeneration;
    const revisions=JSON.stringify(state.days.map(day=>[day.date,day.revision]));
    try{
      const latest=await api('getBootstrap');
      if(generation!==connectionGeneration||document.hidden||state.queue.length||state.busy||healthBusy||$('editor').open||JSON.stringify(state.days.map(day=>[day.date,day.revision]))!==revisions)return;
      if(state.selected===state.today)state.selected=latest.today;
      state.today=latest.today;state.days=latest.days;state.settings=latest.settings;render();
      if(state.tab==='health')refreshHealthConnection();
    }catch(error){if(error.signIn)toast('Reconnect Google to see your latest entries.');}
  });
  $('editor').addEventListener('cancel',e=>{if(healthBusy)e.preventDefault();});
  $('editor').addEventListener('close',()=>{if(!$('editor').open&&!healthBusy&&!privacyLocked){$('dialog-content').replaceChildren();healthReview=null;}});
  if(preview)$('preview-banner').hidden=false;
  if(pages){
    $('connect-google').onclick=e=>connectGoogle(e.currentTarget);
    $('unlock-passkey').onclick=unlockWithPasskey;
    window.addEventListener('pageshow',()=>{if(privacyLocked)showConnection('Your log is locked. Unlock to continue.');});
    setInterval(()=>{if(snapshotOnly&&!HealthConnection.rememberedUntil()){HealthConnection.forgetLocal();clearSignedInPage('Your connection expired. Sign in to open your log.');}else if(HealthConnection.passkeyExpires()&&Date.now()>=HealthConnection.passkeyExpires())lockPrivatePage();},1000);
    window.addEventListener('storage',e=>{if((e.key===HealthConnection.storageKey&&e.newValue===null)||e.key===HealthConnection.passkeyStorageKey||e.key===null){HealthConnection.forgetLocal();clearSignedInPage('Your connection changed in another window. Unlock or connect Google to open your log.');}});
    if(HealthConnection.restore()){if(!showSavedLog())showConnection('Opening your log…');load();}else showConnection();
  }
  else load();
})();
