/**
 * INSERT masivo genérico a partir de un array de objetos planos.
 * Las columnas se inferen de las llaves del primer objeto.
 * @param {Object[]} rows        Array de objetos JSON.
 * @param {string}   table       Nombre de la tabla.
 * @param {Object}   [extraCols] Columnas extra: {nombre: 'valor | SQL'}.
 * @returns {{text: string, values: Array}} Query y valores para pg.
 */
function buildBulkInsert(rows, table, extraCols = {}) {
  if (!rows?.length) throw new Error('rows está vacío');

  const keys = Object.keys(rows[0]);          // columnas del JSON
  const extraKeys = Object.keys(extraCols);
  const allCols = [...keys, ...extraKeys];

  const values = [];
  const chunks = [];

  rows.forEach(row => {
    const chunk = [];
    keys.forEach(k => {
      values.push(row[k]);
      chunk.push(`$${values.length}`);
    });
    extraKeys.forEach(k => {
      const v = extraCols[k];
      if (typeof v === 'string' && v.toLowerCase().includes('now()')) {
        chunk.push(v);            // SQL literal
      } else {
        values.push(v);
        chunk.push(`$${values.length}`);
      }
    });
    chunks.push(`(${chunk.join(', ')})`);
  });

  const colsSql = allCols.map(c => `"${c}"`).join(', ');
  const text = `INSERT INTO "${table}" (${colsSql}) VALUES ${chunks.join(', ')}`;

  return { text, values };
}

/* ---------- ejemplo ---------- */
const agregarStart = [
  { price: 10.5, company: 'A', asin: 'B08XXXX' },
  { price: 12, company: 'B', asin: 'B09XXXX' }
];

const { text, values } = buildBulkInsert(
  agregarStart,
  'map_price_sellers',
  { fecha: 'now()', timestamp_fecha: 'now()' }
);

console.log(text);
console.log(values);
// pool.query(text, values);
