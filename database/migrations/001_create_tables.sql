
-- ==========================================
-- FOREX JOURNAL DATABASE
-- Migration: 001_create_tables.sql
-- ==========================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. USERS
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,

    reset_token_hash TEXT,
    reset_token_expires_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. INSTRUMENTS
CREATE TABLE instruments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    symbol VARCHAR(30) NOT NULL UNIQUE,
    base_currency VARCHAR(10),
    quote_currency VARCHAR(10),

    instrument_type VARCHAR(20) NOT NULL
        CHECK (instrument_type IN ('FOREX', 'METAL', 'CFD', 'OTHER')),

    contract_size NUMERIC(24, 8) NOT NULL
        CHECK (contract_size > 0),

    tick_size NUMERIC(24, 12) NOT NULL
        CHECK (tick_size > 0),

    tick_value_quote_per_lot NUMERIC(24, 12)
        CHECK (
            tick_value_quote_per_lot IS NULL
            OR tick_value_quote_per_lot > 0
        ),

    price_precision SMALLINT NOT NULL
        CHECK (price_precision BETWEEN 0 AND 12),

    volume_step NUMERIC(20, 8) NOT NULL DEFAULT 0.01
        CHECK (volume_step > 0),

    min_volume NUMERIC(20, 8) NOT NULL DEFAULT 0.01
        CHECK (min_volume > 0),

    max_volume NUMERIC(20, 8) NOT NULL DEFAULT 1000
        CHECK (max_volume > 0),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (min_volume <= max_volume)
);

-- 3. TRADING STRATEGIES
CREATE TABLE trading_strategies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL REFERENCES users(id)
        ON DELETE CASCADE,

    name VARCHAR(100) NOT NULL,
    description TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (user_id, name),
    UNIQUE (id, user_id)
);

-- 4. TRADES
CREATE TABLE trades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL REFERENCES users(id)
        ON DELETE CASCADE,

    instrument_id UUID NOT NULL REFERENCES instruments(id),

    strategy_id UUID,

    direction VARCHAR(4) NOT NULL
        CHECK (direction IN ('BUY', 'SELL')),

    timeframe VARCHAR(3) NOT NULL
        CHECK (timeframe IN (
            'M1', 'M5', 'M15', 'M30',
            'H1', 'H4', 'D1', 'W1'
        )),

    trading_session VARCHAR(20)
        CHECK (
            trading_session IS NULL OR
            trading_session IN (
                'ASIAN', 'LONDON', 'NEW_YORK', 'SYDNEY', 'OTHER'
            )
        ),

    entry_price NUMERIC(24, 12) NOT NULL
        CHECK (entry_price > 0),

    exit_price NUMERIC(24, 12)
        CHECK (exit_price IS NULL OR exit_price > 0),

    stop_loss NUMERIC(24, 12)
        CHECK (stop_loss IS NULL OR stop_loss > 0),

    take_profit NUMERIC(24, 12)
        CHECK (take_profit IS NULL OR take_profit > 0),

    lot_size NUMERIC(20, 8) NOT NULL
        CHECK (lot_size > 0),

    risk_amount NUMERIC(24, 8)
        CHECK (risk_amount IS NULL OR risk_amount >= 0),

    risk_reward_ratio NUMERIC(20, 8)
        CHECK (
            risk_reward_ratio IS NULL
            OR risk_reward_ratio >= 0
        ),

    account_currency VARCHAR(10) NOT NULL,

    result VARCHAR(15) NOT NULL DEFAULT 'OPEN'
        CHECK (result IN ('OPEN', 'WIN', 'LOSS', 'BREAK_EVEN')),

    profit_loss NUMERIC(24, 8),

    trade_date TIMESTAMPTZ NOT NULL,

    closed_at TIMESTAMPTZ,

    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_trade_strategy_owner
        FOREIGN KEY (strategy_id, user_id)
        REFERENCES trading_strategies(id, user_id)
        ON DELETE SET NULL (strategy_id),

    CONSTRAINT valid_stop_loss CHECK (
        stop_loss IS NULL OR
        (direction = 'BUY' AND stop_loss < entry_price) OR
        (direction = 'SELL' AND stop_loss > entry_price)
    ),

    CONSTRAINT valid_take_profit CHECK (
        take_profit IS NULL OR
        (direction = 'BUY' AND take_profit > entry_price) OR
        (direction = 'SELL' AND take_profit < entry_price)
    ),

    CONSTRAINT valid_trade_result CHECK (
        (result = 'OPEN' AND closed_at IS NULL AND profit_loss IS NULL)
        OR
        (result <> 'OPEN' AND closed_at IS NOT NULL
            AND exit_price IS NOT NULL AND profit_loss IS NOT NULL)
    ),

    CONSTRAINT valid_result_amount CHECK (
        result <> 'WIN' OR profit_loss > 0
    ),

    CONSTRAINT valid_loss_amount CHECK (
        result <> 'LOSS' OR profit_loss < 0
    ),

    CONSTRAINT valid_break_even_amount CHECK (
        result <> 'BREAK_EVEN' OR profit_loss = 0
    )
);

-- 5. TRADE SCREENSHOTS
CREATE TABLE trade_screenshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    trade_id UUID NOT NULL REFERENCES trades(id)
        ON DELETE CASCADE,

    file_path TEXT NOT NULL,
    original_filename VARCHAR(255),
    mime_type VARCHAR(100),
    file_size_bytes BIGINT
        CHECK (file_size_bytes IS NULL OR file_size_bytes > 0),

    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. USER SETTINGS
CREATE TABLE user_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL UNIQUE REFERENCES users(id)
        ON DELETE CASCADE,

    account_currency VARCHAR(10) NOT NULL DEFAULT 'USD',

    theme VARCHAR(10) NOT NULL DEFAULT 'dark'
        CHECK (theme IN ('dark', 'light', 'system')),

    notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- INDEXES
-- ==========================================

CREATE INDEX idx_trades_user_date
    ON trades(user_id, trade_date DESC);

CREATE INDEX idx_trades_user_result
    ON trades(user_id, result);

CREATE INDEX idx_trades_instrument
    ON trades(instrument_id);

CREATE INDEX idx_trades_strategy
    ON trades(strategy_id);

CREATE INDEX idx_screenshots_trade
    ON trade_screenshots(trade_id);

CREATE INDEX idx_strategies_user
    ON trading_strategies(user_id);
