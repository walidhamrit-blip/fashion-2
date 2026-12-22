-- ATELIER VÉRA — store schema. Money is stored in US cents.

CREATE TABLE products (
  id           TEXT PRIMARY KEY,
  category     TEXT NOT NULL,
  name_en      TEXT NOT NULL,
  name_ar      TEXT NOT NULL,
  desc_en      TEXT NOT NULL DEFAULT '',
  desc_ar      TEXT NOT NULL DEFAULT '',
  price_cents  INTEGER NOT NULL CHECK (price_cents >= 0),
  sizes        TEXT NOT NULL DEFAULT '[]',
  tag          TEXT,
  image_front  TEXT NOT NULL,
  image_detail TEXT NOT NULL DEFAULT '',
  position     INTEGER NOT NULL DEFAULT 0,
  active       INTEGER NOT NULL DEFAULT 1,
  sold_out     INTEGER NOT NULL DEFAULT 0,
  updated_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE cities (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  name_ar   TEXT NOT NULL,
  name_en   TEXT NOT NULL,
  fee_cents INTEGER NOT NULL CHECK (fee_cents >= 0),
  active    INTEGER NOT NULL DEFAULT 1,
  position  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE orders (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  code           TEXT NOT NULL UNIQUE,
  request_id     TEXT NOT NULL UNIQUE,
  status         TEXT NOT NULL DEFAULT 'new'
                 CHECK (status IN ('new', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  customer_name  TEXT NOT NULL,
  phone          TEXT NOT NULL,
  city_name_ar   TEXT NOT NULL,
  city_name_en   TEXT NOT NULL,
  address        TEXT NOT NULL,
  note           TEXT NOT NULL DEFAULT '',
  lang           TEXT NOT NULL DEFAULT 'ar',
  subtotal_cents INTEGER NOT NULL,
  delivery_cents INTEGER NOT NULL,
  total_cents    INTEGER NOT NULL,
  ip_hash        TEXT NOT NULL DEFAULT '',
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE INDEX orders_status_idx ON orders (status, id);
CREATE INDEX orders_phone_idx ON orders (phone, created_at);
CREATE INDEX orders_ip_idx ON orders (ip_hash, created_at);

-- Names and prices are copied so past orders stay correct when products change.
CREATE TABLE order_items (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id         INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_id       TEXT NOT NULL,
  name_en          TEXT NOT NULL,
  name_ar          TEXT NOT NULL,
  size             TEXT NOT NULL DEFAULT '',
  qty              INTEGER NOT NULL CHECK (qty > 0),
  unit_price_cents INTEGER NOT NULL
);
CREATE INDEX order_items_order_idx ON order_items (order_id);

CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE subscribers (
  email      TEXT PRIMARY KEY,
  ip_hash    TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
