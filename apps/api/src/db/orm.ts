import crypto from 'node:crypto';
import { pool } from './pool';

/**
 * A very small data layer on top of MySQL.
 *
 * It keeps the shape the rest of the API was written for: every row becomes a plain object ("document") with
 * `id`, `createdAt`, `updatedAt`, nested groups such as `plan.months` or `investor.fullName`, and a `save()`
 * method that writes only the fields that changed. Queries are written as simple objects:
 *
 *   await Investment.find({ status: 'paid', payoutDate: { $ne: null } }).sort({ payoutDate: 1 }).limit(50);
 *
 * Supported filter operators: $or, $in, $nin, $ne, $gt, $gte, $lt, $lte, $exists, $contains (text search).
 * Supported updates: plain fields, $set, $unset, $inc.
 *
 * Everything is turned into ordinary parameterised SQL (values are never pasted into the query text).
 */

export type FieldType = 'id' | 'string' | 'text' | 'longtext' | 'int' | 'decimal' | 'boolean' | 'date' | 'json' | 'buffer';

export interface FieldDef {
  path: string; // e.g. 'email' or 'plan.months' (nested group)
  type: FieldType;
  col?: string; // column name (default: snake_case of the path)
  len?: number; // VARCHAR length (default 255)
  required?: boolean;
  unique?: boolean;
  index?: boolean;
  default?: unknown;
  lower?: boolean; // store lower-case (e-mail addresses)
  trim?: boolean;
  /** Large file copies: not loaded unless the query asks for them with .select('+data'). */
  hidden?: boolean;
}

export interface ModelDef {
  table: string;
  fields: FieldDef[];
  /** 'created' = only created_at (log tables). Default: created_at and updated_at. */
  timestamps?: 'both' | 'created';
}

export type Filter = Record<string, unknown>;
export interface DocBase {
  id: string;
  _id: string;
  createdAt: Date;
  updatedAt: Date;
  save(): Promise<void>;
}
export type Doc<F> = F & DocBase;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isValidId = (v: unknown): v is string => typeof v === 'string' && UUID.test(v);
export const newId = () => crypto.randomUUID();

const snake = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/\./g, '_').toLowerCase();
const q = (name: string) => '`' + name.replace(/`/g, '') + '`';

/* ---------- small helpers for nested paths ---------- */
function getPath(obj: unknown, path: string): unknown {
  let cur: unknown = obj;
  for (const k of path.split('.')) {
    if (cur === null || cur === undefined || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[k];
  }
  return cur;
}
function setPath(obj: Record<string, unknown>, path: string, value: unknown) {
  const keys = path.split('.');
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    if (typeof cur[k] !== 'object' || cur[k] === null) cur[k] = {};
    cur = cur[k] as Record<string, unknown>;
  }
  cur[keys[keys.length - 1]] = value;
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !(v instanceof Date) && !Buffer.isBuffer(v) && !Array.isArray(v);

/* ---------- value conversion ---------- */
function toDb(f: FieldDef, v: unknown): unknown {
  if (v === undefined || v === null) return null;
  switch (f.type) {
    case 'boolean':
      return v ? 1 : 0;
    case 'json':
      return JSON.stringify(v);
    case 'date':
      return v instanceof Date ? v : new Date(v as string | number);
    case 'int':
    case 'decimal':
      return Number(v);
    case 'buffer':
      return Buffer.isBuffer(v) ? v : Buffer.from(v as Uint8Array);
    default:
      return typeof v === 'string' || typeof v === 'number' ? String(v) : String(v); // ids and strings
  }
}
function fromDb(f: FieldDef, v: unknown): unknown {
  if (v === null || v === undefined) return undefined;
  switch (f.type) {
    case 'boolean':
      return v === 1 || v === true || v === '1';
    case 'json':
      try {
        return JSON.parse(String(v));
      } catch {
        return undefined;
      }
    case 'int':
    case 'decimal':
      return Number(v);
    case 'date':
      return v instanceof Date ? v : new Date(v as string);
    case 'buffer':
      return Buffer.isBuffer(v) ? v : Buffer.from(v as Uint8Array);
    default:
      return String(v);
  }
}
/** A comparable text for a database value (used to see which fields changed since the row was loaded). */
function norm(v: unknown): string {
  if (v === null || v === undefined) return '\u0000null';
  if (v instanceof Date) return 'd' + v.getTime();
  if (Buffer.isBuffer(v)) return 'b' + v.length + ':' + crypto.createHash('md5').update(v).digest('hex');
  return typeof v + String(v);
}

/* ---------- the model ---------- */
export class Model<F> {
  fields: FieldDef[];
  private byPath = new Map<string, FieldDef>();
  private cols: string[]; // columns loaded by default (no hidden buffers)
  private allCols: string[];

  constructor(public def: ModelDef) {
    this.fields = def.fields.map((f) => ({ ...f, col: f.col ?? snake(f.path) }));
    for (const f of this.fields) this.byPath.set(f.path, f);
    this.cols = this.fields.filter((f) => !f.hidden).map((f) => f.col!);
    this.allCols = this.fields.map((f) => f.col!);
  }

  get table() {
    return this.def.table;
  }
  private get hasUpdated() {
    return this.def.timestamps !== 'created';
  }

  /* ----- column lookup ----- */
  colOf(path: string): string {
    if (path === '_id' || path === 'id') return 'id';
    if (path === 'createdAt') return 'created_at';
    if (path === 'updatedAt') return 'updated_at';
    const f = this.byPath.get(path);
    if (!f) throw new Error(`Unknown field "${path}" on ${this.def.table}`);
    return f.col!;
  }
  private fieldOf(path: string): FieldDef | undefined {
    return this.byPath.get(path);
  }
  private valueFor(path: string, v: unknown): unknown {
    const f = this.fieldOf(path);
    if (f) return toDb(f, v);
    if (v instanceof Date) return v;
    return v;
  }

  /* ----- WHERE ----- */
  where(filter: Filter = {}): { sql: string; params: unknown[] } {
    const parts: string[] = [];
    const params: unknown[] = [];
    for (const [key, cond] of Object.entries(filter)) {
      if (key === '$or') {
        const subs = (cond as Filter[]).map((c) => this.where(c));
        if (!subs.length) {
          parts.push('1=0');
          continue;
        }
        parts.push('(' + subs.map((s) => `(${s.sql})`).join(' OR ') + ')');
        subs.forEach((s) => params.push(...s.params));
        continue;
      }
      const col = q(this.colOf(key));
      if (isPlainObject(cond) && Object.keys(cond).some((k) => k.startsWith('$'))) {
        for (const [op, val] of Object.entries(cond)) {
          switch (op) {
            case '$in': {
              const list = (val as unknown[]).map((x) => this.valueFor(key, x));
              if (!list.length) parts.push('1=0');
              else {
                parts.push(`${col} IN (${list.map(() => '?').join(',')})`);
                params.push(...list);
              }
              break;
            }
            case '$nin': {
              const list = (val as unknown[]).map((x) => this.valueFor(key, x));
              if (list.length) {
                parts.push(`(${col} IS NULL OR ${col} NOT IN (${list.map(() => '?').join(',')}))`);
                params.push(...list);
              }
              break;
            }
            case '$ne':
              if (val === null || val === undefined) parts.push(`${col} IS NOT NULL`);
              else {
                parts.push(`(${col} IS NULL OR ${col} <> ?)`);
                params.push(this.valueFor(key, val));
              }
              break;
            case '$gt':
            case '$gte':
            case '$lt':
            case '$lte': {
              const sym = { $gt: '>', $gte: '>=', $lt: '<', $lte: '<=' }[op]!;
              parts.push(`${col} ${sym} ?`);
              params.push(this.valueFor(key, val));
              break;
            }
            case '$exists':
              parts.push(val ? `${col} IS NOT NULL` : `${col} IS NULL`);
              break;
            case '$contains':
              // plain "contains this text" search (case-insensitive with the default collation)
              parts.push(`${col} LIKE ? ESCAPE '\\\\'`);
              params.push('%' + String(val).replace(/[\\%_]/g, (c) => '\\' + c) + '%');
              break;
            default:
              throw new Error(`Unsupported filter operator ${op}`);
          }
        }
      } else if (cond === null || cond === undefined) {
        parts.push(`${col} IS NULL`);
      } else {
        parts.push(`${col} = ?`);
        params.push(this.valueFor(key, cond));
      }
    }
    return { sql: parts.length ? parts.join(' AND ') : '1=1', params };
  }

  /* ----- row <-> document ----- */
  hydrate(row: Record<string, unknown>): Doc<F> {
    const doc: Record<string, unknown> = {};
    const snap: Record<string, string> = {};
    for (const f of this.fields) {
      if (!(f.col! in row)) continue; // hidden buffer that was not selected
      const v = fromDb(f, row[f.col!]);
      if (v !== undefined) setPath(doc, f.path, v);
      snap[f.col!] = norm(toDb(f, v));
    }
    doc.id = String(row.id);
    doc._id = doc.id;
    doc.createdAt = row.created_at as Date;
    if (this.hasUpdated) doc.updatedAt = row.updated_at as Date;
    Object.defineProperty(doc, '__snap', { value: snap, enumerable: false, writable: true });
    Object.defineProperty(doc, 'save', { value: () => this.saveDoc(doc), enumerable: false, writable: true });
    return doc as unknown as Doc<F>;
  }

  /** Writes only the fields that changed since the document was loaded or created. */
  private async saveDoc(doc: Record<string, unknown>) {
    const snap = (doc.__snap ?? {}) as Record<string, string>;
    const sets: string[] = [];
    const params: unknown[] = [];
    const changed: Record<string, string> = {};
    for (const f of this.fields) {
      const v = toDb(f, getPath(doc, f.path));
      const n = norm(v);
      if (f.hidden && !(f.col! in snap) && v === null) continue; // never loaded, never set
      if (snap[f.col!] === n) continue;
      sets.push(`${q(f.col!)} = ?`);
      params.push(v);
      changed[f.col!] = n;
    }
    if (!sets.length) return;
    if (this.hasUpdated) {
      const now = new Date();
      sets.push('`updated_at` = ?');
      params.push(now);
      doc.updatedAt = now;
    }
    params.push(doc.id);
    await pool.query(`UPDATE ${q(this.table)} SET ${sets.join(', ')} WHERE \`id\` = ?`, params);
    Object.assign(snap, changed);
    doc.__snap = snap;
  }

  /* ----- create ----- */
  create(data: Partial<F>): Promise<Doc<F>>;
  create(data: Partial<F>[]): Promise<Doc<F>[]>;
  async create(data: Partial<F> | Partial<F>[]): Promise<Doc<F> | Doc<F>[]> {
    if (Array.isArray(data)) {
      const out: Doc<F>[] = [];
      for (const d of data) out.push(await this.create(d));
      return out;
    }
    const input = data as Record<string, unknown>;
    const now = new Date();
    const id = newId();
    const values: Record<string, unknown> = {};
    const doc: Record<string, unknown> = {};
    for (const f of this.fields) {
      let v = getPath(input, f.path);
      if ((v === undefined || v === null) && f.default !== undefined) v = f.default;
      if (typeof v === 'string') {
        if (f.trim !== false && f.type !== 'text' && f.type !== 'longtext') v = v.trim();
        if (f.lower) v = (v as string).toLowerCase();
      }
      if ((v === undefined || v === null || v === '') && f.required) throw new Error(`${this.table}.${f.path} is required`);
      if (v !== undefined && v !== null) setPath(doc, f.path, v);
      values[f.col!] = toDb(f, v);
    }
    const cols = ['id', ...this.allCols, 'created_at', ...(this.hasUpdated ? ['updated_at'] : [])];
    const sqlCols = cols.map(q).join(', ');
    const marks = cols.map(() => '?').join(', ');
    const rowVals = [id, ...this.allCols.map((c) => values[c]), now, ...(this.hasUpdated ? [now] : [])];
    try {
      await pool.query(`INSERT INTO ${q(this.table)} (${sqlCols}) VALUES (${marks})`, rowVals);
    } catch (err) {
      // the server refuses a packet this large (max_allowed_packet): save the row without the optional file copy
      const e = err as { code?: string; errno?: number };
      const hasBuffer = this.fields.some((f) => f.type === 'buffer' && values[f.col!] !== null);
      if (hasBuffer && (e.code === 'ER_NET_PACKET_TOO_LARGE' || e.errno === 1153 || e.code === 'PROTOCOL_PACKETS_OUT_OF_ORDER' || e.code === 'ECONNRESET')) {
        console.warn(`File copy for ${this.table} was too large for the database server and was skipped (the file itself is still saved).`);
        const retry = [...rowVals];
        this.allCols.forEach((c, i) => {
          const f = this.fields[i];
          if (f.type === 'buffer') retry[i + 1] = null;
        });
        await pool.query(`INSERT INTO ${q(this.table)} (${sqlCols}) VALUES (${marks})`, retry);
        for (const f of this.fields) if (f.type === 'buffer') values[f.col!] = null;
        for (const f of this.fields) if (f.type === 'buffer') setPath(doc, f.path, undefined);
      } else throw err;
    }
    doc.id = id;
    doc._id = id;
    doc.createdAt = now;
    if (this.hasUpdated) doc.updatedAt = now;
    const snap: Record<string, string> = {};
    for (const f of this.fields) snap[f.col!] = norm(values[f.col!]);
    Object.defineProperty(doc, '__snap', { value: snap, enumerable: false, writable: true });
    Object.defineProperty(doc, 'save', { value: () => this.saveDoc(doc), enumerable: false, writable: true });
    return doc as unknown as Doc<F>;
  }

  /* ----- reading ----- */
  find(filter: Filter = {}): Query<Doc<F>[]> {
    return new Query<Doc<F>[]>(this, filter, false);
  }
  findOne(filter: Filter = {}): Query<Doc<F> | null> {
    return new Query<Doc<F> | null>(this, filter, true);
  }
  findById(id: unknown): Query<Doc<F> | null> {
    return new Query<Doc<F> | null>(this, isValidId(id) ? { _id: id } : { _id: '__none__' }, true);
  }
  async countDocuments(filter: Filter = {}): Promise<number> {
    const w = this.where(filter);
    const [rows] = await pool.query(`SELECT COUNT(*) AS n FROM ${q(this.table)} WHERE ${w.sql}`, w.params);
    return Number((rows as { n: number }[])[0]?.n ?? 0);
  }
  async exists(filter: Filter): Promise<{ _id: string } | null> {
    const w = this.where(filter);
    const [rows] = await pool.query(`SELECT \`id\` FROM ${q(this.table)} WHERE ${w.sql} LIMIT 1`, w.params);
    const r = (rows as { id: string }[])[0];
    return r ? { _id: r.id } : null;
  }
  async distinct(field: string, filter: Filter = {}): Promise<string[]> {
    const w = this.where(filter);
    const col = q(this.colOf(field));
    const [rows] = await pool.query(`SELECT DISTINCT ${col} AS v FROM ${q(this.table)} WHERE ${w.sql} AND ${col} IS NOT NULL`, w.params);
    return (rows as { v: string }[]).map((r) => String(r.v));
  }

  /**
   * Totals for reports: count and the sum of one column, optionally grouped (e.g. paid amount per investor).
   * Returns [{ _id: <group value or null>, total, count }].
   */
  async groupStats(opts: { where?: Filter; by?: string; sum: string }): Promise<{ _id: string | null; total: number; count: number }[]> {
    const w = this.where(opts.where ?? {});
    const sum = q(this.colOf(opts.sum));
    if (opts.by) {
      const by = q(this.colOf(opts.by));
      const [rows] = await pool.query(`SELECT ${by} AS g, COALESCE(SUM(${sum}), 0) AS total, COUNT(*) AS n FROM ${q(this.table)} WHERE ${w.sql} GROUP BY ${by}`, w.params);
      return (rows as { g: string | null; total: number; n: number }[]).map((r) => ({ _id: r.g === null ? null : String(r.g), total: Number(r.total), count: Number(r.n) }));
    }
    const [rows] = await pool.query(`SELECT COALESCE(SUM(${sum}), 0) AS total, COUNT(*) AS n FROM ${q(this.table)} WHERE ${w.sql}`, w.params);
    const r = (rows as { total: number; n: number }[])[0];
    return [{ _id: null, total: Number(r?.total ?? 0), count: Number(r?.n ?? 0) }];
  }

  /* ----- updating ----- */
  private buildUpdate(update: Record<string, unknown>): { sets: string[]; params: unknown[] } {
    const sets: string[] = [];
    const params: unknown[] = [];
    const setValue = (path: string, value: unknown) => {
      const f = this.fieldOf(path);
      if (f) {
        sets.push(`${q(f.col!)} = ?`);
        params.push(toDb(f, value));
        return;
      }
      // a nested group written as one object, e.g. { repayment: { method, details } }: every sub-field is replaced
      const subs = this.fields.filter((x) => x.path.startsWith(path + '.'));
      if (!subs.length) throw new Error(`Unknown field "${path}" on ${this.def.table}`);
      for (const sf of subs) {
        sets.push(`${q(sf.col!)} = ?`);
        params.push(toDb(sf, isPlainObject(value) ? getPath(value, sf.path.slice(path.length + 1)) : undefined));
      }
    };
    for (const [k, v] of Object.entries(update)) {
      if (k === '$set') for (const [p, val] of Object.entries(v as Record<string, unknown>)) setValue(p, val);
      else if (k === '$unset') for (const p of Object.keys(v as Record<string, unknown>)) setValue(p, undefined);
      else if (k === '$inc')
        for (const [p, val] of Object.entries(v as Record<string, number>)) {
          const col = q(this.colOf(p));
          sets.push(`${col} = COALESCE(${col}, 0) + ?`);
          params.push(Number(val));
        }
      else setValue(k, v);
    }
    if (this.hasUpdated) {
      sets.push('`updated_at` = ?');
      params.push(new Date());
    }
    return { sets, params };
  }

  async updateOne(filter: Filter, update: Record<string, unknown>): Promise<{ modifiedCount: number }> {
    const w = this.where(filter);
    const u = this.buildUpdate(update);
    const [res] = await pool.query(`UPDATE ${q(this.table)} SET ${u.sets.join(', ')} WHERE ${w.sql} LIMIT 1`, [...u.params, ...w.params]);
    return { modifiedCount: (res as { affectedRows: number }).affectedRows };
  }

  /**
   * Finds one row and updates it, returning the updated document (null when nothing matched).
   * The condition is repeated inside the UPDATE itself, so two requests racing for the same row
   * (for example two admins confirming the same payment) can never both win.
   */
  async findOneAndUpdate(filter: Filter, update: Record<string, unknown>, _opts: { new?: boolean } = {}): Promise<Doc<F> | null> {
    const w = this.where(filter);
    const [found] = await pool.query(`SELECT \`id\` FROM ${q(this.table)} WHERE ${w.sql} LIMIT 1`, w.params);
    const id = (found as { id: string }[])[0]?.id;
    if (!id) return null;
    const u = this.buildUpdate(update);
    const [res] = await pool.query(`UPDATE ${q(this.table)} SET ${u.sets.join(', ')} WHERE \`id\` = ? AND (${w.sql})`, [...u.params, id, ...w.params]);
    if (!(res as { affectedRows: number }).affectedRows) return null;
    return this.findById(id);
  }

  /* ----- deleting ----- */
  async findByIdAndDelete(id: unknown): Promise<Doc<F> | null> {
    const doc = await this.findById(id);
    if (!doc) return null;
    await pool.query(`DELETE FROM ${q(this.table)} WHERE \`id\` = ?`, [doc.id]);
    return doc;
  }
  async deleteOne(filter: Filter): Promise<{ deletedCount: number }> {
    const w = this.where(filter);
    const [res] = await pool.query(`DELETE FROM ${q(this.table)} WHERE ${w.sql} LIMIT 1`, w.params);
    return { deletedCount: (res as { affectedRows: number }).affectedRows };
  }
  async deleteMany(filter: Filter): Promise<{ deletedCount: number }> {
    const w = this.where(filter);
    const [res] = await pool.query(`DELETE FROM ${q(this.table)} WHERE ${w.sql}`, w.params);
    return { deletedCount: (res as { affectedRows: number }).affectedRows };
  }

  /* ----- creating the table ----- */
  private columnSql(f: FieldDef): string {
    const t = {
      id: 'CHAR(36)',
      string: `VARCHAR(${f.len ?? 255})`,
      text: 'TEXT',
      longtext: 'LONGTEXT',
      int: 'INT',
      decimal: 'DECIMAL(14,2)',
      boolean: 'TINYINT(1)',
      date: 'DATETIME(3)',
      json: 'LONGTEXT',
      buffer: 'LONGBLOB',
    }[f.type];
    return `${q(f.col!)} ${t} ${f.required ? 'NOT NULL' : 'NULL'}`;
  }

  /** Creates the table if it does not exist, and adds any column that a newer version of the app needs. */
  async migrate() {
    const lines = ['`id` CHAR(36) NOT NULL', ...this.fields.map((f) => this.columnSql(f)), '`created_at` DATETIME(3) NOT NULL'];
    if (this.hasUpdated) lines.push('`updated_at` DATETIME(3) NOT NULL');
    lines.push('PRIMARY KEY (`id`)');
    for (const f of this.fields) {
      if (f.unique) lines.push(`UNIQUE KEY ${q('uq_' + this.table + '_' + f.col)} (${q(f.col!)})`);
      else if (f.index) lines.push(`KEY ${q('ix_' + this.table + '_' + f.col)} (${q(f.col!)})`);
    }
    lines.push(`KEY ${q('ix_' + this.table + '_created')} (\`created_at\`)`);
    await pool.query(`CREATE TABLE IF NOT EXISTS ${q(this.table)} (\n  ${lines.join(',\n  ')}\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
    const [cols] = await pool.query('SELECT COLUMN_NAME AS c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?', [this.table]);
    const have = new Set((cols as { c: string }[]).map((r) => r.c.toLowerCase()));
    for (const f of this.fields) {
      if (!have.has(f.col!.toLowerCase())) {
        await pool.query(`ALTER TABLE ${q(this.table)} ADD COLUMN ${this.columnSql({ ...f, required: false })}`);
        console.log(`Database: added column ${this.table}.${f.col}`);
      }
    }
  }
}

/** A query that can be awaited: .sort() .limit() .skip() .select('+data') can be chained before the await. */
export class Query<R> implements PromiseLike<R> {
  private sortSpec: Record<string, 1 | -1> = {};
  private limitN?: number;
  private skipN?: number;
  private withHidden = false;

  constructor(
    private model: Model<any>,
    private filter: Filter,
    private single: boolean,
  ) {}

  sort(spec: Record<string, 1 | -1>) {
    this.sortSpec = spec;
    return this;
  }
  limit(n: number) {
    this.limitN = n;
    return this;
  }
  skip(n: number) {
    this.skipN = n;
    return this;
  }
  /** Only '+field' (load a hidden file copy) has an effect; the other columns are always loaded. */
  select(spec: string) {
    if (/\+\w+/.test(spec)) this.withHidden = true;
    return this;
  }

  private async exec(): Promise<R> {
    const m = this.model;
    const w = m.where(this.filter);
    const cols = m.fields
      .filter((f: FieldDef) => this.withHidden || !f.hidden)
      .map((f: FieldDef) => q(f.col!));
    const select = ['`id`', ...cols, '`created_at`', ...(m.def.timestamps === 'created' ? [] : ['`updated_at`'])].join(', ');
    const order = Object.entries(this.sortSpec).map(([k, dir]) => `${q(m.colOf(k))} ${dir === -1 ? 'DESC' : 'ASC'}`);
    let sql = `SELECT ${select} FROM ${q(m.table)} WHERE ${w.sql}`;
    if (order.length) sql += ` ORDER BY ${order.join(', ')}`;
    const lim = this.single ? 1 : this.limitN;
    if (lim !== undefined) sql += ` LIMIT ${Number(lim)}${this.skipN ? ` OFFSET ${Number(this.skipN)}` : ''}`;
    const [rows] = await pool.query(sql, w.params);
    const docs = (rows as Record<string, unknown>[]).map((r) => m.hydrate(r));
    return (this.single ? (docs[0] ?? null) : docs) as R;
  }

  then<T1 = R, T2 = never>(onfulfilled?: ((value: R) => T1 | PromiseLike<T1>) | null, onrejected?: ((reason: unknown) => T2 | PromiseLike<T2>) | null): Promise<T1 | T2> {
    return this.exec().then(onfulfilled, onrejected);
  }
}

/** Sequential counters (investor numbers). Safe when several requests ask at the same moment. */
export async function nextSeq(name: string): Promise<number> {
  const conn = await pool.getConnection();
  try {
    await conn.query('INSERT INTO `counters` (`id`, `seq`) VALUES (?, LAST_INSERT_ID(1)) ON DUPLICATE KEY UPDATE `seq` = LAST_INSERT_ID(`seq` + 1)', [name]);
    const [rows] = await conn.query('SELECT LAST_INSERT_ID() AS n');
    return Number((rows as { n: number }[])[0].n);
  } finally {
    conn.release();
  }
}

/** Tells the type system that a model can also be used like a class: InstanceType<typeof User> is one row. */
export type ModelStatic<F> = Model<F> & { new (...args: never[]): Doc<F> };
export const defineModel = <F>(def: ModelDef) => new Model<F>(def) as unknown as ModelStatic<F>;
