const server = true;
("use strict");
const $ = (s) => document.querySelector(s),
  root = $("#app"),
  msg = $("#notice");
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const money = (n) => "¥" + Number(n).toLocaleString("en-US");
const day = (n = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
const id = () => crypto.randomUUID();
const btn = (title, action, key = "", cls = "") =>
  `<button type="button" data-do="${action}" data-key="${esc(key)}" class="${cls}">${esc(title)}</button>`;
const field = (label, name, value = "", type = "text", attrs = "required") =>
  `<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" ${attrs} maxlength="140"></label>`;
const sel = (label, name, items, v) =>
  `<label>${label}<select name="${name}">${items.map((x) => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>`;
const area = (label, name, v = "") =>
  `<label>${label}<textarea name="${name}" maxlength="1500">${esc(v)}</textarea></label>`;
const form = (key, html, title) =>
  `<form data-form="${key}">${html}<button class="primary">${title}</button></form>`;
const empty = (t) => `<p class="space">${esc(t)}</p>`;
function note(t = "") {
  msg.textContent = t;
}
function download(file, data, type = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
const local = location.pathname.replace(/index.html$/, "");
let state = {},
  rev = 0,
  busy = false;
async function request(data) {
  const r = await fetch(
    "api",
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : { cache: "no-store" },
  );
  if (!r.ok)
    throw Error(
      r.status === 409
        ? "This list changed elsewhere. Reload to see the latest version."
        : "Could not save or load. Check the connection and try again.",
    );
  return r.json();
}
async function save(next, message = "") {
  if (server) {
    const result = await request({ state: next, rev });
    rev = result.rev;
  } else localStorage.setItem(local, JSON.stringify(next));
  state = next;
  render();
  note(message);
}
async function run(fn) {
  if (busy) return;
  busy = true;
  note();
  try {
    await fn();
  } catch (e) {
    note(e.message);
  } finally {
    busy = false;
  }
}
root.addEventListener("click", (e) => {
  const b = e.target.closest("[data-do]");
  if (b) run(() => action(b.dataset.do, b.dataset.key));
});
root.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target;
  const d = Object.fromEntries(new FormData(f));
  for (const k in d) d[k] = d[k].trim();
  if ([...f.querySelectorAll("[required]")].some((i) => !i.value.trim()))
    return note("Please complete the required fields.");
  run(() => submit(f.dataset.form, d));
});
async function boot() {
  try {
    if (server) {
      const obj = await request();
      state = obj.state || {};
      rev = obj.rev;
    } else state = JSON.parse(localStorage.getItem(local) || "{}");
    await render();
  } catch (e) {
    note(e.message);
    root.innerHTML = '<button onclick="location.reload()">Retry</button>';
  }
}
const products = [
  ["Arc headphones", "ヘッドホン", 8500],
  ["Air earbuds", "イヤホン", 6200],
  ["Moss speaker", "スピーカー", 4800],
  ["Bloom keyboard", "キーボード", 9900],
  ["Glide mouse", "マウス", 3200],
  ["Studio mic", "マイク", 7800],
];
let ja = localStorage.getItem("sonic-lang") === "ja",
  filter = 0,
  checking = false;
const t = (a, b) => (ja ? b : a);
function render() {
  const cart = state.cart || {},
    items = Object.keys(cart).map(Number),
    total = items.reduce((s, i) => s + cart[i] * products[i][2], 0);
  document.documentElement.lang = ja ? "ja" : "en";
  $("#title").textContent = t("Sound & workspace", "オーディオとデスク用品");
  root.innerHTML = `<div class="row"><div class="tools">${["All", "Sound", "Desk"].map((x, i) => btn(t(x, ["すべて", "オーディオ", "デスク"][i]), "filter", i, filter === i ? "chosen" : "")).join("")}</div>${btn(t("日本語", "English"), "lang")}</div>
 <div class="split"><div class="grid">${products.map(([en, j, p], i) => (filter && filter !== (i < 3 ? 1 : 2) ? "" : `<article><img class="product" style="--bg:${["#c9b6ff", "#a7d7f6", "#a0cabc", "#f1cfff", "#a4aecb", "#d7d8ea"][i]}" src="${i + 1}.svg" alt=""><h3>${t(en, j)}</h3><div class="row"><b>${money(p)}</b>${btn(t("Add to bag", "追加"), "add", i, "primary")}</div></article>`)).join("")}</div>
 <aside><section class="panel"><h2>${t("Your bag", "カート")}</h2>${items.map((i) => `<article>${products[i][+ja]}<div class="row">${btn("−", "minus", i, "mini")}${cart[i]}${btn("+", "add", i, "mini")}<b>${money(cart[i] * products[i][2])}</b></div></article>`).join("") || empty(t("Your bag is empty.", "カートは空です。"))}
 <div class="row space"><b>${t("Total", "合計")}</b><h2>${money(total)}</h2></div><p>${t("Demo checkout. No payment or delivery.", "デモ用です。決済・発送はありません。")}</p>
 ${total ? (checking ? form("order", sel(t("Pickup", "受取店舗"), "pickup", ["Shinjuku", "Shibuya", "Ueno"]) + btn(t("Cancel", "戻る"), "cancel"), t("Confirm demo order", "デモ注文を確定")) : btn(t("Checkout", "レジに進む"), "check", "", "primary")) : ""}</section>
 <section class="panel"><h3>${t("Order history", "注文履歴")}</h3>${
   (state.orders || [])
     .map(
       (o) =>
         `<details><summary>${esc(o.date)} · ${money(o.total)}</summary>${esc(o.pickup)} · #${esc(o.id.slice(0, 8))}<p>${Object.entries(
           o.cart,
         )
           .map(([i, n]) => products[i][+ja] + " × " + n)
           .join(" · ")}</p></details>`,
     )
     .join("") || "—"
 }</section></aside></div>`;
}
async function action(a, k) {
  if (a === "lang") {
    ja = !ja;
    localStorage.setItem("sonic-lang", ja ? "ja" : "en");
  }
  if (a === "filter") filter = +k;
  if (a === "check" || a === "cancel") checking = a === "check";
  if (["add", "minus"].includes(a)) {
    const cart = { ...state.cart };
    cart[k] = (cart[k] || 0) + (a === "add" ? 1 : -1);
    if (cart[k] > 20)
      return note(t("Maximum 20 per item.", "各商品は20点までです。"));
    if (!cart[k]) delete cart[k];
    return save(
      { ...state, cart },
      a === "add" ? t("Added to bag", "追加しました") : "",
    );
  }
  render();
}
async function submit(_, d) {
  const cart = state.cart,
    total = Object.keys(cart).reduce((s, i) => s + cart[i] * products[i][2], 0);
  checking = false;
  await save(
    {
      cart: {},
      orders: [
        { id: id(), date: day(), pickup: d.pickup, cart, total },
        ...(state.orders || []),
      ].slice(0, 40),
    },
    t("Demo order confirmed.", "デモ注文が確定しました。"),
  );
}

boot();
