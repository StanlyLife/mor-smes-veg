// Render at build time so the receipt and its links also work offline and without JS.
const amount = new Intl.NumberFormat('nb-NO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = ore => amount.format(ore / 100);
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

function renderPurchases(src) {
  const receipt = JSON.parse(src('innkjop.json'));
  const sek = ore => money(ore) + ' ' + receipt.currency;
  let gross = 0, discount = 0;
  const rows = Object.entries(receipt.groups).map(([category, items]) => {
    let subtotal = 0;
    const lines = items.map(({name, receipt: original, qty, unitOre, discountOre = 0, links}) => {
      const paid = qty * unitOre - discountOre;
      subtotal += paid;
      gross += qty * unitOre;
      discount += discountOre;
      const anchors = Object.entries(links).map(([label, path]) => `
        <a href="https://www.bauhaus.se/${escape(path)}" target="_blank" rel="noopener noreferrer">${escape(label)}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12l8-8M4.5 4H12v7.5"/></svg></a>`).join('');
      return `<tr data-ore="${paid}" data-receipt="${escape(original)}">
        <th scope="row">${escape(name)}</th>
        <td class="links">${anchors}</td>
        <td class="qty">${qty}</td>
        <td class="unit">${money(unitOre)}</td>
        <td class="paid">${money(paid)}${discountOre ? '<small>−' + money(discountOre) + ' i rabatt</small>' : ''}</td>
      </tr>`;
    });
    return `<tbody data-category="${escape(category)}">
      <tr class="group"><th colspan="4" scope="rowgroup">${escape(category)}</th><td class="subtotal">${money(subtotal)}</td></tr>
      ${lines.join('\n      ')}
    </tbody>`;
  });
  if (gross - discount !== receipt.paidOre) throw new Error('Purchase rows do not match the receipt total');
  const date = new Date(receipt.date).toLocaleDateString('nb-NO', { dateStyle: 'long', timeZone: 'UTC' });
  const parts = {
    PURCHASE_STYLES: src('innkjop.css'),
    STORE: escape(receipt.store),
    DATE: `<time datetime="${receipt.date}">${date}</time>`,
    GROUP_OPTIONS: Object.keys(receipt.groups).map(label => `<option>${escape(label)}</option>`).join('\n        '),
    PURCHASE_ROWS: rows.join('\n    '),
    PAID: sek(receipt.paidOre), GROSS: sek(gross), DISCOUNT: sek(discount), VAT: sek(receipt.vatOre),
  };
  return src('innkjop.html').replace(/<!-- (\w+) -->/g, (_, key) => parts[key]);
}

module.exports = renderPurchases;
