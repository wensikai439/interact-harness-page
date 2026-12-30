'use strict';
window.createPiModules = function ({ $, tr, onLanguage }) {
  function bind(root,render) {
    const buttons=[...document.querySelectorAll(root+' button')];
    let index=0;
    buttons.forEach((b,i)=>b.onclick=()=>{
      buttons.forEach(x=>x.setAttribute('aria-pressed',x===b));
      render(index=i,true);
    });
    render(index,false);
    onLanguage(()=>render(index,false));
  }
  const films=[
  [
    "指导抓取蓝色玩具车",
    "Guide a toy-car grasp",
    "./qwen%20harness/demo/Qwen-Interact-Steer.mp4?v=20261225v10",
    "./qwen%20harness/docs/interact-steer.jpg?v=20261225v10",
    "观看重点：留意点选标记、提问与回答出现后，夹爪如何调整位置。",
    "Watch for: Watch the click markers and questions, and how the gripper changes position after a response."
  ],
  [
    "再次抓取，对比经验用法",
    "Grasp again: compare memory use",
    "./qwen%20harness/demo/Qwen-Dirty-L4.mp4?v=20261225v10",
    "./qwen%20harness/docs/dirty-l4.jpg?v=20261225v10",
    "观看重点：对比两侧夹爪的落点与抓取尝试；这是已有经验下、本轮无需新增人工指导的对照。",
    "Watch for: Compare gripper placement and grasp attempts on both sides; both runs use prior experience without new human guidance this round."
  ],
  [
    "抓取闹钟，调整后再求助",
    "Grasp an alarm clock, then ask for help",
    "./qwen%20harness/demo/Qwen-Interact-Probe.mp4?v=20261225v10",
    "./qwen%20harness/docs/interact-probe.jpg?v=20261225v10",
    "观看重点：留意夹爪抬起重看、请求帮助，以及重新标点后的下探与起提。",
    "Watch for: Watch the lift to re-observe, the request for help, and the descent and lift after a new point is marked."
  ],
  [
    "再次拾取闹钟",
    "Pick up the alarm clock again",
    "./qwen%20harness/demo/Qwen-Pickup-L5.mp4?v=20261225v10",
    "./qwen%20harness/docs/pickup-l5.jpg?v=20261225v10",
    "观看重点：对比两侧对闹钟的接近与夹持；本轮无需新增人工指导，不代表此前没有指导。",
    "Watch for: Compare approach and grasp on both sides; no new guidance is supplied this round, which does not mean there was no prior guidance."
  ],
  [
    "旧经验失效后，重新抓取",
    "Retry after an old correction fails",
    "./qwen%20harness/demo/Qwen-Quarantine-L4.mp4?v=20261225v10",
    "./qwen%20harness/docs/quarantine-l4.jpg?v=20261225v10",
    "观看重点：留意界面中旧偏置由启用变为停用，以及随后重新对准玩具车的动作。",
    "Watch for: Watch the old offset change from enabled to disabled, followed by realignment with the toy car."
  ],
  [
    "指引移动双臂投放罐子",
    "Guide a mobile robot to dispose of a can",
    "./qwen%20harness/demo/R1-Interact-T1.mp4?v=20261225v10",
    "./qwen%20harness/docs/r1-interact-t1.jpg?v=20261225v10",
    "观看重点：结合头视与腕视，观察指认、抓取和投放目标调整的先后过程。",
    "Watch for: Use the head and wrist views to follow target marking, grasping and redirection of the drop location."
  ],
  [
    "移动拾取，将罐子放入桶中",
    "Pick up and carry a can to the bin",
    "./qwen%20harness/demo/R1-Trash-L5.mp4?v=20261225v10",
    "./qwen%20harness/docs/r1-trash-l5.jpg?v=20261225v10",
    "观看重点：留意移动过程中腕视里的持物状态，以及到达桶口后的下放；本轮无需新增人工指导。",
    "Watch for: Watch the held can in the wrist view during travel and its lowering at the bin; this round uses no new human guidance."
  ],
  [
    "找到鞋子，搬向鞋架",
    "Find a shoe and carry it to the rack",
    "./qwen%20harness/demo/R1-Shoes-L7.mp4?v=20261225v10",
    "./qwen%20harness/docs/r1-shoes-l7.jpg?v=20261225v10",
    "观看重点：留意机器人接近鞋子、夹起鞋子并移向鞋架；本轮无需新增人工指导。",
    "Watch for: Watch the robot approach the shoe, grasp it and move toward the rack; this round uses no new human guidance."
  ],
  [
    "沿标尺整理积木",
    "Arrange blocks along a ruler",
    "./qwen%20harness/demo/Qwen-Align-L12.mp4?v=20261225v10",
    "./qwen%20harness/docs/align-l12.jpg?v=20261225v10",
    "观看重点：留意夹爪与标尺的接触，以及积木位置如何逐步变化。",
    "Watch for: Watch contact between the gripper and ruler and the gradual changes in block positions."
  ],

];
  bind('#films',(i,reload)=>{
    const [tz,te,src,poster,z,e]=films[i], v=$('#pi-video'), title=tr(tz,te);
    if(reload) {
      v.pause();
      v.poster=poster;
      v.src=src;
      v.load();

    }
    $('#film-name').textContent=title;
    v.setAttribute('aria-label',title);
    $('#film-note').textContent=tr(z,e);
  });

};
