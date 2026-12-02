"use strict";
(async () => {
  const get = id => document.getElementById(id);
  const number = new Intl.NumberFormat("en-US");
  const usd = value => "$" + value.toFixed(4);
  function duration(seconds) {
    const value = Math.round(seconds);
    const h = Math.floor(value / 3600), m = Math.floor(value / 60) % 60;
    return [h && h + "h", (h || m) && m + "m", value % 60 + "s"].filter(Boolean).join(" ");
  }
  function element(tag, text) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function workLink(row) {
    const link = element("a", row.title);
    link.href = "index.html?work=all&filter=" + encodeURIComponent(row.id);
    return link;
  }
  const normalize = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const response = await fetch("work-usage.json");
  if (!response.ok) throw Error("Missing usage data");
  const data = await response.json();
  const works = data.works.map(w => ({...w, total:w.input + w.output}));
  const sum = key => works.reduce((result, w) => result + w[key], 0);
  for (const [label,value] of [["Works scanned", works.length], ["Recorded tokens", number.format(sum("total"))],
    ["Estimated cost", usd(sum("usd"))], ["Request time", duration(sum("seconds"))]]) {
    const group = element("div");
    group.append(element("dt", label), element("dd", value));
    get("overview").append(group);
  }
  const largest = [...works].sort((a,b) => b.total-a.total).slice(0,5);
  for (const row of largest) {
    const item = element("li"), title = element("div"), bar = element("div");
    title.className = "bar-title";
    title.append(workLink(row), element("small", number.format(row.total)));
    bar.className = "bar";
    bar.setAttribute("aria-label", number.format(row.input)+" input tokens and "+number.format(row.output)+" output tokens");
    bar.setAttribute("role","img");
    for (const key of ["input","output"]) {
      const segment = element("i");
      segment.style.width = (100 * row[key] / (largest[0].total || 1)) + "%";
      bar.append(segment);
    }
    item.append(title,bar);
    get("ranking").append(item);
  }
  get("pricing").textContent = "Pricing record: " + data.pricing + ".";
  get("missing").textContent = "Across the works, "+sum("missingUsage")+" calls lack token counts, "+
    sum("missingCost")+" lack cost estimates and "+sum("missingTime")+" lack measured durations. "+
    "An asterisk marks the affected subtotals. All calls are included in the call counts.";
  const shared = data.crossWork;
  get("identity").textContent = "The separate cross-work experiment used "+number.format(shared.input)+" recorded input tokens and "+
    number.format(shared.output)+" recorded output tokens across "+number.format(shared.requests)+" calls. Its known estimate of "+
    usd(shared.usd)+" is reported separately from the works above. Calls without usage: "+shared.missingUsage+".";
  let displayed = [];
  function render() {
    const q = normalize(get("query").value.trim()), order = get("order").value;
    displayed = works.filter(w => normalize(w.title).includes(q)).sort((a,b) =>
      (order === "title" ? 0 : b[order] - a[order]) || a.title.localeCompare(b.title,"en"));
    get("rows").replaceChildren();
    for (const row of displayed) {
      const tr = element("tr"), first = element("td");
      first.append(workLink(row));
      tr.append(first);
      for (const key of ["input","output","total","usd","seconds","requests"]) {
        const cell = element("td");
        const missing = key === "usd" ? row.missingCost : key === "seconds" ? row.missingTime : key === "requests" ? 0 : row.missingUsage;
        const formatted = key === "usd" ? usd(row.usd) : key === "seconds" ? duration(row.seconds) : number.format(row[key]);
        cell.textContent = (missing && missing === row.requests ? "Unknown" : formatted) + (missing ? "*" : "");
        if (missing) cell.title = missing + " calls without this measurement";
        tr.append(cell);
      }
      get("rows").append(tr);
    }
    get("matches-count").textContent = displayed.length ? displayed.length+" of "+works.length+" works" : "No matching works. Try another title.";
    get("download").disabled = !displayed.length;
  }
  get("query").oninput = render;
  get("order").onchange = render;
  get("download").onclick = () => {
    const fields = ["title","input","output","total","usd","seconds","requests","missingUsage","missingCost","missingTime"];
    const header = ["work","input_tokens","output_tokens","total_tokens","estimated_usd","request_seconds","calls","calls_missing_usage","calls_missing_cost","calls_missing_time"];
    const lines = [header,...displayed.map(w => fields.map(k => w[k]))];
    const csv = lines.map(line => line.map(v => '"'+String(v).replaceAll('"','""')+'"').join(",")).join("\r\n");
    const link = element("a");
    link.href = URL.createObjectURL(new Blob(["\uFEFF",csv,"\r\n"],{type:"text/csv;charset=utf-8"}));
    link.download = "human-comedy-scan-usage.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),1000);
  };
  render();
  get("status").hidden = true;
  get("content").hidden = false;
})().catch(() => {
  document.getElementById("status").textContent = "Scan records could not be loaded. Refresh to try again.";
});
