/* ==========================================================================
   CAMPUS HUB — 交互逻辑
   原生 JavaScript，无框架、无外部依赖，file:// 直接双击可用
   所有数据保存在 localStorage，仅本机可见
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- 0. 基础设施 ---------- */
  var doc = document;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  doc.documentElement.classList.remove('no-js'); // 启用滚动动画

  /* ---------- 1. 本地存储 ---------- */
  var KEY = 'campusHub.v1';
  var DEFAULT_TODOS = [
    { id: 't1', text: '检查校园卡余额', done: false },
    { id: 't2', text: '整理本周课程安排', done: false },
    { id: 't3', text: '确认宿舍水电情况', done: false },
    { id: 't4', text: '查询图书馆开放时间', done: false },
    { id: 't5', text: '完成本周学习计划', done: false }
  ];
  var DB = null;

  function loadDB() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) DB = JSON.parse(raw);
    } catch (e) { DB = null; }
    if (!DB || typeof DB !== 'object') DB = {};
    if (!Array.isArray(DB.repairs)) DB.repairs = [];
    if (!Array.isArray(DB.favs)) DB.favs = [];
    if (!Array.isArray(DB.todos)) DB.todos = DEFAULT_TODOS.slice();
    if (!Array.isArray(DB.lost)) DB.lost = [];
  }
  function saveDB() {
    try { localStorage.setItem(KEY, JSON.stringify(DB)); return true; }
    catch (e) { return false; }
  }
  loadDB();

  /* ---------- 2. 静态数据 ---------- */
  var RECS = {
    study: {
      kicker: '01 · 学习空间', title: '高效自习空间', img: 'rec-study',
      intro: '图书馆五层静音区、教学 A 楼的无课教室、子衿学术交流中心的研讨间——安静程度和插座密度差很多，选对地方，一个下午能顶两个。',
      rows: [
        ['开放时间', '图书馆 07:00–22:30，期末周延时到 23:00'],
        ['主要位置', '图书馆 2–5 层 / 教学 A 楼 2–4 层空教室'],
        ['座位规模', '图书馆约 420 座，五层静音区不设讨论']
      ],
      list: [
        '图书馆五层静音区：插座密度最高，手机信号偏弱，适合长时间专注',
        '教学 A 楼 2–4 层：无课时段自由使用，可以小声讨论',
        '子衿学术交流中心：靠大明湖一侧，环境最安静，研讨间需提前预约'
      ],
      tip: '期末周 08:30 前到馆基本还有位置；图书馆四层设有可预约的小组研讨间。'
    },
    food: {
      kicker: '02 · 餐饮', title: '校园美食指南', img: 'rec-food',
      intro: '三个餐厅分工很清楚：子衿在校园中心、琇苑靠北区公寓、璞苑在西区。人均 8 到 18 元吃得不错，关键是避开 12:10 那一波人流。',
      rows: [
        ['供餐时段', '早餐 06:30–09:00 / 午 10:50–13:30 / 晚 16:50–19:30'],
        ['人均价格', '基本伙食 8–12 元，特色档口 12–18 元'],
        ['支付方式', '校园卡或扫码均可，琇苑餐厅旁有 ATM 超市']
      ],
      list: [
        '子衿餐厅一层：基本伙食窗口，出餐快，赶课首选',
        '子衿餐厅二层：面食与铁板档口，11:40 前几乎不排队',
        '璞苑餐厅：西区面食口碑最好，离西田径场最近',
        '琇苑餐厅：早餐与夜宵窗口最全，晚自习回来还有热食'
      ],
      tip: '11:00–11:30 与 12:40 之后是两个明显的空档，赶时间可以错峰。'
    },
    sport: {
      kicker: '03 · 运动', title: '运动健身指南', img: 'rec-sport',
      intro: '东、西两个田径场加体育中心和游泳馆，开放时段各不相同。傍晚 18:00 之后是最挤的时候，清晨反而最清静。',
      rows: [
        ['东田径场', '06:00–21:30，18:30 开灯'],
        ['西田径场', '06:00–21:30，清晨与夜间人少'],
        ['体育中心 / 游泳馆', '08:00–21:30 / 10:00–21:00（周一检修）']
      ],
      list: [
        '西田径场：清晨 06:00–07:30 几乎没人，适合安静跑步',
        '东田径场：傍晚最热闹，想踢球挑这个时段',
        '体育中心羽毛球馆：共 6 片场地，晚间最紧张，需提前一天预约',
        '游泳馆：凭校园卡入场，深水区要先通过测试'
      ],
      tip: '雨天田径场会临时关闭，室内场地以预约系统当天公示为准。'
    },
    service: {
      kicker: '04 · 便民', title: '校园便民服务', img: 'rec-service',
      intro: '快递、超市、打印、校医院——这几件事几乎每天都会用到，但位置和营业时间常常只能靠问人。',
      rows: [
        ['快递代收', '各公寓片区设代收点，08:30–20:30'],
        ['超市 / 打印', '琇苑餐厅旁 ATM 超市；教学 A 楼一层自助打印'],
        ['校医院', '08:00–12:00 / 14:00–17:30，东大门内侧']
      ],
      list: [
        '快递代收点：凭取件码取件，大件请从东大门进入',
        'ATM 超市：在琇苑餐厅旁，22:00 后只留一个收银口',
        '自助打印：教学 A 楼一层大厅，支持 U 盘与扫码，A4 单面 0.1 元',
        '洗衣房：璞苑公寓一层，扫码启动'
      ],
      tip: '快递在代收点免费保管 3 天，超时会被退回，记得及时取。'
    }
  };

  var GUIDES = {
    repairFlow: {
      kicker: '事务流程', title: '宿舍报修', steps: ['填写故障类型、地点与问题描述', '提交申请，系统生成报修单号', '在「我的空间」凭单号查看进度'],
      need: ['故障位置（楼栋与房间号）', '能说清问题的描述，最好附照片', '可联系的电话'],
      where: '线上提交，维修班上门；紧急情况同时联系宿管值班室',
      tip: '漏水、断电这类紧急故障，线上报修不能替代电话抢修，请双线并行。'
    },
    cardFlow: {
      kicker: '事务流程', title: '校园卡办理', steps: ['准备身份证、录取通知书与一寸照片', '到卡务中心提交申请并采集信息', '三个工作日后凭回执领取校园卡'],
      need: ['身份证原件与复印件', '录取通知书或学生证', '一寸免冠照片 1 张'],
      where: '卡务中心（行政楼一层），工作日 09:00–17:00',
      tip: '卡片遗失请先在线上挂失冻结余额，再办理补卡，避免被他人消费。'
    },
    leaveFlow: {
      kicker: '事务流程', title: '请假申请', steps: ['填写起止时间、事由与去向', '提交辅导员审批，抄送班主任', '审批结果与返校签到在系统内确认'],
      need: ['请假事由与具体去向', '紧急联系人电话', '病假需附医院证明'],
      where: '线上提交；三天以上请假由院系复核',
      tip: '病假需附校医院或二级以上医院证明，返校后及时补签到。'
    },
    proofFlow: {
      kicker: '事务流程', title: '证明办理', steps: ['选择证明类型并填写用途', '提交申请，等待学院审核盖章', '到教务窗口领取纸质件或下载电子版'],
      need: ['证明类型与具体用途', '是否需要英文版', '接收单位的格式要求（如有）'],
      where: '教务窗口（行政楼二层），工作日 09:00–16:30',
      tip: '用于签证、贷款等用途的证明，请提前说明格式要求与是否需要英文版。'
    }
  };

  var LOST_SEED = [
    { id: 'l1', name: '黑色雨伞', place: '图书馆三层', time: '今天 09:20', type: '其他', status: '待认领' },
    { id: 'l2', name: '校园卡（尾号 0731）', place: '子衿餐厅二层', time: '昨天 12:40', type: '证件', status: '待认领' },
    { id: 'l3', name: '白色蓝牙耳机盒', place: '教学A楼 A305', time: '昨天 16:05', type: '电子设备', status: '已归还' }
  ];

  /* ---------- 3. Toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    var wrap = $('#toastWrap');
    if (!wrap) return;
    wrap.innerHTML = '<div class="toast"><svg viewBox="0 0 24 24"><use href="#i-check"/></svg><span>' + esc(msg) + '</span></div>';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { wrap.innerHTML = ''; }, 2600);
  }

  /* ---------- 4. 抽屉系统 ---------- */
  var sheet = $('#sheet'), sheetBody = $('#sheetBody'), sheetTitle = $('#sheetTitle'), sheetKicker = $('#sheetKicker');
  var lastFocus = null;

  function openSheet(opts) {
    lastFocus = doc.activeElement;
    sheetKicker.textContent = opts.kicker || 'Campus Hub';
    sheetTitle.textContent = opts.title || '';
    sheetBody.innerHTML = opts.html || '';
    sheet.classList.add('open');
    sheet.setAttribute('aria-hidden', 'false');
    doc.body.style.overflow = 'hidden';
    sheetBody.scrollTop = 0;
    setTimeout(function () {
      var f = sheetBody.querySelector('input,select,textarea,button');
      if (f && opts.focus !== false && window.innerWidth > 760) f.focus();
    }, 260);
    if (typeof opts.after === 'function') opts.after();
  }
  function closeSheet() {
    sheet.classList.remove('open');
    sheet.setAttribute('aria-hidden', 'true');
    doc.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }
  doc.addEventListener('click', function (e) {
    if (e.target.closest('[data-close]')) { e.preventDefault(); closeSheet(); }
  });
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && sheet.classList.contains('open')) closeSheet();
  });

  /* ---------- 5. 视图与导航 ---------- */
  var VIEWS = { home: '#view-home', mine: '#view-mine' };
  var currentView = 'home';

  function switchView(name) {
    if (!VIEWS[name]) return;
    $$('.view').forEach(function (v) { v.classList.remove('active'); });
    var target = $(VIEWS[name]);
    if (target) {
      target.classList.add('active');
      // 隐藏视图内的 .rv 从未被 IntersectionObserver 观察过，切换后直接显示
      $$('.rv', target).forEach(function (el) { el.classList.add('in'); });
    }
    currentView = name;

    $$('.nav-links a').forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('data-nav') === name);
    });
    $$('.tab').forEach(function (t) {
      t.classList.toggle('active', t.getAttribute('data-nav') === name);
    });

    if (name === 'mine') renderMine();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goSection(id) {
    if (currentView !== 'home') switchView('home');
    setTimeout(function () {
      var t = doc.getElementById(id);
      if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  }

  function navTo(name) {
    if (name === 'home') { switchView('home'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    else if (name === 'services') goSection('services');
    else if (name === 'life') goSection('life');
    else if (name === 'guide') goSection('guide');
    else if (name === 'mine') switchView('mine');
  }

  $$('[data-nav]').forEach(function (n) {
    n.addEventListener('click', function (e) {
      e.preventDefault();
      navTo(n.getAttribute('data-nav'));
      var links = $('#navLinks');
      if (links) links.classList.remove('open');
      var b = $('#burger');
      if (b) { b.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); }
    });
  });

  var burger = $('#burger'), navLinks = $('#navLinks');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      burger.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  var navBar = $('#nav');
  window.addEventListener('scroll', function () {
    if (navBar) navBar.classList.toggle('scrolled', window.scrollY > 8);
  }, { passive: true });

  /* ---------- 6. 滚动揭示（含兜底） ---------- */
  var rvEls = $$('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -36px 0px' });
    rvEls.forEach(function (el) { io.observe(el); });
    // 兜底：3 秒后无论如何显示
    setTimeout(function () {
      rvEls.forEach(function (el) { el.classList.add('in'); });
    }, 3000);
  } else {
    rvEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- 6.5 数字滚动（首屏统计） ---------- */
  (function animateCounts() {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    $$('[data-count]').forEach(function (el) {
      var target = parseInt(el.getAttribute('data-count'), 10);
      if (!target) return;
      var unit = el.querySelector('i');
      var unitHTML = unit ? unit.outerHTML : '';
      if (reduce) { el.innerHTML = target + unitHTML; return; }

      var started = null, dur = 1200, finished = false;
      function write(v) { el.innerHTML = v + unitHTML; }
      function finish() { if (finished) return; finished = true; write(target); }
      function step(ts) {
        if (finished) return;
        if (started === null) started = ts;
        var p = Math.min((ts - started) / dur, 1);
        // 首帧不写值：万一动画被中断，也保留 HTML 里的真实数字
        if (p <= 0) { requestAnimationFrame(step); return; }
        write(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step); else finish();
      }
      // 等首屏入场动画结束后再跑，避免数字跳动与淡入叠加
      setTimeout(function () { requestAnimationFrame(step); }, 260);
      // 兜底：无论动画是否执行完，2 秒后一定是准确值
      setTimeout(finish, 2200);
    });
  })();

  /* ---------- 7. 推荐卡：筛选 / 搜索 / 收藏 / 详情 ---------- */
  var activeFilter = 'all', lifeQuery = '';

  function applyRecFilter() {
    var shown = 0;
    $$('.rec').forEach(function (card) {
      var cat = card.getAttribute('data-cat');
      var txt = card.textContent.toLowerCase();
      var okCat = activeFilter === 'all' || cat === activeFilter;
      var okQ = !lifeQuery || txt.indexOf(lifeQuery) > -1;
      var show = okCat && okQ;
      card.style.display = show ? '' : 'none';
      if (show) shown++;
    });
    var grid = $('#recGrid');
    var emptyEl = grid.querySelector('.rec-empty');
    if (!shown) {
      if (!emptyEl) {
        emptyEl = doc.createElement('div');
        emptyEl.className = 'rec-empty';
        emptyEl.textContent = '没有匹配的推荐内容，换个关键词或类别试试。';
        grid.appendChild(emptyEl);
      }
    } else if (emptyEl) { emptyEl.remove(); }
  }

  $$('.chip').forEach(function (c) {
    c.addEventListener('click', function () {
      $$('.chip').forEach(function (x) { x.classList.remove('on'); });
      c.classList.add('on');
      activeFilter = c.getAttribute('data-filter');
      applyRecFilter();
    });
  });

  var lifeQ = $('#lifeQ');
  if (lifeQ) {
    lifeQ.addEventListener('input', function () {
      lifeQuery = this.value.trim().toLowerCase();
      applyRecFilter();
    });
  }

  function isFav(id) { return DB.favs.indexOf(id) > -1; }

  function syncFavUI() {
    $$('[data-fav]').forEach(function (b) {
      var id = b.getAttribute('data-fav');
      var on = isFav(id);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.title = on ? '取消收藏' : '加入收藏';
    });
  }

  function toggleFav(id) {
    var i = DB.favs.indexOf(id);
    if (i > -1) { DB.favs.splice(i, 1); toast('已取消收藏'); }
    else { DB.favs.push(id); toast('已加入收藏'); }
    saveDB(); syncFavUI();
    if (currentView === 'mine') renderMine();
  }

  $$('[data-fav]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleFav(b.getAttribute('data-fav'));
    });
  });

  function openRec(id) {
    var r = RECS[id];
    if (!r) return;
    var html = '' +
      '<div class="dt-hero"><img src="assets/' + esc(r.img) + '.jpg" alt="' + esc(r.title) + '场景示意图" width="1000" height="625"></div>' +
      '<p style="font-size:14px;line-height:1.8;color:#475569">' + esc(r.intro) + '</p>' +
      '<div class="dt-sub">基本信息</div>' +
      '<dl style="margin:0">' +
      r.rows.map(function (row) {
        return '<div class="dt-row"><dt>' + esc(row[0]) + '</dt><dd>' + esc(row[1]) + '</dd></div>';
      }).join('') +
      '</dl>' +
      '<div class="dt-sub">值得去的几处</div>' +
      '<ul class="dt-list">' + r.list.map(function (t) {
        return '<li><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check"/></svg><span>' + esc(t) + '</span></li>';
      }).join('') + '</ul>' +
      '<div class="g-note" style="margin-top:16px"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-info"/></svg><span>' + esc(r.tip) + '</span></div>' +
      '<div class="dt-act">' +
      '<button class="btn btn-ghost" data-fav-sheet="' + id + '">' + (isFav(id) ? '取消收藏' : '收藏这条推荐') + '</button>' +
      '</div>';

    openSheet({ kicker: r.kicker, title: r.title, html: html, focus: false, after: function () {
      var fb = $('[data-fav-sheet]', sheetBody);
      if (fb) {
        fb.addEventListener('click', function () {
          toggleFav(id);
          fb.textContent = isFav(id) ? '取消收藏' : '收藏这条推荐';
        });
      }
    } });
  }

  $$('.rec').forEach(function (card) {
    card.addEventListener('click', function () { openRec(card.getAttribute('data-id')); });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openRec(card.getAttribute('data-id')); }
    });
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
  });

  /* ---------- 8. 服务中心：抽屉内容 ---------- */
  function openRepair(prefill) {
    var html = '' +
      '<p style="font-size:13.5px;color:#475569;margin-bottom:18px;line-height:1.75">填写下面的信息提交报修，系统会生成一个报修单号。后续凭单号在「我的空间」查看处理进度。</p>' +
      '<form id="repairForm" novalidate>' +
        '<div class="field">' +
          '<label>报修类型<i>*</i></label>' +
          '<div class="pick" id="repairType">' +
            '<input type="radio" name="rtype" id="rt1" value="电路故障"><label for="rt1"><svg viewBox="0 0 24 24"><use href="#i-alert"/></svg>电路故障</label>' +
            '<input type="radio" name="rtype" id="rt2" value="水管故障"><label for="rt2"><svg viewBox="0 0 24 24"><use href="#i-wrench"/></svg>水管故障</label>' +
            '<input type="radio" name="rtype" id="rt3" value="家具损坏"><label for="rt3"><svg viewBox="0 0 24 24"><use href="#i-home"/></svg>家具损坏</label>' +
            '<input type="radio" name="rtype" id="rt4" value="其他问题"><label for="rt4"><svg viewBox="0 0 24 24"><use href="#i-info"/></svg>其他问题</label>' +
          '</div>' +
        '</div>' +
        '<div class="field">' +
          '<label for="repairPlace">报修地点<i>*</i></label>' +
          '<select class="sel" id="repairPlace">' +
            '<option value="">请选择楼栋</option>' +
            '<optgroup label="璞苑公寓（西区）">' +
            '<option value="璞苑一号公寓">璞苑一号公寓</option>' +
            '<option value="璞苑二号公寓">璞苑二号公寓</option>' +
            '<option value="璞苑三号公寓">璞苑三号公寓</option>' +
            '<option value="璞苑四号公寓">璞苑四号公寓</option>' +
            '</optgroup>' +
            '<optgroup label="琇苑学生公寓（北区）">' +
            '<option value="琇苑一号学生公寓">琇苑一号学生公寓</option>' +
            '<option value="琇苑二号学生公寓">琇苑二号学生公寓</option>' +
            '<option value="琇苑三号学生公寓">琇苑三号学生公寓</option>' +
            '<option value="琇苑四号学生公寓">琇苑四号学生公寓</option>' +
            '<option value="琇苑五号学生公寓">琇苑五号学生公寓</option>' +
            '<option value="琇苑六号学生公寓">琇苑六号学生公寓</option>' +
            '</optgroup>' +
            '<optgroup label="教学与实验楼">' +
            '<option value="教学A楼">教学A楼</option>' +
            '<option value="教学B楼">教学B楼</option>' +
            '<option value="教学C楼">教学C楼</option>' +
            '<option value="教学D楼">教学D楼</option>' +
            '<option value="实验A楼">实验A楼</option>' +
            '<option value="实验B楼">实验B楼</option>' +
            '<option value="实验C楼">实验C楼</option>' +
            '<option value="实验D楼">实验D楼</option>' +
            '<option value="图书馆">图书馆</option>' +
            '</optgroup>' +
            '<optgroup label="公共区域">' +
            '<option value="体育中心">体育中心</option>' +
            '<option value="游泳馆">游泳馆</option>' +
            '<option value="东田径场">东田径场</option>' +
            '<option value="西田径场">西田径场</option>' +
            '<option value="公共区域（走廊 / 卫生间）">公共区域（走廊 / 卫生间）</option>' +
            '</optgroup>' +
          '</select>' +
          '<span class="hint">选好楼栋后，在下方填写房间号，例如「412」或「A305」。</span>' +
        '</div>' +
        '<div class="field">' +
          '<label for="repairRoom">房间号</label>' +
          '<input class="inp" id="repairRoom" type="text" placeholder="例如 412" maxlength="12">' +
        '</div>' +
        '<div class="field">' +
          '<label for="repairDesc">问题描述<i>*</i></label>' +
          '<textarea class="ta" id="repairDesc" placeholder="说明故障现象、出现时间和已尝试的处理方式，不少于 5 个字。" maxlength="200"></textarea>' +
          '<span class="hint"><span id="descCnt">0</span> / 200</span>' +
        '</div>' +
        '<div class="form-foot">' +
          '<button class="btn btn-primary btn-block" type="submit">提交报修申请</button>' +
          '<p class="form-note"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-info"/></svg><span>这是交互原型，提交后数据只保存在本机浏览器，不会真的派单给维修人员。</span></p>' +
        '</div>' +
      '</form>';

    openSheet({ kicker: 'Campus Services · 报修', title: '宿舍报修', html: html, focus: false, after: function () {
      var desc = $('#repairDesc'), cnt = $('#descCnt');
      if (desc) {
        desc.addEventListener('input', function () { cnt.textContent = desc.value.length; });
        if (prefill) { desc.value = prefill; desc.dispatchEvent(new Event('input')); }
      }
      var form = $('#repairForm');
      if (form) {
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          submitRepair();
        });
      }
    } });
  }

  function submitRepair() {
    var typeEl = $('input[name="rtype"]:checked');
    var place = $('#repairPlace').value;
    var room = $('#repairRoom').value.trim();
    var desc = $('#repairDesc').value.trim();

    if (!typeEl) { toast('请选择报修类型'); return; }
    if (!place) { toast('请选择报修地点'); return; }
    if (desc.length < 5) { toast('问题描述至少 5 个字'); return; }

    var d = new Date();
    var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
    var no = 'BX' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) +
             pad(d.getHours()) + pad(d.getMinutes()) + String(Math.floor(Math.random() * 90) + 10);

    var rec = {
      no: no, type: typeEl.value, place: place, room: room, desc: desc,
      status: '已受理', time: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()),
      steps: 0
    };
    DB.repairs.unshift(rec);
    var saved = saveDB();

    var html = '' +
      '<div class="ok-box">' +
        '<div class="ok-ico"><svg viewBox="0 0 24 24"><use href="#i-check"/></svg></div>' +
        '<h3>报修申请已提交</h3>' +
        '<p>维修班通常会在 24 小时内联系你。请记下这个单号，后续凭它查询进度。</p>' +
        '<div class="ok-no"><span id="okNoTxt">' + no + '</span><button type="button" id="copyNo" aria-label="复制单号"><svg viewBox="0 0 24 24"><use href="#i-copy"/></svg></button></div>' +
        '<div class="dt-row" style="text-align:left;border-top:1px solid #EEF2F7"><dt>报修类型</dt><dd>' + esc(rec.type) + '</dd></div>' +
        '<div class="dt-row" style="text-align:left"><dt>报修地点</dt><dd>' + esc(place) + (room ? ' · ' + esc(room) : '') + '</dd></div>' +
        '<div class="dt-row" style="text-align:left"><dt>当前状态</dt><dd><span class="pill wait">已受理</span></dd></div>' +
        (saved ? '' : '<p class="form-note" style="justify-content:center;margin-top:14px">浏览器禁用了本地存储，本次记录可能无法保留。</p>') +
        '<div class="dt-act" style="margin-top:22px">' +
          '<button class="btn btn-primary" id="goMine">查看我的报修单</button>' +
          '<button class="btn btn-ghost" data-close>继续浏览</button>' +
        '</div>' +
      '</div>';

    openSheet({ kicker: '提交成功', title: '报修单已生成', html: html, focus: false, after: function () {
      var cp = $('#copyNo');
      if (cp) {
        cp.addEventListener('click', function () {
          var t = $('#okNoTxt').textContent;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(t).then(function () { toast('单号已复制'); }, function () { toast('单号：' + t); });
          } else { toast('单号：' + t); }
        });
      }
      var gm = $('#goMine');
      if (gm) {
        gm.addEventListener('click', function () {
          closeSheet();
          switchView('mine');
        });
      }
    } });

    renderMine();
  }

  function openRepairDetail(no) {
    var rec = null;
    DB.repairs.forEach(function (r) { if (r.no === no) rec = r; });
    if (!rec) return;
    var html = '' +
      '<div class="dt-row"><dt>报修单号</dt><dd style="font-family:ui-monospace,monospace;font-weight:700">' + esc(rec.no) + '</dd></div>' +
      '<div class="dt-row"><dt>报修类型</dt><dd>' + esc(rec.type) + '</dd></div>' +
      '<div class="dt-row"><dt>报修地点</dt><dd>' + esc(rec.place) + (rec.room ? ' · ' + esc(rec.room) : '') + '</dd></div>' +
      '<div class="dt-row"><dt>提交时间</dt><dd>' + esc(rec.time) + '</dd></div>' +
      '<div class="dt-row"><dt>当前状态</dt><dd>' + statusPill(rec.status) + '</dd></div>' +
      '<div class="dt-sub">问题描述</div>' +
      '<p style="font-size:13.5px;color:#475569;line-height:1.75;background:#F8FAFC;border-radius:9px;padding:12px 14px">' + esc(rec.desc) + '</p>' +
      '<div class="dt-act"><button class="btn btn-primary" data-advance="' + esc(rec.no) + '">模拟推进进度</button></div>' +
      '<p class="form-note"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-info"/></svg><span>「模拟推进」用于演示状态流转：已受理 → 维修中 → 已完成。</span></p>';

    openSheet({ kicker: '报修单详情', title: rec.type, html: html, focus: false });
  }

  function statusPill(s) {
    var cls = s === '已完成' ? 'done' : (s === '维修中' ? 'prog' : 'wait');
    return '<span class="pill ' + cls + '">' + esc(s) + '</span>';
  }

  function openLost() {
    var rows = LOST_SEED.concat(DB.lost.slice().reverse());
    var html = '' +
      '<p style="font-size:13.5px;color:#475569;margin-bottom:16px;line-height:1.75">下面是最近登记的失物信息。如果你丢了东西，可以先在这里找找；捡到物品也可以登记一条。</p>' +
      '<div class="dt-sub" style="margin-top:0">最近登记</div>' +
      '<div id="lostList">' + rows.map(function (r) {
        return '<div class="list-row">' +
          '<span class="lr-ico"><svg viewBox="0 0 24 24"><use href="#i-search"/></svg></span>' +
          '<span class="lr-main"><b>' + esc(r.name) + '</b><small>' + esc(r.place) + ' · ' + esc(r.time) + '</small></span>' +
          '<span class="pill ' + (r.status === '已归还' ? 'done' : 'wait') + '">' + esc(r.status) + '</span>' +
        '</div>';
      }).join('') + '</div>' +
      '<div class="form-foot">' +
        '<div class="field"><label for="lostName">登记一条失物 / 拾物</label>' +
        '<input class="inp" id="lostName" type="text" placeholder="物品名称，例如 黑色雨伞" maxlength="30"></div>' +
        '<div class="field"><input class="inp" id="lostPlace" type="text" placeholder="丢失或拾到的地点" maxlength="30"></div>' +
        '<button class="btn btn-primary btn-block" type="button" id="lostSubmit">提交登记</button>' +
        '<p class="form-note"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-info"/></svg><span>登记信息仅保存在本机，用于演示发布流程。</span></p>' +
      '</div>';

    openSheet({ kicker: 'Campus Services · 失物', title: '失物招领', html: html, focus: false, after: function () {
      var btn = $('#lostSubmit');
      if (btn) btn.addEventListener('click', function () {
        var n = $('#lostName').value.trim(), p = $('#lostPlace').value.trim();
        if (!n) { toast('请填写物品名称'); return; }
        var d = new Date();
        var pad = function (x) { return x < 10 ? '0' + x : '' + x; };
        DB.lost.push({ id: 'u' + Date.now(), name: n, place: p || '未注明地点', time: '今天 ' + pad(d.getHours()) + ':' + pad(d.getMinutes()), type: '其他', status: '待认领' });
        saveDB(); toast('已登记，感谢你');
        openLost();
      });
    } });
  }

  function openLibrary() {
    var html = '' +
      '<div class="dt-row"><dt>今日开放</dt><dd>07:00 – 22:30 <span class="pill prog" style="margin-left:6px">正常</span></dd></div>' +
      '<div class="dt-row"><dt>位置</dt><dd>九九广场北侧，东大门步行约 8 分钟</dd></div>' +
      '<div class="dt-row"><dt>入馆方式</dt><dd>刷校园卡或扫码</dd></div>' +
      '<div class="dt-sub">楼层与座位</div>' +
      '<div class="list-row"><span class="lr-ico"><svg viewBox="0 0 24 24"><use href="#i-book"/></svg></span><span class="lr-main"><b>二层 · 开架借阅区</b><small>可讨论 · 余位约 60</small></span><span class="pill prog">较空</span></div>' +
      '<div class="list-row"><span class="lr-ico"><svg viewBox="0 0 24 24"><use href="#i-book"/></svg></span><span class="lr-main"><b>三层 · 开架借阅区</b><small>可讨论 · 余位约 35</small></span><span class="pill prog">较空</span></div>' +
      '<div class="list-row"><span class="lr-ico"><svg viewBox="0 0 24 24"><use href="#i-book"/></svg></span><span class="lr-main"><b>四层 · 小组研讨间</b><small>需预约 · 余 2 间</small></span><span class="pill wait">需预约</span></div>' +
      '<div class="list-row"><span class="lr-ico"><svg viewBox="0 0 24 24"><use href="#i-book"/></svg></span><span class="lr-main"><b>五层 · 静音自习区</b><small>禁止交谈 · 余位约 12</small></span><span class="pill wait">较满</span></div>' +
      '<div class="dt-sub">借阅规则</div>' +
      '<ul class="dt-list">' +
        '<li><svg viewBox="0 0 24 24"><use href="#i-check"/></svg><span>本科生一次可借 10 册，借期 30 天</span></li>' +
        '<li><svg viewBox="0 0 24 24"><use href="#i-check"/></svg><span>可续借 2 次，每次 15 天</span></li>' +
        '<li><svg viewBox="0 0 24 24"><use href="#i-check"/></svg><span>逾期每天 0.1 元，累计上限 20 元</span></li>' +
      '</ul>' +
      '<div class="dt-act"><button class="btn btn-primary" data-detail="study">自习空间推荐</button></div>';

    openSheet({ kicker: 'Campus Services · 图书馆', title: '图书馆', html: html, focus: false, after: function () {
      var dt = $('[data-detail]', sheetBody);
      if (dt) dt.addEventListener('click', function () { openRec(dt.getAttribute('data-detail')); });
    } });
  }

  function openExpress() {
    var html = '' +
      '<p style="font-size:13.5px;color:#475569;margin-bottom:16px;line-height:1.75">输入快递单号查询流转状态。这是演示查询，任意 8 位以上字符会返回一个模拟结果。</p>' +
      '<div class="field"><label for="expNo">快递单号</label><input class="inp" id="expNo" type="text" placeholder="例如 YT1234567890" maxlength="30"></div>' +
      '<button class="btn btn-primary btn-block" type="button" id="expBtn">查询</button>' +
      '<div id="expResult" style="margin-top:18px"></div>' +
      '<div class="dt-sub">代收点信息</div>' +
      '<div class="list-row"><span class="lr-ico"><svg viewBox="0 0 24 24"><use href="#i-package"/></svg></span><span class="lr-main"><b>快递代收点（琇苑 / 璞苑各一处）</b><small>08:30–20:30，周末 10:00–18:00</small></span><span class="pill prog">营业中</span></div>' +
      '<div class="list-row"><span class="lr-ico"><svg viewBox="0 0 24 24"><use href="#i-package"/></svg></span><span class="lr-main"><b>智能柜（琇苑五号公寓一层）</b><small>24 小时自助取件</small></span><span class="pill done">可自助</span></div>' +
      '<div class="g-note"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-info"/></svg><span>包裹在代收点免费保管 3 天，超时退回；大件请从东侧门进入。</span></div>';

    openSheet({ kicker: 'Campus Services · 快递', title: '快递查询', html: html, focus: false, after: function () {
      var btn = $('#expBtn'), box = $('#expResult');
      function run() {
        var v = ($('#expNo').value || '').trim();
        if (v.length < 8) { box.innerHTML = '<p style="font-size:13px;color:#DC2626">单号至少 8 位，请检查后重试。</p>'; return; }
        var tail = v.slice(-4);
        box.innerHTML = '' +
          '<div style="background:#F5F9FF;border:1px solid #DBE9FB;border-radius:11px;padding:14px 16px">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">' +
              '<b style="font-size:13.5px">' + esc(v) + '</b><span class="pill done">已签收</span></div>' +
            '<div style="display:flex;flex-direction:column;gap:10px;font-size:12.5px;color:#475569">' +
              '<div style="display:flex;gap:9px"><span style="color:#2563EB;font-weight:700">现在</span><span>已放入智能柜 ' + esc(tail) + ' 号格口，凭取件码领取</span></div>' +
              '<div style="display:flex;gap:9px"><span style="color:#94A3B8">今天 10:12</span><span>快递员派送中，联系电话 138 **** 6620</span></div>' +
              '<div style="display:flex;gap:9px"><span style="color:#94A3B8">今天 07:40</span><span>到达本站点</span></div>' +
            '</div>' +
          '</div>' +
          '<p class="form-note"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-info"/></svg><span>以上为模拟数据，未接入真实物流接口。</span></p>';
      }
      btn.addEventListener('click', run);
      $('#expNo').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    } });
  }

  function openGuide(key) {
    var g = GUIDES[key];
    if (!g) return;
    var html = '' +
      '<div class="dt-sub" style="margin-top:0">办理步骤</div>' +
      '<div class="steps" style="flex-direction:column">' +
      g.steps.map(function (s, i) {
        return '<div class="step" style="flex:1 1 auto"><em>STEP 0' + (i + 1) + '</em><span>' + esc(s) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="dt-sub">需要准备</div>' +
      '<ul class="dt-list">' + g.need.map(function (n) {
        return '<li><svg viewBox="0 0 24 24"><use href="#i-check"/></svg><span>' + esc(n) + '</span></li>';
      }).join('') + '</ul>' +
      '<div class="dt-sub">在哪里办</div>' +
      '<p style="font-size:13.5px;color:#475569;line-height:1.75;background:#F8FAFC;border-radius:9px;padding:12px 14px">' + esc(g.where) + '</p>' +
      '<div class="g-note" style="margin-top:14px"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-info"/></svg><span>' + esc(g.tip) + '</span></div>' +
      (key === 'repairFlow' ? '<div class="dt-act"><button class="btn btn-primary" data-open-sheet="repair">直接去报修</button></div>' : '');

    openSheet({ kicker: g.kicker, title: g.title, html: html, focus: false, after: function () {
      var b = $('[data-open-sheet]', sheetBody);
      if (b) b.addEventListener('click', function () { openRepair(); });
    } });
  }

  function openAbout() {
    var html = '' +
      '<p style="font-size:14px;line-height:1.8;color:#475569">Campus Hub 是一个面向在校大学生的校园生活服务中心演示原型，选题方向为「实用生活指南」。</p>' +
      '<div class="dt-sub">包含什么</div>' +
      '<ul class="dt-list">' +
        '<li><svg viewBox="0 0 24 24"><use href="#i-check"/></svg><span>三大区块：校园服务中心、生活推荐、事务办理指南</span></li>' +
        '<li><svg viewBox="0 0 24 24"><use href="#i-check"/></svg><span>可提交的报修表单，生成单号并可查询进度</span></li>' +
        '<li><svg viewBox="0 0 24 24"><use href="#i-check"/></svg><span>四张可筛选、可收藏的图文推荐卡</span></li>' +
        '<li><svg viewBox="0 0 24 24"><use href="#i-check"/></svg><span>待办清单与智能助手，全部交互可实际操作</span></li>' +
      '</ul>' +
      '<div class="dt-sub">技术说明</div>' +
      '<ul class="dt-list">' +
        '<li><svg viewBox="0 0 24 24"><use href="#i-check"/></svg><span>HTML + CSS + 原生 JavaScript，零外部依赖</span></li>' +
        '<li><svg viewBox="0 0 24 24"><use href="#i-check"/></svg><span>图标与插画全部内联 SVG，离线可用</span></li>' +
        '<li><svg viewBox="0 0 24 24"><use href="#i-check"/></svg><span>数据存于 localStorage，不联网、不上传</span></li>' +
      '</ul>' +
      '<div class="g-note" style="margin-top:16px"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-alert"/></svg><span>页面中的食堂、价格、开放时间、报修单均为示例数据，不对应任何真实学校。</span></div>';

    openSheet({ kicker: 'About', title: '作品说明', html: html, focus: false });
  }

  /* 服务入口统一委托 */
  doc.addEventListener('click', function (e) {
    var t = e.target.closest('[data-open]');
    if (!t) return;
    var k = t.getAttribute('data-open');
    if (k === 'repair') openRepair();
    else if (k === 'lost') openLost();
    else if (k === 'library') openLibrary();
    else if (k === 'express') openExpress();
    else if (k === 'assistant') {
      goSection('assistant-sec');
      setTimeout(function () { var i = $('#aiInput'); if (i && window.innerWidth > 760) i.focus(); }, 700);
    }
  });

  var aboutBtn = $('#aboutBtn'), resetBtn = $('#resetBtn');
  if (aboutBtn) aboutBtn.addEventListener('click', openAbout);
  if (resetBtn) resetBtn.addEventListener('click', function () {
    if (!confirm('确定清空本机保存的报修单、收藏和待办吗？此操作不可撤销。')) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    DB = { repairs: [], favs: [], todos: DEFAULT_TODOS.slice(), lost: [] };
    saveDB();
    syncFavUI(); renderTodos(); renderMine();
    toast('本地数据已清空');
  });

  /* ---------- 9. 事务指南手风琴 ---------- */
  $$('.g-item').forEach(function (item) {
    item.addEventListener('click', function (e) {
      if (e.target.closest('[data-open-guide]')) return; // 内部按钮单独处理
      $$('.g-item').forEach(function (o) {
        if (o !== item) { o.classList.remove('open'); o.setAttribute('aria-expanded', 'false'); }
      });
      var open = item.classList.toggle('open');
      item.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    item.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (e.target.closest('[data-open-guide]')) return;
      e.preventDefault();
      item.click();
    });
  });

  doc.addEventListener('click', function (e) {
    var g = e.target.closest('[data-open-guide]');
    if (g) openGuide(g.getAttribute('data-open-guide'));
  });

  /* ---------- 10. 待办 ---------- */
  function renderTodos() {
    var lists = [$('#todoList'), $('#todoList2')];
    var done = DB.todos.filter(function (t) { return t.done; }).length;
    var total = DB.todos.length;
    var pct = total ? Math.round(done / total * 100) : 0;

    lists.forEach(function (box) {
      if (!box) return;
      box.innerHTML = DB.todos.map(function (t) {
        return '<div class="todo' + (t.done ? ' done' : '') + '" data-todo="' + esc(t.id) + '" role="checkbox" tabindex="0" aria-checked="' + (t.done ? 'true' : 'false') + '">' +
          '<span class="box"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check"/></svg></span>' +
          '<span class="txt">' + esc(t.text) + '</span>' +
        '</div>';
      }).join('');
    });

    var c1 = $('#todoCnt'), c2 = $('#todoCnt2');
    if (c1) c1.innerHTML = '<b>' + done + '</b> / ' + total + ' 已完成';
    if (c2) c2.textContent = done + ' / ' + total;

    // 首页：圆形进度环
    var ring = $('#todoRing'), pctTxt = $('#todoPct');
    if (ring) {
      var C = 2 * Math.PI * 52;
      ring.style.strokeDasharray = C;
      ring.style.strokeDashoffset = C * (1 - (total ? done / total : 0));
    }
    if (pctTxt) pctTxt.innerHTML = pct + '<i>%</i>';

    // 我的空间：线性进度条
    var b2 = $('#todoBar2');
    if (b2) b2.style.width = pct + '%';
  }

  function toggleTodo(id) {
    DB.todos.forEach(function (t) { if (t.id === id) t.done = !t.done; });
    saveDB(); renderTodos();
    if (currentView === 'mine') renderMine();
  }

  doc.addEventListener('click', function (e) {
    var t = e.target.closest('[data-todo]');
    if (t) toggleTodo(t.getAttribute('data-todo'));
  });
  doc.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target.closest('[data-todo]');
    if (t) { e.preventDefault(); toggleTodo(t.getAttribute('data-todo')); }
  });

  var todoForm = $('#todoForm');
  if (todoForm) {
    todoForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = $('#todoInput');
      var v = inp.value.trim();
      if (!v) { toast('先写点什么'); return; }
      DB.todos.push({ id: 'u' + Date.now(), text: v, done: false });
      saveDB(); inp.value = ''; renderTodos();
      toast('已添加待办');
    });
  }
  var todoReset = $('#todoReset');
  if (todoReset) {
    todoReset.addEventListener('click', function () {
      DB.todos = DEFAULT_TODOS.map(function (t) { return { id: t.id, text: t.text, done: false }; });
      saveDB(); renderTodos(); toast('待办已重置');
    });
  }
  renderTodos();

  /* ---------- 11. 智能助手 ---------- */
  var AI_RULES = [
    { k: ['报修', '维修', '坏了', '坏', '不亮', '漏水', '水管', '电路', '灯', '门锁', '空调', '床', '抽屉', '下水', '停电', '插座'], topic: 'repair' },
    { k: ['图书馆', '自习', '座位', '借书', '还书', '关门', '开门', '开放时间', '几点'], topic: 'library' },
    { k: ['吃', '食堂', '饭', '菜', '美食', '早餐', '午餐', '晚餐', '窗口', '价格', '好吃', '人少', '人多', '排队', '错峰'], topic: 'food' },
    { k: ['运动', '健身', '跑步', '操场', '篮球', '羽毛球', '球场', '器械', '游泳'], topic: 'sport' },
    { k: ['快递', '取件', '包裹', '驿站', '单号', '物流'], topic: 'express' },
    { k: ['校园卡', '饭卡', '补卡', '挂失', '充值', '余额', '卡丢'], topic: 'card' },
    { k: ['请假', '离校', '事假', '病假', '辅导员', '外出'], topic: 'leave' },
    { k: ['证明', '成绩单', '在读', '盖章', '留学', '实习证明', '在读证明'], topic: 'proof' },
    { k: ['丢', '丢了', '捡到', '失物', '找东西', '钱包', '钥匙', '手机'], topic: 'lost' },
    { k: ['打印', '超市', '洗衣', '便利店', '文具', '水电', '缴费'], topic: 'service' }
  ];

  var AI_REPLY = {
    repair: {
      text: '宿舍故障走线上报修最省事：填写类型、地点和问题描述，提交后会生成一个报修单号，可以随时查进度。如果是漏水或断电，记得同时给宿管值班室打个电话。',
      acts: [{ label: '打开报修表单', open: 'repair' }, { label: '看报修流程', guide: 'repairFlow' }]
    },
    library: {
      text: '图书馆今天 07:00–22:30 开放，五层是静音自习区，四层可以预约研讨间。期末周会延长到 23:30。',
      acts: [{ label: '查看图书馆详情', open: 'library' }, { label: '自习空间推荐', rec: 'study' }]
    },
    food: {
      text: '子衿餐厅一层出餐快，二层面食档口 11:40 前几乎不排队；琇苑餐厅离北区公寓最近，璞苑餐厅在西田径场旁。人均 8–18 元。',
      acts: [{ label: '看美食推荐', rec: 'food' }]
    },
    sport: {
      text: '东、西田径场都是 06:00–21:30 开放，18:30 开灯，清晨人最少。体育中心的羽毛球场地要提前一天预约，游泳馆周一闭馆。',
      acts: [{ label: '运动健身指南', rec: 'sport' }]
    },
    express: {
      text: '快递代收点 08:30–20:30 营业，周末到 18:00，琇苑和璞苑公寓各有一处。琇苑五号一层还有 24 小时智能柜。包裹免费保管 3 天。',
      acts: [{ label: '查询快递单号', open: 'express' }]
    },
    card: {
      text: '校园卡丢了先线上挂失冻结余额，再带身份证和一寸照片去卡务中心补办，三个工作日可取。',
      acts: [{ label: '看补办流程', guide: 'cardFlow' }]
    },
    leave: {
      text: '请假在系统里提交起止时间、事由和去向，辅导员审批后生效。病假要附医院证明，三天以上由院系复核。',
      acts: [{ label: '看请假流程', guide: 'leaveFlow' }]
    },
    proof: {
      text: '在读证明、成绩单这类材料在教务窗口办，先提交申请等学院盖章，一般当天能取。需要英文版的话提前说明。',
      acts: [{ label: '看证明办理流程', guide: 'proofFlow' }]
    },
    lost: {
      text: '先去失物招领看看最近登记的物品吧，校园卡、雨伞和耳机是最常见的三样。找不到的话可以自己登记一条。',
      acts: [{ label: '打开失物招领', open: 'lost' }]
    },
    service: {
      text: '打印在教学 A 楼一层大厅，24 小时自助；超市在琇苑餐厅旁，07:30–23:00；洗衣房在璞苑公寓一层，扫码启动；校医院在东大门内侧。',
      acts: [{ label: '看便民服务', rec: 'service' }]
    },
    fallback: {
      text: '这个问题我还没学会。你可以问我：宿舍报修、图书馆开放时间、餐厅推荐、快递查询、校园卡补办、请假流程、证明办理，或者直接问我某个服务怎么办。',
      acts: [{ label: '在线报修', open: 'repair' }, { label: '失物招领', open: 'lost' }]
    }
  };

  var aiLog = $('#aiLog'), aiForm = $('#aiForm'), aiInput = $('#aiInput');

  function bubble(html, me) {
    var wrap = doc.createElement('div');
    wrap.className = 'msg' + (me ? ' me' : '');
    wrap.innerHTML = (me ? '' : '<span class="m-av"><svg viewBox="0 0 24 24"><use href="#i-spark"/></svg></span>') +
      '<div class="bub">' + html + '</div>';
    aiLog.appendChild(wrap);
    aiLog.scrollTop = aiLog.scrollHeight;
  }

  function greeting() {
    aiLog.innerHTML = '';
    bubble('你好，我是校园生活助手。告诉我要办什么事，我直接带你到对应功能——比如「宿舍灯不亮了」或者「食堂几点人少」。', false);
    bubble('我熟悉这些事：<b>宿舍报修</b>、<b>图书馆与自习</b>、<b>食堂推荐</b>、<b>快递状态</b>、<b>校园卡补办</b>、<b>请假与证明</b>。也可以先点下面的问题试试。', false);
  }

  function matchTopic(q) {
    var hit = null, best = 0;
    AI_RULES.forEach(function (r) {
      var score = 0;
      r.k.forEach(function (w) { if (q.indexOf(w) > -1) score += w.length; });
      if (score > best) { best = score; hit = r.topic; }
    });
    return hit;
  }

  function askAI(q) {
    q = q.trim();
    if (!q) return;
    bubble(esc(q), true);
    aiInput.value = '';

    var topic = matchTopic(q);
    var reply = AI_REPLY[topic] || AI_REPLY.fallback;

    setTimeout(function () {
      var acts = reply.acts.map(function (a) {
        var attr = a.open ? ' data-ai-open="' + a.open + '"'
          : a.guide ? ' data-ai-guide="' + a.guide + '"'
          : ' data-ai-rec="' + a.rec + '"';
        return '<button class="lk" type="button"' + attr + '>' + esc(a.label) +
          '<svg viewBox="0 0 24 24"><use href="#i-arrow"/></svg></button>';
      }).join('');
      bubble(esc(reply.text) + '<div>' + acts + '</div>', false);
    }, 380);
  }

  if (aiForm) {
    aiForm.addEventListener('submit', function (e) { e.preventDefault(); askAI(aiInput.value); });
  }
  $$('#aiAsk button').forEach(function (b) {
    b.addEventListener('click', function () { askAI(b.getAttribute('data-ask')); });
  });

  doc.addEventListener('click', function (e) {
    var t = e.target.closest('[data-ai-open],[data-ai-guide],[data-ai-rec]');
    if (!t) return;
    if (t.hasAttribute('data-ai-open')) {
      var k = t.getAttribute('data-ai-open');
      if (k === 'repair') openRepair();
      else if (k === 'lost') openLost();
      else if (k === 'library') openLibrary();
      else if (k === 'express') openExpress();
    } else if (t.hasAttribute('data-ai-guide')) {
      openGuide(t.getAttribute('data-ai-guide'));
    } else if (t.hasAttribute('data-ai-rec')) {
      openRec(t.getAttribute('data-ai-rec'));
    }
  });

  greeting();

  /* ---------- 13. 我的空间 ---------- */
  function renderMine() {
    // 报修单
    var box = $('#mineRepairs');
    if (box) {
      if (!DB.repairs.length) {
        box.innerHTML = '<div class="empty"><svg viewBox="0 0 24 24"><use href="#i-wrench"/></svg>还没有报修记录。<br>提交一次报修后，这里会显示单号和处理进度。</div>';
      } else {
        box.innerHTML = DB.repairs.map(function (r) {
          return '<div class="list-row" style="margin-bottom:10px">' +
            '<span class="lr-ico"><svg viewBox="0 0 24 24"><use href="#i-wrench"/></svg></span>' +
            '<span class="lr-main"><b>' + esc(r.type) + ' · ' + esc(r.place) + (r.room ? ' ' + esc(r.room) : '') + '</b>' +
              '<small>' + esc(r.no) + ' · ' + esc(r.time) + '</small></span>' +
            statusPill(r.status) +
            '<button class="btn btn-soft btn-sm" type="button" data-view-repair="' + esc(r.no) + '" style="margin-left:8px">详情</button>' +
          '</div>';
        }).join('');
      }
    }
    var rc = $('#repairCnt');
    if (rc) rc.textContent = '共 ' + DB.repairs.length + ' 条';

    // 收藏
    var fb = $('#mineFavs');
    if (fb) {
      if (!DB.favs.length) {
        fb.innerHTML = '<div class="empty"><svg viewBox="0 0 24 24"><use href="#i-heart"/></svg>还没有收藏。<br>在生活推荐卡片上点心形图标即可收藏。</div>';
      } else {
        fb.innerHTML = DB.favs.map(function (id) {
          var r = RECS[id];
          if (!r) return '';
          return '<div class="list-row" style="margin-bottom:10px">' +
            '<span class="lr-ico"><svg viewBox="0 0 24 24"><use href="#i-heart"/></svg></span>' +
            '<span class="lr-main"><b>' + esc(r.title) + '</b><small>' + esc(r.rows[0][1]) + '</small></span>' +
            '<button class="btn btn-soft btn-sm" type="button" data-open-fav="' + id + '">查看</button>' +
          '</div>';
        }).join('');
      }
    }
    var fc = $('#favCnt');
    if (fc) fc.textContent = '共 ' + DB.favs.length + ' 项';

    // 统计
    var m1 = $('#msRepair'), m2 = $('#msFav'), m3 = $('#msTodo');
    if (m1) m1.textContent = DB.repairs.length;
    if (m2) m2.textContent = DB.favs.length;
    if (m3) m3.textContent = DB.todos.filter(function (t) { return t.done; }).length;

    renderTodos();
  }

  doc.addEventListener('click', function (e) {
    var v = e.target.closest('[data-view-repair]');
    if (v) { openRepairDetail(v.getAttribute('data-view-repair')); return; }
    var f = e.target.closest('[data-open-fav]');
    if (f) { openRec(f.getAttribute('data-open-fav')); return; }
    var a = e.target.closest('[data-advance]');
    if (a) {
      var no = a.getAttribute('data-advance');
      var order = ['已受理', '维修中', '已完成'];
      DB.repairs.forEach(function (r) {
        if (r.no === no) {
          var i = order.indexOf(r.status);
          r.status = order[Math.min(i + 1, 2)];
          a.disabled = r.status === '已完成';
          a.textContent = r.status === '已完成' ? '已完成' : '模拟推进进度';
          toast('状态已更新为「' + r.status + '」');
        }
      });
      saveDB(); renderMine();
      // 刷新抽屉里的状态行
      var dd = $$('.dt-row dd', sheetBody);
      if (dd.length >= 5) {
        DB.repairs.forEach(function (r) {
          if (r.no === no) dd[4].innerHTML = statusPill(r.status);
        });
      }
    }
  });

  /* ---------- 14. 全局搜索 ---------- */
  function searchAll(q) {
    q = q.trim().toLowerCase();
    if (!q) return [];
    var out = [];
    var SVC = [
      { label: '宿舍报修', open: 'repair' }, { label: '失物招领', open: 'lost' },
      { label: '图书馆', open: 'library' }, { label: '快递查询', open: 'express' }
    ];
    SVC.forEach(function (s) { if (s.label.indexOf(q) > -1) out.push({ type: '服务', label: s.label, open: s.open }); });
    Object.keys(RECS).forEach(function (id) {
      var r = RECS[id];
      if (r.title.indexOf(q) > -1 || r.intro.indexOf(q) > -1 || r.list.join('').indexOf(q) > -1) {
        out.push({ type: '推荐', label: r.title, rec: id });
      }
    });
    Object.keys(GUIDES).forEach(function (k) {
      var g = GUIDES[k];
      if (g.title.indexOf(q) > -1 || g.steps.join('').indexOf(q) > -1) out.push({ type: '流程', label: g.title, guide: k });
    });
    return out.slice(0, 12);
  }

  function doSearch(q) {
    var res = searchAll(q);
    var html;
    if (!res.length) {
      html = '<div class="empty"><svg viewBox="0 0 24 24"><use href="#i-search"/></svg>没有找到「' + esc(q) + '」相关的内容。<br>试试「报修」「图书馆」「快递」「请假」这些词。</div>' +
        '<div class="dt-act"><button class="btn btn-primary" data-ai-ask="' + esc(q) + '">交给智能助手</button></div>';
    } else {
      html = '<p style="font-size:13px;color:#94A3B8;margin-bottom:14px">找到 ' + res.length + ' 条与「' + esc(q) + '」相关的结果</p>' +
        res.map(function (r, i) {
          var attr = r.open ? ' data-ai-open="' + r.open + '"'
            : r.rec ? ' data-ai-rec="' + r.rec + '"'
            : ' data-ai-guide="' + r.guide + '"';
          return '<button class="list-row" type="button" style="width:100%;text-align:left"' + attr + '>' +
            '<span class="lr-ico"><svg viewBox="0 0 24 24"><use href="#i-search"/></svg></span>' +
            '<span class="lr-main"><b>' + esc(r.label) + '</b><small>点击直接打开</small></span>' +
            '<span class="pill prog">' + esc(r.type) + '</span>' +
          '</button>';
        }).join('');
    }
    openSheet({ kicker: '搜索结果', title: '「' + q + '」', html: html, focus: false });
  }

  var heroSearch = $('#heroSearch'), heroQ = $('#heroQ');
  if (heroSearch) {
    heroSearch.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = heroQ.value.trim();
      if (!q) { heroQ.focus(); return; }
      doSearch(q);
    });
  }
  $$('[data-chip]').forEach(function (b) {
    b.addEventListener('click', function () {
      heroQ.value = b.getAttribute('data-chip');
      doSearch(heroQ.value);
    });
  });

  doc.addEventListener('click', function (e) {
    var t = e.target.closest('[data-ai-ask]');
    if (t) {
      var q = t.getAttribute('data-ai-ask');
      closeSheet();
      navTo('home');
      setTimeout(function () {
        goSection('assistant-sec');
        askAI(q);
      }, 380);
    }
  });

  /* ---------- 14.5 首屏欢迎卡 / 折叠搜索 ---------- */
  var stageCard = $('#stageCard'), scClose = $('#scClose'), scReopen = $('#scReopen');
  if (scClose && stageCard) {
    scClose.addEventListener('click', function () {
      stageCard.hidden = true;
      if (scReopen) scReopen.hidden = false;
    });
  }
  if (scReopen && stageCard) {
    scReopen.addEventListener('click', function () {
      stageCard.hidden = false;
      scReopen.hidden = true;
    });
  }
  var scGo = $('#scGo');
  if (scGo) {
    scGo.addEventListener('click', function () { goSection('services'); });
  }

  var navSearch = $('.nav-search');
  if (navSearch) {
    navSearch.addEventListener('click', function () {
      if (window.innerWidth <= 1024) {
        navSearch.classList.add('is-on');
        var q = $('#heroQ');
        if (q) q.focus();
      }
    });
    doc.addEventListener('click', function (e) {
      if (!navSearch.contains(e.target)) navSearch.classList.remove('is-on');
    });
  }

  /* ---------- 15. 初始化 ---------- */
  syncFavUI();
  renderMine();

  // 首屏若无 hash，确保 home 激活
  if (!VIEWS[currentView]) switchView('home');

})();
