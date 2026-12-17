// UGX has no minor unit, so all amounts are whole-number integers (stored as DECIMAL(12,0)).
const SHIPPING_COST = 10000; // flat delivery fee for the demo store

const shippingFor = (subtotal) => (subtotal > 0 ? SHIPPING_COST : 0);

module.exports = { SHIPPING_COST, shippingFor };
