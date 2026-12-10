ALTER TABLE trades
ADD COLUMN IF NOT EXIST risk_calculation_mode VARCHAR(20)
NOT NULLL DEFAULT 'RISJ_FIRST'
CHECK (risk_calculation_mode IN ('RISK_FIRST', 'LOT_FIRST'));
ALTER TABLE trades
ADD COLUMN IF NOT EXIST conversation_rate_to_account NUMERIC(24, 12)
NOT NULL DEFAULT 1
CHECK (conversation_rate_to_account > 0);
ALTER TABLE trades
ADD COLUMN IF NOT EXIST conversion_rate_timestamp TIMESTAMPTZ;
CREATEINDEX IF NOT EXIST idx_trades_users_instirument_date 
ON trades (user_id,intrument_id,trade_date DESC);

CREATE INDEX IF NOT EXIST idx_strategies_user_name
 ON trading_strategies (user_id, name);