CREATE TABLE IF NOT EXISTS daily_product_metrics (
 day TEXT NOT NULL,
 product_id TEXT NOT NULL,
 provider TEXT NOT NULL CHECK(provider='coupang'),
 count INTEGER NOT NULL DEFAULT 0 CHECK(count >= 0),
 PRIMARY KEY(day,product_id,provider)
) WITHOUT ROWID;
