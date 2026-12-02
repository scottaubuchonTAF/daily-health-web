/* Shared pure rules. Used unchanged in the browser, Apps Script, and tests. */
var HealthCore = (function () {
  'use strict';
  const VERSION = 12;
  const WORKOUT_ACTIVITIES = {lift:['Lift'],cardio:['Walk','Electric Bike','Bike','Run','Treadmill','Other'],sport:['Outdoor Golf','Simulator Golf','Pickleball','Other']};
  const WORKOUT_ICONS = {Lift:'🏋️',Walk:'🚶','Electric Bike':'⚡',Bike:'🚲',Run:'🏃',Treadmill:'👟','Outdoor Golf':'⛳','Simulator Golf':'🏌️',Pickleball:'🏓',Other:'➕'};
  const WORKOUT_PERIODS = {morning:{label:'Morning',icon:'🌅'},midday:{label:'Midday',icon:'☀️'},evening:{label:'Evening',icon:'🌙'}};
  function workoutPeriod(entry) { return entry.periodOverride || (entry.startTime ? Number(entry.startTime.slice(0,2)) < 11 ? 'morning' : Number(entry.startTime.slice(0,2)) < 17 ? 'midday' : 'evening' : null); }
  function workoutName(entry) { return entry.activity === 'Other' && entry.name ? entry.name : entry.activity; }
  function workoutLog(day) { return day.workoutLog ? clone(day.workoutLog) : {version:1,entries:[],legacy:Object.fromEntries(EXERCISE.map(key=>[key,day[key] ?? null]))}; }
  function workoutFlags(log) { return Object.fromEntries(EXERCISE.map(key=>[key,log.entries.some(entry=>entry.category===key) ? true : log.legacy[key]])); }
  function validateWorkoutLog(log) {
    if(log == null)return;
    assert(log && typeof log==='object' && !Array.isArray(log) && log.version===1 && Object.keys(log).every(key=>['version','entries','legacy'].includes(key)), 'Invalid workout log.');
    assert(Array.isArray(log.entries) && log.entries.length<=32, 'A day supports up to 32 workouts.');
    assert(log.legacy && Object.keys(log.legacy).length===3 && EXERCISE.every(key=>log.legacy[key]===null || typeof log.legacy[key]==='boolean'), 'Invalid previous workout categories.');
    const validId=id=>typeof id==='string' && /^[A-Za-z0-9_-]{1,80}$/.test(id);
    const ids=new Set();
    for(const entry of log.entries) {
      assert(entry && typeof entry==='object' && !Array.isArray(entry) && Object.keys(entry).every(key=>['id','category','activity','name','durationMinutes','startTime','periodOverride','exerciseAnchor'].includes(key)), 'Invalid workout entry.');
      assert(validId(entry.id) && !ids.has(entry.id), 'Duplicate workout.');ids.add(entry.id);
      assert(EXERCISE.includes(entry.category) && WORKOUT_ACTIVITIES[entry.category].includes(entry.activity), 'Choose a workout category and activity.');
      assert(typeof entry.name==='string' && entry.name.length<=80 && !/[\u0000-\u001f\u007f]/.test(entry.name) && (entry.activity==='Other' || entry.name===''), 'Keep a custom activity name to 80 characters.');
      nullableNumber(entry.durationMinutes,0.1,1440,'Workout duration must be greater than zero and at most 1,440 minutes.');
      assert(entry.startTime===null || (typeof entry.startTime==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(entry.startTime)), 'Enter a valid workout start time.');
      assert(entry.periodOverride===null || Object.hasOwn(WORKOUT_PERIODS,entry.periodOverride), 'Choose morning, midday, or evening.');
      assert(entry.exerciseAnchor===null || (Number.isSafeInteger(entry.exerciseAnchor) && entry.exerciseAnchor>0),'Invalid exercise link.');
    }
    assert(JSON.stringify(log).length<40000,'This workout log is too large to save.');
  }
  // Preserve the original category-only history and keep daily scores counting days, not sessions.
  function reconcileWorkouts(old,next,patch) {
    if(!next.workoutLog)return;
    const log=clone(next.workoutLog);validateWorkoutLog(log);
    EXERCISE.forEach(key=>{if(Object.hasOwn(patch,key))log.legacy[key]=patch[key];});
    if(next.exerciseComplete)EXERCISE.forEach(key=>{if(log.legacy[key]===null && !log.entries.some(entry=>entry.category===key))log.legacy[key]=false;});
    next.workoutLog=log;Object.assign(next,workoutFlags(log));
  }
  function validateExerciseData(data) {
    if(data==null)return;
    assert(data && data.version===1 && Object.keys(data).every(key=>['version','samples'].includes(key)) && Array.isArray(data.samples) && data.samples.length<=1500 && JSON.stringify(data).length<45000,'Invalid exercise samples or too many samples for one day.');
    let end=-Infinity,total=0;
    for(const row of data.samples) {
      assert(Array.isArray(row) && row.length===4 && Number.isSafeInteger(row[0]) && row[0]>0 && Number.isSafeInteger(row[1]) && row[1]>row[0] && row[1]-row[0]<=86400000 && Number.isFinite(row[2]) && row[2]>0 && row[2]<=((row[1]-row[0])/60000)+0.02 && typeof row[3]==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(row[3]),'Invalid exercise timing or minutes.');
      assert(row[0]>=end,'Exercise samples overlap. Filter the Shortcut to one source; overlapping values were not added.');end=row[1];total+=row[2];
    }
    assert(total<=1500,'Exercise samples exceed a full day.');
  }
  function exerciseSessions(day) {
    const result=[];
    for(const row of day.exerciseData?.samples || []) {
      let session=result.at(-1);
      if(!session || row[0]-session.end>10*60000){session={anchor:row[0],start:row[0],end:row[1],startTime:row[3],minutes:0};result.push(session);}
      session.end=row[1];session.minutes+=row[2];
    }
    return result.map(session=>({...session,minutes:Math.round(session.minutes*10)/10,reliable:session.minutes>=5 && session.end-session.start<=3*3600000}));
  }
  function workoutDetails(entry,day) {
    const session=entry.exerciseAnchor===null?null:exerciseSessions(day).find(value=>entry.exerciseAnchor>=value.start && entry.exerciseAnchor<value.end);
    const shared=session && (day.workoutLog?.entries || []).filter(value=>value.exerciseAnchor!==null && value.exerciseAnchor>=session.start && value.exerciseAnchor<session.end).length>1;
    const usable=session && session.reliable && !shared;
    const startTime=entry.startTime || (usable?session.startTime:null);
    return {startTime,period:workoutPeriod({...entry,startTime}),exerciseMinutes:usable?session.minutes:null,estimatedStart:!entry.startTime && !!usable,needsReview:entry.exerciseAnchor!==null && !usable,session};
  }
  function workoutTotals(day) {
    const entries=day.workoutLog?.entries || [];let actualMinutes=0,estimatedMinutes=0,unknown=0;
    for(const entry of entries){if(entry.durationMinutes!==null)actualMinutes+=entry.durationMinutes;else {const minutes=workoutDetails(entry,day).exerciseMinutes;if(minutes!==null)estimatedMinutes+=minutes;else unknown++;}}
    return {count:entries.length,actualMinutes:Math.round(actualMinutes*10)/10,estimatedMinutes:Math.round(estimatedMinutes*10)/10,unknown,exerciseMinutes:day.exerciseData?Math.round(day.exerciseData.samples.reduce((sum,row)=>sum+row[2],0)*10)/10:null};
  }
  const NOTES_LIMIT = 1000;
  const FASTING_HOURS = [0, 16, 24];
  const FASTING_RANGES = ['16to20', '20to24'];
  const FASTING_OPTIONS = [
    {key:'0',hours:0,range:null,label:'No fasting'},
    {key:'16',hours:16,range:null,label:'16 hours'},
    {key:'16to20',hours:null,range:'16to20',label:'16–20 hours'},
    {key:'20to24',hours:null,range:'20to24',label:'20–24 hours'},
    {key:'24',hours:24,range:null,label:'24 hours'}
  ];
  const WORKOUT_RATINGS = ['great', 'average', 'poor'];
  const DRINK_RANGES = ['1-3', '4-6', '7+'];
  const WATER_RANGES = ['0', 'under50', '50to100', 'over100'];
  const FOOD = ['fruit', 'veggie', 'protein', 'beer', 'margarita', 'chipsPretzels', 'sweets', 'ateOut'];
  const EXERCISE = ['lift', 'cardio', 'sport'];
  const OTHER = ['zyn'];
  const SUPPLEMENTS = ['proteinShake', 'collagen', 'creatine'];
  const SUPPLEMENT_LABELS = {proteinShake:'Protein shake',collagen:'Collagen',creatine:'Creatine'};
  const SLEEP_AIDS = ['melatonin', 'gummy', 'nyquil'];
  const SLEEP_AID_LABELS = {melatonin:'Melatonin',gummy:'Gummy',nyquil:'NyQuil'};
  const HABITS = [...EXERCISE, ...FOOD, ...OTHER, ...SUPPLEMENTS, ...SLEEP_AIDS, 'erin'];
  // New columns go at the end so existing Sheet rows and older clients keep their positions.
  const DAY_FIELDS = ['date', 'revision', 'mutationId', 'createdAt', 'updatedAt', 'weightKg', 'weightStatus', 'sleepMinutes', 'quality', ...EXERCISE, ...FOOD, ...OTHER, 'foodComplete', 'exerciseComplete', 'otherComplete', 'alcoholDrinks', 'waterOzRange', 'workoutRating', 'steps', 'fastingHours', 'notes', 'fastingRange', 'proteinShake', 'collagen', 'creatine', 'erin', 'melatonin', 'gummy', 'nyquil', 'workoutLog', 'exerciseData'];
  const EDITABLE = ['weightKg', 'weightStatus', 'sleepMinutes', 'quality', ...HABITS, 'alcoholDrinks', 'waterOzRange', 'workoutRating', 'steps', 'fastingHours', 'notes', 'fastingRange', 'workoutLog', 'exerciseData'];
  const DEFAULTS = { schemaVersion: VERSION, revision: 0, unit: 'lb', timezone: 'America/New_York', weekStart: 1, sportEnabled: false, weightMode: 'lose', goalWeightKg: null, rangeMinKg: null, rangeMaxKg: null, sleepGoalMinutes: null, exerciseGoal: null, displayName: 'Scott', customActivities:{cardio:[],sport:[]} };
  const clone = x => JSON.parse(JSON.stringify(x));
  function assert(ok, message) { if (!ok) throw new Error(message); }
  function validDate(date) {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    const d = new Date(date + 'T12:00:00Z');
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === date && date >= '1900-01-01';
  }
  function today(timezone = DEFAULTS.timezone, now = new Date()) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  }
  function addDays(date, n) { assert(validDate(date), 'Choose a valid date.'); const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function distance(a, b) { return Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 86400000); }
  function blankDay(date) { return Object.assign({ date, revision: 0, mutationId: '', createdAt: '', updatedAt: '', weightKg: null, weightStatus: 'missing', sleepMinutes: null, quality: null, alcoholDrinks: null, waterOzRange: null, workoutRating: null, steps: null, fastingHours: null, notes: '', fastingRange:null, workoutLog:null, exerciseData:null, foodComplete: false, exerciseComplete: false, otherComplete: false }, Object.fromEntries(HABITS.map(k => [k, null]))); }
  function fastingChoice(day) { return day.fastingRange || (day.fastingHours == null ? null : String(day.fastingHours)); }
  function fastingLabel(day, compact=false) {
    const choice=fastingChoice(day);
    if(choice===null)return null;
    if(choice==='0')return 'No fasting';
    const duration=choice==='16to20'?'16–20':choice==='20to24'?'20–24':choice;
    return duration+(compact?'h fast':'-hour fast');
  }
  function hasWorkout(day) { return !!day && EXERCISE.some(key => day[key] === true); }
  function complete(day) { return !!(day.foodComplete && day.exerciseComplete && day.otherComplete); }
  function hasContent(day) { return !!(day && (day.weightKg !== null || day.weightStatus === 'away' || day.sleepMinutes !== null || day.steps != null || day.fastingHours != null || day.fastingRange != null || !!day.notes || !!day.exerciseData || day.quality !== null || day.alcoholDrinks != null || day.waterOzRange != null || HABITS.some(k => day[k] !== null) || complete(day))); }
  function csvCell(value) {
    let text = value && typeof value==='object' ? JSON.stringify(value) : String(value ?? '');
    if (typeof value === 'string' && (/^[\s\uFEFF]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text))) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }
  function asKg(n, unit) { return unit === 'lb' ? n / 2.2046226218 : n; }
  function asUnit(n, unit) { return unit === 'lb' ? n * 2.2046226218 : n; }
  function formatWeight(n, unit) { return n === null || !Number.isFinite(n) ? '—' : asUnit(n, unit).toFixed(1); }
  function nullableNumber(n, min, max, label) { assert(n === null || (typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max), label); }
  function validateDay(day, lastDate) {
    validateWorkoutLog(day.workoutLog);
    validateExerciseData(day.exerciseData);
    if(day.workoutLog)assert(EXERCISE.every(key=>day[key]===workoutFlags(day.workoutLog)[key]),'Workout categories do not match the saved workouts.');
    assert(validDate(day.date) && (!lastDate || day.date <= lastDate), 'Choose today or a previous day.');
    nullableNumber(day.weightKg, 0.1, 1000, 'Enter a positive weight.');
    nullableNumber(day.sleepMinutes, 0, 1440, 'Sleep must be between 0 and 24 hours.');
    assert(day.sleepMinutes === null || Number.isInteger(day.sleepMinutes), 'Enter sleep to the nearest minute.');
    nullableNumber(day.steps, 0, 200000, 'Steps must be between 0 and 200,000.');
    assert(day.steps === null || Number.isInteger(day.steps), 'Enter a whole number of steps.');
    assert(day.fastingHours === null || FASTING_HOURS.includes(day.fastingHours), 'Choose No fasting, 16 hours, or 24 hours.');
    assert(day.fastingRange === null || FASTING_RANGES.includes(day.fastingRange), 'Choose 16–20 hours or 20–24 hours.');
    assert(day.fastingHours === null || day.fastingRange === null, 'Choose one fasting option.');
    assert(typeof day.notes === 'string' && day.notes.length <= NOTES_LIMIT, 'Keep notes to 1,000 characters or fewer.');
    assert(['missing', 'recorded', 'away'].includes(day.weightStatus), 'Invalid weight status.');
    assert((day.weightStatus === 'recorded') === (day.weightKg !== null), 'Recorded weight needs a value; skipped weight must be blank.');
    assert([null, 'healthy', 'unhealthy'].includes(day.quality), 'Choose Healthy or Unhealthy.');
    assert(day.alcoholDrinks === null || DRINK_RANGES.includes(day.alcoholDrinks), 'Choose 1–3, 4–6, or 7+ drinks.');
    assert(day.waterOzRange === null || WATER_RANGES.includes(day.waterOzRange), 'Choose a water amount.');
    assert(day.workoutRating === null || WORKOUT_RATINGS.includes(day.workoutRating), 'Choose Great, Average, or Poor.');
    assert(day.workoutRating === null || hasWorkout(day), 'Select your exercise before grading your workout.');
    HABITS.forEach(k => assert(day[k] === null || typeof day[k] === 'boolean', 'Invalid habit: ' + k));
    ['foodComplete', 'exerciseComplete', 'otherComplete'].forEach(k => assert(typeof day[k] === 'boolean', 'Invalid completion state.'));
    assert(!day.foodComplete || FOOD.every(k => typeof day[k] === 'boolean'), 'Finished food entries must include explicit yes/no values.');
    assert(!day.otherComplete || typeof day.zyn === 'boolean', 'Finished Zyn entry must include yes/no.');
    assert(!day.exerciseComplete || ['lift', 'cardio'].every(k => typeof day[k] === 'boolean'), 'Finished exercise entries must include yes/no.');
    return day;
  }
  function applyPatch(day, patch, settings, lastDate, action) {
    assert(patch && typeof patch === 'object' && !Array.isArray(patch), 'Invalid update.');
    const next = { ...blankDay(day.date), ...clone(day) };
    Object.keys(patch).forEach(k => { assert(EDITABLE.includes(k), 'Unknown field: ' + k); next[k] = patch[k]; });
    assert(!day.workoutLog || next.workoutLog!==null,'Remove individual workouts instead of clearing the workout history.');
    reconcileWorkouts(day,next,patch);
    // Exact durations and ranges are alternatives, including edits from older clients.
    if(Object.hasOwn(patch,'fastingHours')&&!Object.hasOwn(patch,'fastingRange'))next.fastingRange=null;
    if(Object.hasOwn(patch,'fastingRange')&&!Object.hasOwn(patch,'fastingHours'))next.fastingHours=null;
    // Removing the last exercise also clears its grade; old clients preserve grades on unrelated edits.
    if (!hasWorkout(next) && [...EXERCISE,'workoutLog'].some(key => Object.hasOwn(patch, key)) && !Object.hasOwn(patch, 'workoutRating')) next.workoutRating = null;
    if (action === 'finish') {
      [...FOOD, ...OTHER, ...SUPPLEMENTS, ...SLEEP_AIDS, 'lift', 'cardio', ...(settings.sportEnabled ? ['sport'] : [])].forEach(k => { if (next[k] === null) next[k] = false; });
      next.foodComplete = next.exerciseComplete = next.otherComplete = true;
      if(next.workoutLog)EXERCISE.forEach(key=>{if(next.workoutLog.legacy[key]===null && !next.workoutLog.entries.some(entry=>entry.category===key))next.workoutLog.legacy[key]=next[key];});
    } else assert(!action, 'Unknown update action.');
    return validateDay(next, lastDate);
  }
  function validateSettings(input) {
    const result = { ...clone(DEFAULTS), ...input };
    assert(result.customActivities && Object.keys(result.customActivities).length===2 && ['cardio','sport'].every(key=>Array.isArray(result.customActivities[key]) && result.customActivities[key].length<=50 && new Set(result.customActivities[key]).size===result.customActivities[key].length && result.customActivities[key].every(name=>typeof name==='string' && name.trim()===name && name.length>0 && name.length<=80 && !/[\u0000-\u001f\u007f]/.test(name))),'Save up to 50 custom activities per category, using names of 1–80 characters.');
    Object.keys(input).forEach(k => assert(Object.hasOwn(DEFAULTS, k), 'Unknown setting: ' + k));
    assert(typeof result.displayName === 'string', 'Enter a name using text.');
    result.displayName = result.displayName.trim().replace(/\s+/g, ' ');
    assert(result.displayName.length <= 60 && !/[\u0000-\u001f\u007f]/.test(result.displayName), 'Keep your name to 60 characters or fewer.');
    assert(['lb', 'kg'].includes(result.unit), 'Choose pounds or kilograms.');
    assert(['lose', 'maintain'].includes(result.weightMode), 'Choose losing or maintaining.');
    assert([0, 1].includes(result.weekStart), 'Invalid week start.');
    assert(typeof result.sportEnabled === 'boolean', 'Invalid sport setting.');
    try { new Intl.DateTimeFormat('en', { timeZone: result.timezone }).format(); } catch (_) { throw new Error('Enter a valid timezone, such as America/New_York.'); }
    ['goalWeightKg', 'rangeMinKg', 'rangeMaxKg'].forEach(k => nullableNumber(result[k], 0.1, 1000, 'Weight goals must be positive.'));
    assert((result.rangeMinKg === null) === (result.rangeMaxKg === null), 'Enter both maintenance bounds, or leave both empty.');
    assert(result.rangeMinKg === null || result.rangeMinKg < result.rangeMaxKg, 'Maintenance minimum must be below maximum.');
    nullableNumber(result.sleepGoalMinutes, 1, 1440, 'Sleep goal must be greater than 0 and at most 24 hours.');
    nullableNumber(result.exerciseGoal, 1, 7, 'Exercise goal must be 1 to 7 days.');
    assert(result.exerciseGoal === null || Number.isInteger(result.exerciseGoal), 'Exercise goal must be a whole number of days.');
    result.schemaVersion = VERSION;
    return result;
  }
  function weekDates(date, weekStart = 1) { const dow = new Date(date + 'T12:00:00Z').getUTCDay(); const start = addDays(date, -((dow - weekStart + 7) % 7)); return Array.from({ length: 7 }, (_, i) => addDays(start, i)); }
  function weekly(days, date, settings) {
    const byDate = Object.fromEntries(days.map(d => [d.date, d]));
    const dates = weekDates(date, settings.weekStart);
    const rows = dates.filter(d => d <= date).map(d => byDate[d]).filter(Boolean);
    return { dates, completed: rows.filter(complete).length, active: rows.filter(d => EXERCISE.some(k => d[k] === true)).length, weighed: rows.filter(d => d.weightKg !== null).length, sleep: rows.filter(d => d.sleepMinutes !== null).length, elapsed: dates.filter(d => d <= date).length };
  }
  function streak(days, key, date) {
    const map = Object.fromEntries(days.map(d => [d.date, d]));
    let cursor = date, count = 0;
    if (map[cursor] && map[cursor][key] === false) return { count: 0, interruptedByMissing: false };
    if (!map[cursor] || map[cursor][key] !== true) cursor = addDays(cursor, -1);
    while (map[cursor] && map[cursor][key] === true) { count++; cursor = addDays(cursor, -1); }
    return { count, interruptedByMissing: !map[cursor] || map[cursor][key] === null };
  }
  function weightSeries(days) {
    const rows = days.filter(d => d.weightKg !== null).sort((a, b) => a.date.localeCompare(b.date));
    return rows.map(d => { const values = rows.filter(x => x.date <= d.date && distance(x.date, d.date) < 7).map(x => x.weightKg); return { date: d.date, weight: d.weightKg, average: values.length >= 3 ? values.reduce((a, b) => a + b, 0) / values.length : null, count: values.length }; });
  }
  function forecast(days, date) {
    const rows = days.filter(d => d.weightKg !== null && d.date <= date && distance(d.date, date) < 42).sort((a, b) => a.date.localeCompare(b.date));
    if (rows.length < 14 || distance(rows[0]?.date || date, rows.at(-1)?.date || date) < 20) return { ready: false, reason: 'Building your baseline', detail: 'An outlook appears after 14 weigh-ins across at least 21 days.' };
    if (distance(rows.at(-1).date, date) > 7) return { ready: false, reason: 'Add a recent weigh-in', detail: 'Your last reading is more than a week old.' };
    const recent = rows.filter(d => distance(d.date, date) < 28);
    if (recent.length < 10) return { ready: false, reason: 'A few more readings', detail: 'Recent weigh-ins are too spread out for a useful outlook.' };
    const xs = recent.map(d => distance(date, d.date)), ys = recent.map(d => d.weightKg);
    const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
    const denom = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
    const slope = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / denom;
    const intercept = my - slope * mx;
    const spread = Math.sqrt(ys.reduce((s, y, i) => s + (y - (intercept + slope * xs[i])) ** 2, 0) / Math.max(1, ys.length - 2));
    // A damped trend avoids extrapolating a full noisy short-term slope.
    const estimate = intercept + 0.5 * slope * 4;
    const band = Math.max(0.4, spread * 2);
    return { ready: true, estimateKg: estimate, lowerKg: estimate - band, upperKg: estimate + band, weeklyChangeKg: slope * 7, dataThrough: rows.at(-1).date, modelVersion: 'damped-trend-v1', detail: 'Preliminary next-7-day average if recent patterns continue. Range reflects recent variability; it is not a calibrated confidence interval.' };
  }
  function validateImport(data, lastDate) {
    assert(data && Number.isInteger(data.schemaVersion) && data.schemaVersion >= 1 && data.schemaVersion <= VERSION && Array.isArray(data.days), 'Choose a Daily Health JSON export (version 1 through ' + VERSION + ').');
    assert(data.days.length <= 20000, 'This import contains too many days.');
    const seen = new Set();
    const days = data.days.map(raw => {
      assert(raw && typeof raw === 'object' && !Array.isArray(raw), 'Invalid day in import.');
      const d = { ...blankDay(raw.date) };
      [...EDITABLE, 'foodComplete', 'exerciseComplete', 'otherComplete'].forEach(k => { if (Object.hasOwn(raw, k)) d[k] = raw[k]; });
      assert(!seen.has(d.date), 'Duplicate date in import: ' + d.date); seen.add(d.date); validateDay(d, lastDate);
      // Import data, not untrusted sheet formulas or runtime metadata.
      d.createdAt = typeof raw.createdAt === 'string' && /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(raw.createdAt) ? raw.createdAt : '';
      return d;
    });
    const settings = validateSettings(data.settings || DEFAULTS);
    return { schemaVersion: VERSION, days, settings };
  }
  // Only explicit Erin answers and recorded outcomes belong in a comparison.
  function erinPatterns(days, date) {
    const rows = days.filter(d => validDate(d.date) && d.date <= date && distance(d.date, date) < 90);
    return [true, false].map(value => {
      const days = rows.filter(d => d.erin === value);
      const quality = days.filter(d => ['healthy', 'unhealthy'].includes(d.quality));
      const exercise = days.filter(d => hasWorkout(d) || d.exerciseComplete === true);
      return { withErin: value, count: days.length,
        unhealthy: { count: quality.filter(d => d.quality === 'unhealthy').length, logged: quality.length },
        noWorkout: { count: exercise.filter(d => !hasWorkout(d)).length, logged: exercise.length } };
    });
  }
  // Pair exact calendar dates. Never bridge a missing day or infer a missing habit.
  function workoutPatterns(days, date, direction = 'before', factor = 'sleep') {
    const factors = ['sleep', 'steps', 'fasting', 'alcohol', 'water', 'quality', ...FOOD.filter(k => !['beer', 'margarita'].includes(k)), 'zyn'];
    assert(['before', 'after'].includes(direction) && factors.includes(factor), 'Choose a workout comparison.');
    const rows = days.filter(d => validDate(d.date) && d.date <= date);
    const byDate = new Map(rows.map(d => [d.date, d]));
    const workouts = rows.filter(d => distance(d.date, date) < 90 && hasWorkout(d) && WORKOUT_RATINGS.includes(d.workoutRating));
    const score = { poor: 1, average: 2, great: 3 };
    const waterNames = { '0': '0 oz', under50: 'Under 50 oz', '50to100': '50–100 oz', over100: 'Over 100 oz' };
    const alcohol = day => day.alcoholDrinks != null || day.beer === true || day.margarita === true ? true : day.foodComplete && day.beer === false && day.margarita === false ? false : null;
    function beforeGroup(day) {
      if (!day) return null;
      if (factor === 'sleep') return day.sleepMinutes == null ? null : day.sleepMinutes < 360 ? 'Under 6h sleep' : day.sleepMinutes < 480 ? '6–under 8h sleep' : '8h+ sleep';
      if (factor === 'steps') return day.steps == null ? null : day.steps < 5000 ? 'Under 5,000 steps' : day.steps < 10000 ? '5,000–9,999 steps' : '10,000+ steps';
      if (factor === 'fasting') return fastingLabel(day);
      if (factor === 'water') return waterNames[day.waterOzRange] || null;
      if (factor === 'alcohol') return alcohol(day) === null ? null : alcohol(day) === false ? 'No alcohol logged' : DRINK_RANGES.includes(day.alcoholDrinks) ? day.alcoholDrinks.replace('-', '–') + ' drinks' : 'Alcohol · amount unlogged';
      if (factor === 'quality') return day.quality === 'healthy' ? 'Healthy day' : day.quality === 'unhealthy' ? 'Unhealthy day' : null;
      return day[factor] === true ? 'Yes' : day[factor] === false ? 'No' : null;
    }
    function afterValue(day) {
      if (!day) return null;
      if (factor === 'sleep') return day.sleepMinutes == null ? null : day.sleepMinutes / 60;
      if (factor === 'steps') return day.steps == null ? null : day.steps;
      if (factor === 'fasting') return fastingChoice(day) === null ? null : fastingChoice(day) === '0' ? 0 : 100;
      if (factor === 'water') return WATER_RANGES.includes(day.waterOzRange) ? (['50to100', 'over100'].includes(day.waterOzRange) ? 100 : 0) : null;
      const value = factor === 'alcohol' ? alcohol(day) : factor === 'quality' ? day.quality === 'healthy' ? true : day.quality === 'unhealthy' ? false : null : day[factor];
      return value === true ? 100 : value === false ? 0 : null;
    }
    const grouped = new Map();
    for (const workout of workouts) {
      const pairedDate = addDays(workout.date, direction === 'after' ? 1 : factor === 'sleep' ? 0 : -1);
      const day = byDate.get(pairedDate);
      const key = direction === 'before' ? beforeGroup(day) : workout.workoutRating;
      const value = direction === 'before' ? score[workout.workoutRating] : afterValue(day);
      if (key === null || value === null) continue;
      if (!grouped.has(key)) grouped.set(key, { key, count: 0, total: 0, great: 0 });
      const group = grouped.get(key); group.count++; group.total += value; group.great += workout.workoutRating === 'great' ? 1 : 0;
    }
    const groups = [...grouped.values()].map(g => ({ key: g.key, count: g.count, mean: g.total / g.count, greatPercent: g.great / g.count * 100 }));
    if (direction === 'after') groups.sort((a,b) => WORKOUT_RATINGS.indexOf(a.key) - WORKOUT_RATINGS.indexOf(b.key));
    return { direction, factor, ratedCount: workouts.length, pairedCount: groups.reduce((n,g) => n + g.count, 0), groups, minimum: 3, ready: groups.filter(g => g.count >= 3).length >= 2 };
  }
  return { VERSION, WORKOUT_ACTIVITIES, WORKOUT_ICONS, WORKOUT_PERIODS, exerciseSessions, workoutDetails, workoutTotals, validateExerciseData, workoutPeriod, workoutName, workoutLog, workoutFlags, validateWorkoutLog, SUPPLEMENTS, SUPPLEMENT_LABELS, SLEEP_AIDS, SLEEP_AID_LABELS, NOTES_LIMIT, FASTING_HOURS, FASTING_RANGES, FASTING_OPTIONS, fastingChoice, fastingLabel, WORKOUT_RATINGS, DRINK_RANGES, WATER_RANGES, FOOD, EXERCISE, OTHER, HABITS, DAY_FIELDS, DEFAULTS, EDITABLE, clone, assert, today, validDate, addDays, distance, blankDay, complete, hasWorkout, hasContent, csvCell, asKg, asUnit, formatWeight, applyPatch, validateDay, validateSettings, validateImport, weekDates, weekly, streak, weightSeries, forecast, workoutPatterns, erinPatterns };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = HealthCore;
