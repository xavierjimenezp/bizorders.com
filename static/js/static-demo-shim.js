(() => {
  const SITE_DEMO = {"demo_label": "Order pipeline workbench", "demo_preset_only": false, "demo_types": [{"id": "orders", "label": "Orders"}, {"id": "fulfillment", "label": "Fulfillment"}, {"id": "customers", "label": "Customers"}], "demo_items": [{"name": "ORD-4102 · Juniper Home Wholesale", "provider": "Wholesale · Rush Priority", "detail": "14 cartons · Cedar organizers & oak display trays", "price": "$2,480", "meta": "New Intake · Dock A", "badge": "New Intake", "types": ["orders"]}, {"name": "ORD-4105 · Field & Fold Flagship", "provider": "Direct · Standard", "detail": "6 cartons · Linen storage bins & brass clips", "price": "$1,140", "meta": "Picking & Packing · Zone B", "badge": "Packing", "types": ["orders"]}, {"name": "ORD-4108 · Harbor Craft Marketplace", "provider": "Marketplace · Rush Priority", "detail": "9 cartons · Retail counter display bundle", "price": "$1,690", "meta": "In Transit · UPS Freight", "badge": "In Transit", "types": ["orders"]}, {"name": "ORD-4105 · Wave Pick Batch #18", "provider": "Fulfillment Floor · Station 4", "detail": "24 line items scanned · Awaiting label print", "price": "24 lines", "meta": "Packing Bench · Active", "badge": "Packing", "types": ["fulfillment"]}, {"name": "ORD-4108 · Carrier Handoff Scan", "provider": "UPS Freight · TRK-889412", "detail": "Departed regional hub · ETA tomorrow 14:00", "price": "On Schedule", "meta": "In Transit · Insured", "badge": "In Transit", "types": ["fulfillment"]}, {"name": "ORD-4099 · Proof of Delivery Signed", "provider": "FedEx Ground · TRK-882104", "detail": "Received by receiving clerk at North Workshop", "price": "Delivered", "meta": "Signed · 09:18 AM", "badge": "Delivered", "types": ["fulfillment"]}, {"name": "Juniper Home Retail Group", "provider": "Wholesale Account · Net 30", "detail": "14 orders YTD · $28,400 cumulative volume", "price": "14 orders", "meta": "99.2% on-time rate", "badge": "Wholesale", "types": ["customers"]}, {"name": "Field & Fold Studio", "provider": "Direct Account · Auto-Pay", "detail": "9 orders YTD · $11,950 cumulative volume", "price": "09 orders", "meta": "Repeat replenishment", "badge": "Direct", "types": ["customers"]}, {"name": "Harbor Craft Collective", "provider": "Marketplace Partner · Priority", "detail": "22 orders YTD · $34,120 cumulative volume", "price": "22 orders", "meta": "Multi-store dropship", "badge": "Marketplace", "types": ["customers"]}]};
  const origFetch = window.fetch ? window.fetch.bind(window) : null;
  if (!origFetch) return;

  function buildDemoPayload(urlString) {
    const parsed = new URL(urlString, window.location.origin);
    const validTypes = new Set(SITE_DEMO.demo_types.map((t) => t.id));
    const kind = (parsed.searchParams.get("type") || SITE_DEMO.demo_types[0].id).toLowerCase();
    if (!validTypes.has(kind)) {
      return { status: 400, body: { error: "Choose one of the available demo categories." } };
    }
    const rawQuery = SITE_DEMO.demo_preset_only
      ? ""
      : (parsed.searchParams.get("query") || "").trim().slice(0, 120);
    let items = SITE_DEMO.demo_items.filter((item) => item.types.includes(kind));
    if (rawQuery && !SITE_DEMO.demo_preset_only) {
      const needle = rawQuery.toLowerCase();
      items = [...items].sort((a, b) => {
        const aHit = Object.values(a).join(" ").toLowerCase().includes(needle) ? 0 : 1;
        const bHit = Object.values(b).join(" ").toLowerCase().includes(needle) ? 0 : 1;
        return aHit - bHit;
      });
      items = items.map((item) => ({ ...item, name: `${rawQuery} · ${item.name}` }));
    }
    return {
      status: 200,
      body: {
        demo: true,
        type: kind,
        query: rawQuery,
        label: SITE_DEMO.demo_label,
        results: items.slice(0, 3),
      },
    };
  }

  window.fetch = function staticDemoFetch(input, init) {
    const urlStr = typeof input === "string" ? input : (input && input.url) || "";
    if (/(^|\/)(api\/demo|api\/search)(\?|$)/.test(urlStr)) {
      const res = buildDemoPayload(urlStr);
      return Promise.resolve(
        new Response(JSON.stringify(res.body), {
          status: res.status,
          headers: { "Content-Type": "application/json" },
        })
      );
    }
    return origFetch(input, init);
  };
})();
