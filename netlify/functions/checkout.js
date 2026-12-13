const Stripe = require("stripe");
const stripe = Stripe("sk_test_51UlYavCqtdRSJzVFE7YypASPzl3PSJT9m8w75givT0oErXivgY9o6ascOUukVytauzL6RtsWBzRDl2KLgxAhAN3z00aBug73Ab");

// Árak Ft-ban – ugyanazok a nevek, mint az index.html-ben
const ARAK = {
  "Off Grid szett": 23990,
  "Grid hoodie": 13990,
  "Square tee": 7990,
  "Off cap": 5990,
  "Drift sweatpants": 13990
};
const SZALLITAS = 1490;
const INGYENES_FELETT = 20000;

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "" };
  try {
    const { items, orderId, email } = JSON.parse(event.body);
    if (!Array.isArray(items) || !items.length) throw new Error("Üres kosár");
    let osszeg = 0;
    const line_items = items.map((c) => {
      const ar = ARAK[c.name];
      if (!ar) throw new Error("Ismeretlen termék: " + c.name);
      osszeg += ar;
      return { quantity: 1, price_data: { currency: "huf", unit_amount: ar * 100,
        product_data: { name: `${c.name} (${c.color}, ${c.size})` } } };
    });
    if (osszeg < INGYENES_FELETT) {
      line_items.push({ quantity: 1, price_data: { currency: "huf", unit_amount: SZALLITAS * 100,
        product_data: { name: "Szállítás" } } });
    }
    const oldal = event.headers.origin || process.env.URL;
    const session = await stripe.checkout.sessions.create({
      mode: "payment", line_items, customer_email: email, client_reference_id: orderId,
      shipping_address_collection: { allowed_countries: ["HU"] },
      phone_number_collection: { enabled: true },
      success_url: oldal + "/?fizetve=" + orderId,
      cancel_url: oldal + "/?megszakitva=1"
    });
    return { statusCode: 200, body: JSON.stringify({ url: session.url }) };
  } catch (e) {
    return { statusCode: 400, body: JSON.stringify({ error: e.message }) };
  }
};
