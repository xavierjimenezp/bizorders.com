(() => {
  "use strict";

  const STAGES = ["new", "packing", "transit", "delivered"];
  const STAGE_TITLES = {
    new: "Order Confirmed",
    packing: "Picked & Packed",
    transit: "Carrier Scan",
    delivered: "Delivered"
  };

  let nextOrderSeq = 4115;

  const orders = [
    {
      id: "ORD-4102",
      customer: "Juniper Home Retail",
      channel: "Wholesale",
      priority: "Rush",
      stage: "new",
      value: 2480,
      items: "14 cartons · Cedar organizers & oak display trays",
      carrier: "UPS Freight",
      tracking: "1Z9940A2039184",
      timestamps: ["08:14 AM · PO validated", "Pending pick wave", "Pending handoff", "Est. Thu 14:00"]
    },
    {
      id: "ORD-4104",
      customer: "Alder & Pine Studio",
      channel: "Direct",
      priority: "Standard",
      stage: "new",
      value: 690,
      items: "4 cartons · Brass label holders & archival boxes",
      carrier: "FedEx Ground",
      tracking: "FX-774129801",
      timestamps: ["08:42 AM · Web checkout", "Pending pick wave", "Pending handoff", "Est. Fri 16:00"]
    },
    {
      id: "ORD-4105",
      customer: "Field & Fold Flagship",
      channel: "Direct",
      priority: "Rush",
      stage: "packing",
      value: 1420,
      items: "8 cartons · Heavyweight linen bins & aprons",
      carrier: "DHL Express",
      tracking: "DHL-55209412",
      timestamps: ["Yesterday 17:10", "Today 09:05 · Station 4", "Awaiting 15:00 pickup", "Est. Tomorrow"]
    },
    {
      id: "ORD-4107",
      customer: "Mercer Trade Supply",
      channel: "Marketplace",
      priority: "Standard",
      stage: "packing",
      value: 1180,
      items: "6 cartons · Reinforced kraft mailers & tape",
      carrier: "UPS Ground",
      tracking: "1Z9940B8810244",
      timestamps: ["Yesterday 19:22", "Today 09:30 · Station 2", "Awaiting manifest", "Est. Fri 12:00"]
    },
    {
      id: "ORD-4108",
      customer: "Harbor Craft Collective",
      channel: "Marketplace",
      priority: "Rush",
      stage: "transit",
      value: 2150,
      items: "11 cartons · Countertop display starter kits",
      carrier: "UPS Freight",
      tracking: "1Z9940C5129001",
      timestamps: ["Mon 11:04", "Mon 14:40 · Verified", "Tue 06:15 · Regional Hub", "Out for delivery"]
    },
    {
      id: "ORD-4110",
      customer: "Morrow Design Co.",
      channel: "Wholesale",
      priority: "Standard",
      stage: "transit",
      value: 1840,
      items: "10 cartons · Brushed brass hardware assortment",
      carrier: "FedEx Freight",
      tracking: "FX-889231044",
      timestamps: ["Mon 09:15", "Mon 13:20 · Verified", "Tue 07:45 · Departed Hub", "Est. Tomorrow 11:00"]
    },
    {
      id: "ORD-4098",
      customer: "North Workshop HQ",
      channel: "Wholesale",
      priority: "Standard",
      stage: "delivered",
      value: 1960,
      items: "12 cartons · Seasonal stock replenishment",
      carrier: "FedEx Ground",
      tracking: "FX-771029482",
      timestamps: ["Fri 10:12", "Fri 15:05 · Packed", "Sat 08:30 · Transit", "Mon 09:18 · Signed"]
    },
    {
      id: "ORD-4099",
      customer: "Cove Boutique Market",
      channel: "Direct",
      priority: "Standard",
      stage: "delivered",
      value: 1120,
      items: "5 cartons · Canvas picking totes & hangers",
      carrier: "UPS Ground",
      tracking: "1Z9940D2014418",
      timestamps: ["Fri 14:30", "Fri 16:40 · Packed", "Sun 12:15 · Local Hub", "Mon 11:44 · Signed"]
    }
  ];

  const SAMPLE_INCOMING = [
    { customer: "Vero Modern Goods", channel: "Wholesale", priority: "Rush", value: 1940, items: "9 cartons · Oak trays & brass brackets", carrier: "UPS Freight" },
    { customer: "Kestrel Retail Co.", channel: "Marketplace", priority: "Standard", value: 870, items: "5 cartons · Corrugated mailers & tape", carrier: "FedEx Ground" },
    { customer: "Linden Workspace", channel: "Direct", priority: "Rush", value: 1320, items: "7 cartons · Cedar organizers & linen bins", carrier: "DHL Express" }
  ];

  const state = {
    channel: "All",
    priority: "All",
    selectedId: "ORD-4108"
  };

  const toastEl = document.getElementById("ops-toast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2800);
  }

  // Mobile nav
  const menuBtn = document.querySelector(".ops-menu-btn");
  const navEl = document.getElementById("ops-nav");
  if (menuBtn && navEl) {
    menuBtn.addEventListener("click", () => {
      const open = navEl.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
  }

  const boardEl = document.getElementById("kanban-board");
  if (!boardEl) return;

  const channelBtns = document.querySelectorAll(".ch-btn");
  const prioritySelect = document.getElementById("priority-filter");
  const simOrderBtn = document.getElementById("simulate-order-btn");
  const tlAdvanceBtn = document.getElementById("tl-advance-btn");

  function fmtUSD(num) {
    return "$" + Number(num).toLocaleString("en-US");
  }

  function filteredOrders() {
    return orders.filter((ord) => {
      if (state.channel !== "All" && ord.channel !== state.channel) return false;
      if (state.priority !== "All" && ord.priority !== state.priority) return false;
      return true;
    });
  }

  function updateTicker() {
    const totalVal = orders.reduce((sum, o) => sum + o.value, 0);
    const delivered = orders.filter((o) => o.stage === "delivered").length;
    const inFlight = orders.length - delivered;

    const set = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    set("tk-total-orders", String(orders.length));
    set("tk-pipeline-val", fmtUSD(totalVal));
    set("tk-in-flight", String(inFlight));
    set("tk-delivered", String(delivered));
  }

  function renderTimeline() {
    const ord = orders.find((o) => o.id === state.selectedId) || orders[0];
    if (!ord) return;
    const stageIdx = STAGES.indexOf(ord.stage);

    const set = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    set("tl-title", ord.id + " · " + ord.customer + " (" + ord.channel + ")");
    set("tl-carrier", "Carrier: " + ord.carrier);
    set("tl-tracking", "Tracking: " + ord.tracking);
    set("tl-total", fmtUSD(ord.value));
    set("tl-items", "Contents: " + ord.items);

    const trackEl = document.getElementById("milestone-track");
    if (trackEl) {
      trackEl.innerHTML = STAGES.map((st, idx) => {
        let cls = "milestone-step";
        if (idx < stageIdx) cls += " is-done";
        else if (idx === stageIdx) cls += " is-current";
        const statusTxt = idx < stageIdx ? "COMPLETED" : idx === stageIdx ? "ACTIVE STAGE" : "UPCOMING";
        return (
          '<li class="' +
          cls +
          '"><span>' +
          statusTxt +
          "</span><strong>" +
          STAGE_TITLES[st] +
          "</strong><small>" +
          ord.timestamps[idx] +
          "</small></li>"
        );
      }).join("");
    }

    if (tlAdvanceBtn) {
      if (stageIdx >= STAGES.length - 1) {
        tlAdvanceBtn.disabled = true;
        tlAdvanceBtn.textContent = "Order Delivered ✓";
      } else {
        tlAdvanceBtn.disabled = false;
        tlAdvanceBtn.textContent = "Advance to " + STAGE_TITLES[STAGES[stageIdx + 1]] + " →";
      }
    }
  }

  function renderBoard() {
    const visible = filteredOrders();
    STAGES.forEach((stage) => {
      const laneEl = document.getElementById("lane-" + stage);
      const cntEl = document.getElementById("cnt-" + stage);
      const valEl = document.getElementById("val-" + stage);
      const laneOrders = visible.filter((o) => o.stage === stage);
      const laneSum = laneOrders.reduce((sum, o) => sum + o.value, 0);

      if (cntEl) cntEl.textContent = String(laneOrders.length);
      if (valEl) valEl.textContent = fmtUSD(laneSum);

      if (!laneEl) return;
      if (laneOrders.length === 0) {
        laneEl.innerHTML = '<div class="lane-empty">No matching orders in this stage</div>';
        return;
      }

      laneEl.innerHTML = laneOrders
        .map((ord) => {
          const selectedCls = ord.id === state.selectedId ? " is-selected" : "";
          const prioCls = ord.priority === "Rush" ? "prio-pill--rush" : "prio-pill--standard";
          const actionHtml =
            stage === "delivered"
              ? '<div class="delivered-stamp">Delivered ✓</div>'
              : '<button type="button" class="btn-advance" data-advance-id="' + ord.id + '">Advance Stage →</button>';

          return (
            '<article class="order-card order-card--' +
            stage +
            selectedCls +
            '" data-order-id="' +
            ord.id +
            '">' +
            '<div class="order-card__top">' +
            '<span class="order-id">' +
            ord.id +
            "</span>" +
            '<span class="prio-pill ' +
            prioCls +
            '">' +
            ord.priority +
            "</span>" +
            "</div>" +
            '<div class="order-customer">' +
            ord.customer +
            "</div>" +
            '<p class="order-summary">' +
            ord.items +
            "</p>" +
            '<div class="order-meta">' +
            '<span class="order-channel">' +
            ord.channel +
            "</span>" +
            '<span class="order-amount">' +
            fmtUSD(ord.value) +
            "</span>" +
            "</div>" +
            actionHtml +
            "</article>"
          );
        })
        .join("");
    });

    updateTicker();
    renderTimeline();
  }

  function advanceOrder(orderId) {
    const ord = orders.find((o) => o.id === orderId);
    if (!ord) return;
    const idx = STAGES.indexOf(ord.stage);
    if (idx >= STAGES.length - 1) return;
    const nextStage = STAGES[idx + 1];
    ord.stage = nextStage;
    ord.timestamps[idx + 1] = "Just now · Updated live";
    state.selectedId = ord.id;
    renderBoard();
    showToast(ord.id + " moved to " + STAGE_TITLES[nextStage] + ".");
  }

  boardEl.addEventListener("click", (event) => {
    const advBtn = event.target.closest(".btn-advance");
    if (advBtn) {
      event.stopPropagation();
      advanceOrder(advBtn.dataset.advanceId);
      return;
    }
    const card = event.target.closest(".order-card");
    if (card) {
      state.selectedId = card.dataset.orderId;
      renderBoard();
    }
  });

  if (tlAdvanceBtn) {
    tlAdvanceBtn.addEventListener("click", () => advanceOrder(state.selectedId));
  }

  channelBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.channel = btn.dataset.channel || "All";
      channelBtns.forEach((el) => el.classList.toggle("is-active", el === btn));
      renderBoard();
    });
  });

  if (prioritySelect) {
    prioritySelect.addEventListener("change", () => {
      state.priority = prioritySelect.value;
      renderBoard();
    });
  }

  if (simOrderBtn) {
    simOrderBtn.addEventListener("click", () => {
      const tpl = SAMPLE_INCOMING[nextOrderSeq % SAMPLE_INCOMING.length];
      const newId = "ORD-" + nextOrderSeq;
      nextOrderSeq += 1;
      const newOrder = {
        id: newId,
        customer: tpl.customer,
        channel: tpl.channel,
        priority: tpl.priority,
        stage: "new",
        value: tpl.value,
        items: tpl.items,
        carrier: tpl.carrier,
        tracking: "SIM-" + (800000 + nextOrderSeq * 13),
        timestamps: ["Just now · Intake created", "Queued for wave pick", "Pending carrier", "ETA 2 business days"]
      };
      orders.unshift(newOrder);
      state.selectedId = newId;
      if (state.channel !== "All" && state.channel !== newOrder.channel) {
        state.channel = "All";
        channelBtns.forEach((el) => el.classList.toggle("is-active", el.dataset.channel === "All"));
      }
      renderBoard();
      showToast("Injected new order " + newId + " (" + newOrder.customer + ") into New Intake.");
    });
  }

  renderBoard();
})();
