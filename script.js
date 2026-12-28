const JAR_FLAVORS = [
  { id: "classic", th: "คลาสสิก", en: "Classic", price: 135 },
  { id: "bbq", th: "บาร์บีคิว", en: "BBQ", price: 135 },
  { id: "seaweed", th: "สาหร่าย", en: "Seaweed", price: 135 },
  { id: "wasabi", th: "วาซาบิ", en: "Wasabi", price: 135 },
  { id: "mala", th: "หม่าล่า", en: "Mala", price: 135 },
  { id: "truffle", th: "ทรัฟเฟิล", en: "Truffle", price: 165 }
];

const BAG_FLAVORS = [
  { id: "classic", th: "คลาสสิก", en: "Classic", price: 155 },
  { id: "bbq", th: "บาร์บีคิว", en: "BBQ", price: 155 },
  { id: "seaweed", th: "สาหร่าย", en: "Seaweed", price: 155 },
  { id: "truffle", th: "ทรัฟเฟิล", en: "Truffle", price: 165 }
];

const KARITO_FLAVORS = [
  { id: "classic", th: "คลาสสิก", en: "Classic", price: 145 },
  { id: "bbq", th: "บาร์บีคิว", en: "BBQ", price: 145 },
  { id: "bangkok", th: "แซ่บบางกอก", en: "Bangkok Zabb", price: 145 },
  { id: "truffle", th: "อิตตาเลี่ยน แบล็คทรัฟเฟิล", en: "Italian Black Truffle", price: 145 }
];

const state = {
  lang: "TH",
  shipping: 0,
  jars: Object.fromEntries(JAR_FLAVORS.map((f) => [f.id, 0])),
  bags: Object.fromEntries(BAG_FLAVORS.map((f) => [f.id, 0])),
  karito: Object.fromEntries(KARITO_FLAVORS.map((f) => [f.id, 0])),
  emptyBox: 0,
  joyfulBoxes: [],
  doubleJarBoxes: [],
  doubleBagBoxes: [],
  bonusJar: {},
  bonusBag: {},
  lastBonusQuotaKey: ""
};

const fmt = (n) => Number(n || 0).toLocaleString("en-US");
const sumObj = (obj) => Object.values(obj).reduce((a, b) => a + b, 0);

function calcKaritoTotal(qty) {
  let rem = qty;
  let total = 0;
  while (rem >= 4) { total += 535; rem -= 4; }
  while (rem >= 2) { total += 270; rem -= 2; }
  total += rem * 145;
  return total;
}

function calcGiftTotal() {
  let total = state.emptyBox * 60;
  for (const flavors of state.joyfulBoxes) {
    total += 590 + flavors.filter((id) => id === "truffle").length * 30;
  }
  for (const flavors of state.doubleJarBoxes) {
    total += 315 + flavors.filter((id) => id === "truffle").length * 30;
  }
  for (const flavors of state.doubleBagBoxes) {
    total += 355 + flavors.filter((id) => id === "truffle").length * 30;
  }
  return total;
}

function renderAccordions() {
  const container = document.getElementById("accordionContainer");
  container.innerHTML = "";

  const makeSection = (title, isOpen, contentBuilder) => {
    const item = document.createElement("div");
    item.className = `acc-item ${isOpen ? "open" : ""}`;
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "acc-trigger";
    trigger.innerHTML = `<span>${title}</span><span>${isOpen ? "−" : "+"}</span>`;
    trigger.addEventListener("click", () => {
      item.classList.toggle("open");
      trigger.lastElementChild.textContent = item.classList.contains("open") ? "−" : "+";
    });

    const panel = document.createElement("div");
    panel.className = "acc-panel";
    const inner = document.createElement("div");
    inner.className = "acc-inner";
    contentBuilder(inner);
    panel.appendChild(inner);

    item.append(trigger, panel);
    container.appendChild(item);
  };

  const buildFlavorRows = (inner, list, mapObj) => {
    list.forEach((f) => {
      const row = document.createElement("div");
      row.className = "item-row";
      row.innerHTML = `
        <div class="item-meta">
          <strong>${f.th}</strong>
          <small>${f.price.toFixed(2)} บาท</small>
        </div>
        <div class="stepper">
          <button type="button" data-act="dec">−</button>
          <span>${mapObj[f.id]}</span>
          <button type="button" data-act="inc">+</button>
        </div>
      `;
      row.querySelector('[data-act="dec"]').onclick = () => {
        mapObj[f.id] = Math.max(0, mapObj[f.id] - 1);
        renderAll();
      };
      row.querySelector('[data-act="inc"]').onclick = () => {
        mapObj[f.id] += 1;
        renderAll();
      };
      inner.appendChild(row);
    });
  };

  makeSection("SAKU SAKU แบบกระปุก", true, (inner) => buildFlavorRows(inner, JAR_FLAVORS, state.jars));
  makeSection("SAKU SAKU แบบถุง", false, (inner) => buildFlavorRows(inner, BAG_FLAVORS, state.bags));
  makeSection("ขนมอกไก่อบกรอบ Karito แบบกระปุก", false, (inner) => buildFlavorRows(inner, KARITO_FLAVORS, state.karito));

  makeSection("สินค้าชุดของขวัญ", false, (inner) => {
    const emptyRow = document.createElement("div");
    emptyRow.className = "item-row";
    emptyRow.innerHTML = `
      <div class="item-meta"><strong>ชุดของขวัญเปล่า</strong><small>60.00 บาท</small></div>
      <div class="stepper">
        <button type="button" id="emptyDec">−</button>
        <span>${state.emptyBox}</span>
        <button type="button" id="emptyInc">+</button>
      </div>
    `;
    emptyRow.querySelector("#emptyDec").onclick = () => { state.emptyBox = Math.max(0, state.emptyBox - 1); renderAll(); };
    emptyRow.querySelector("#emptyInc").onclick = () => { state.emptyBox += 1; renderAll(); };
    inner.appendChild(emptyRow);

    const buildGiftSet = (label, basePrice, stateArr, slots, flavorPool) => {
      const box = document.createElement("div");
      box.className = "gift-box";
      box.innerHTML = `
        <div class="gift-head">
          <div><strong>${label}</strong><div class="muted">${basePrice} บาท (+30/ทรัฟเฟิล)</div></div>
          <div class="stepper">
            <button type="button" data-g="dec">−</button>
            <span>${stateArr.length}</span>
            <button type="button" data-g="inc">+</button>
          </div>
        </div>
      `;
      box.querySelector('[data-g="dec"]').onclick = () => { stateArr.pop(); renderAll(); };
      box.querySelector('[data-g="inc"]').onclick = () => {
        stateArr.push(Array(slots).fill(flavorPool[0].id));
        renderAll();
      };

      stateArr.forEach((picked, idx) => {
        const slotWrap = document.createElement("div");
        slotWrap.className = "gift-slots";
        for (let s = 0; s < slots; s++) {
          const sel = document.createElement("select");
          flavorPool.forEach((f) => {
            const opt = document.createElement("option");
            opt.value = f.id;
            opt.textContent = `${f.th}${f.id === "truffle" ? " (+30)" : ""}`;
            if (picked[s] === f.id) opt.selected = true;
            sel.appendChild(opt);
          });
          sel.onchange = (e) => {
            stateArr[idx][s] = e.target.value;
            renderAll();
          };
          slotWrap.appendChild(sel);
        }
        box.appendChild(slotWrap);
      });
      inner.appendChild(box);
    };

    buildGiftSet("Saku Saku Joyful Box", 590, state.joyfulBoxes, 4, JAR_FLAVORS);
    buildGiftSet("Saku Saku Double joy 2 กระปุก", 315, state.doubleJarBoxes, 2, JAR_FLAVORS);
    buildGiftSet("Saku Saku Double joy 2 ถุง", 355, state.doubleBagBoxes, 2, BAG_FLAVORS);
  });
}

function checkBonusModal(jarBonusQty, bagBonusQty) {
  const key = `${jarBonusQty}:${bagBonusQty}`;
  if ((jarBonusQty > 0 || bagBonusQty > 0) && key !== state.lastBonusQuotaKey) {
    state.lastBonusQuotaKey = key;
    openBonusModal(jarBonusQty, bagBonusQty);
  }
}

function openBonusModal(jarQuota, bagQuota) {
  const modal = document.getElementById("bonusModal");
  const list = document.getElementById("bonusChoices");
  document.getElementById("bonusDesc").textContent =
    `สิทธิ์แถมกระปุก: ${jarQuota} ชิ้น | สิทธิ์แถมถุง: ${bagQuota} ชิ้น (ไม่คละกัน)`;
  list.innerHTML = "";

  const addGroup = (title, flavors, targetMap, quota) => {
    if (quota <= 0) return;
    const h = document.createElement("strong");
    h.textContent = `${title} (เลือกได้ ${quota} ชิ้น)`;
    list.appendChild(h);
    flavors.forEach((f) => {
      const cur = targetMap[f.id] || 0;
      const row = document.createElement("div");
      row.className = "item-row";
      row.innerHTML = `<span>${f.th}</span><div class="stepper"><button type="button">−</button><span>${cur}</span><button type="button">+</button></div>`;
      const [dec, inc] = row.querySelectorAll("button");
      dec.onclick = () => { targetMap[f.id] = Math.max(0, (targetMap[f.id] || 0) - 1); openBonusModal(jarQuota, bagQuota); };
      inc.onclick = () => {
        const used = sumObj(targetMap);
        if (used < quota) {
          targetMap[f.id] = (targetMap[f.id] || 0) + 1;
          openBonusModal(jarQuota, bagQuota);
        }
      };
      list.appendChild(row);
    });
  };

  addGroup("แถมแบบกระปุก", JAR_FLAVORS, state.bonusJar, jarQuota);
  addGroup("แถมแบบถุง", BAG_FLAVORS, state.bonusBag, bagQuota);
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
}

function renderSummary() {
  const jarQty = sumObj(state.jars);
  const bagQty = sumObj(state.bags);
  const karitoQty = sumObj(state.karito);

  const jarTotal = JAR_FLAVORS.reduce((s, f) => s + state.jars[f.id] * f.price, 0);
  const bagTotal = BAG_FLAVORS.reduce((s, f) => s + state.bags[f.id] * f.price, 0);
  const karitoTotal = calcKaritoTotal(karitoQty);
  const giftTotal = calcGiftTotal();

  const bundleSets = Math.floor(jarQty / 3) + Math.floor(bagQty / 3);
  const bundleDiscount = bundleSets * 15;
  const shipping = Math.max(0, Number(state.shipping) || 0);
  const grandTotal = jarTotal + bagTotal + karitoTotal + giftTotal - bundleDiscount + shipping;

  document.getElementById("statDiscount").textContent = `${fmt(bundleDiscount)} บาท`;
  document.getElementById("statShipping").textContent = `${fmt(shipping)} บาท`;
  document.getElementById("statGrandTotal").textContent = `${fmt(grandTotal)} บาท`;

  const jarBonusQuota = Math.floor(jarQty / 15);
  const bagBonusQuota = Math.floor(bagQty / 15);
  checkBonusModal(jarBonusQuota, bagBonusQuota);

  const isEN = state.lang === "EN";
  const blocks = [];

  if (jarQty > 0) {
    const lines = JAR_FLAVORS.filter((f) => state.jars[f.id] > 0)
      .map((f) => `- ${isEN ? f.en : f.th} x ${state.jars[f.id]}`);
    blocks.push(`${isEN ? "SAKU SAKU Buttons" : "SAKU SAKU แบบกระปุก"} (${fmt(jarTotal)} ${isEN ? "THB" : "บาท"})\n${lines.join("\n")}`);
  }

  if (bagQty > 0) {
    const lines = BAG_FLAVORS.filter((f) => state.bags[f.id] > 0)
      .map((f) => `- ${isEN ? f.en : f.th} x ${state.bags[f.id]}`);
    blocks.push(`${isEN ? "SAKU SAKU Bags" : "SAKU SAKU แบบถุง"} (${fmt(bagTotal)} ${isEN ? "THB" : "บาท"})\n${lines.join("\n")}`);
  }

  if (karitoQty > 0) {
    const lines = KARITO_FLAVORS.filter((f) => state.karito[f.id] > 0)
      .map((f) => `- ${isEN ? f.en : f.th} x ${state.karito[f.id]}`);
    blocks.push(`${isEN ? "Karito Buttons" : "Karito แบบกระปุก"} (${fmt(karitoTotal)} ${isEN ? "THB" : "บาท"})\n${lines.join("\n")}`);
  }

  if (giftTotal > 0) {
    const lines = [];
    if (state.emptyBox > 0) lines.push(`- ${isEN ? "Empty Gift Box" : "ชุดของขวัญเปล่า"} x ${state.emptyBox}`);
    state.joyfulBoxes.forEach((arr, i) => lines.push(`- Joyful Box #${i + 1}: ${arr.join(", ")}`));
    state.doubleJarBoxes.forEach((arr, i) => lines.push(`- Double Joy 2 ${isEN ? "Buttons" : "กระปุก"} #${i + 1}: ${arr.join(", ")}`));
    state.doubleBagBoxes.forEach((arr, i) => lines.push(`- Double Joy 2 Bags #${i + 1}: ${arr.join(", ")}`));
    blocks.push(`${isEN ? "Gift Sets" : "สินค้าชุดของขวัญ"} (${fmt(giftTotal)} ${isEN ? "THB" : "บาท"})\n${lines.join("\n")}`);
  }

  const bonusLines = [];
  JAR_FLAVORS.forEach((f) => { if (state.bonusJar[f.id] > 0) bonusLines.push(`- FREE ${isEN ? f.en : f.th} (${isEN ? "Button" : "กระปุก"}) x ${state.bonusJar[f.id]}`); });
  BAG_FLAVORS.forEach((f) => { if (state.bonusBag[f.id] > 0) bonusLines.push(`- FREE ${isEN ? f.en : f.th} (${isEN ? "Bag" : "ถุง"}) x ${state.bonusBag[f.id]}`); });
  if (bonusLines.length) blocks.push(`${isEN ? "Free Items (15+1)" : "ของแถม (15 แถม 1)"}\n${bonusLines.join("\n")}`);

  const discountText = isEN
    ? `3-piece bundle discount ${bundleSets} x 15 = ${fmt(bundleDiscount)}`
    : `ส่วนลด 3 ชิ้นราคาพิเศษ ${bundleSets} x 15 = ${fmt(bundleDiscount)}`;

  const totalsText = isEN
    ? `Shipping: ${fmt(shipping)} THB\nTotal: ${fmt(grandTotal)} THB`
    : `ค่าจัดส่ง: ${fmt(shipping)} บาท\nยอดรวมทั้งสิ้น: ${fmt(grandTotal)} บาท`;

  const paymentText = isEN
    ? [
        "Bank Name: Bank for Agriculture and Agricultural Cooperatives(BAAC)",
        "Account Name: Sugset Vejasit",
        "Account Number: 020-133781-362"
      ].join("\n")
    : [
        "กรุณาโอนชำระไปยัง",
        "ธนาคารไทยพาณิชย์ 413-128091-7",
        "บริษัท ซากุ ซากุ แปซิฟิค เทรด จำกัด"
      ].join("\n");

  document.getElementById("summaryOutput").value = [
    blocks.join("\n\n"),
    discountText,
    totalsText,
    paymentText
  ].filter(Boolean).join("\n\n");
}

function renderAll() {
  renderAccordions();
  renderSummary();
}

document.getElementById("btnLangTH").onclick = () => {
  state.lang = "TH";
  document.getElementById("btnLangTH").classList.add("active");
  document.getElementById("btnLangEN").classList.remove("active");
  document.getElementById("copyBtn").textContent = "คัดลอกข้อความ";
  renderSummary();
};

document.getElementById("btnLangEN").onclick = () => {
  state.lang = "EN";
  document.getElementById("btnLangEN").classList.add("active");
  document.getElementById("btnLangTH").classList.remove("active");
  document.getElementById("copyBtn").textContent = "Copy Summary";
  renderSummary();
};

document.getElementById("shippingInput").oninput = (e) => {
  state.shipping = e.target.value;
  renderSummary();
};

document.querySelectorAll(".chip[data-ship]").forEach((btn) => {
  btn.onclick = () => {
    state.shipping = Number(btn.dataset.ship);
    document.getElementById("shippingInput").value = state.shipping;
    renderSummary();
  };
});

document.getElementById("copyBtn").onclick = async () => {
  const ta = document.getElementById("summaryOutput");
  try {
    await navigator.clipboard.writeText(ta.value);
  } catch {
    ta.select();
    document.execCommand("copy");
  }
  document.getElementById("toastMsg").textContent = state.lang === "EN" ? "Copied!" : "คัดลอกแล้ว!";
  setTimeout(() => { document.getElementById("toastMsg").textContent = ""; }, 1800);
};

document.getElementById("resetBtn").onclick = () => {
  Object.keys(state.jars).forEach((k) => (state.jars[k] = 0));
  Object.keys(state.bags).forEach((k) => (state.bags[k] = 0));
  Object.keys(state.karito).forEach((k) => (state.karito[k] = 0));
  state.emptyBox = 0;
  state.joyfulBoxes = [];
  state.doubleJarBoxes = [];
  state.doubleBagBoxes = [];
  state.bonusJar = {};
  state.bonusBag = {};
  state.lastBonusQuotaKey = "";
  state.shipping = 0;
  document.getElementById("shippingInput").value = 0;
  renderAll();
};

document.getElementById("clearBonusBtn").onclick = () => {
  state.bonusJar = {};
  state.bonusBag = {};
  renderSummary();
  document.getElementById("bonusModal").classList.add("hidden");
};

document.getElementById("closeBonusModal").onclick = () => {
  document.getElementById("bonusModal").classList.add("hidden");
  renderSummary();
};

renderAll();
