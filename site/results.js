'use strict';
// Derive every ABC comparison and timing from the same matched runs.
window.abcResults = (() => {
  const pairs=window.ABC_PAIRS;
  function summarize(rows) {
    const count=rows.length;
    const total=k=>rows.reduce((s,r)=>s+r[k],0);
    const bare=total('bare'), assisted=total('assisted');
    return {count,bare,assisted,baseRate:100*bare/count,rate:100*assisted/count,
      questions:total('questions'),timeouts:total('unanswered')};
  }
  const tasks=ABC_TASKS.map((_,i)=>summarize(pairs.filter(r=>r.task===i)));
  const events=pairs.flatMap(r=>r.inputs.filter(e=>e[0]==='point')
    .map(([,camera,chunk,planned_ms,issued_ms])=>({row:r.row,camera,chunk,planned_ms,issued_ms})));
  function timing(key) {
    const values=events.map(e=>e[key]).sort((a,b)=>a-b);
    const n=values.length, mid=Math.floor(n/2);
    return {mean:Math.round(values.reduce((s,v)=>s+v,0)/n),
      median:Number(((values[mid]+values[n-1-mid])/2).toFixed(2))};
  }
  return {...summarize(pairs),tasks,events,proposal:timing('planned_ms'),receipt:timing('issued_ms'),
    gains:pairs.filter(p=>!p.bare&&p.assisted), regressions:pairs.filter(p=>p.bare&&!p.assisted).length,
    noInput:pairs.filter(p=>!p.inputs.length).length,inputs:pairs.flatMap(p=>p.inputs).length,
    // Cabinet multiplicity is reported only at cohort level, not in the tuples.
    single:{success:7,count:7}};
})();
