-- Adds monthly platform commission tracking.
-- Commission rule: 20% of each completed reservation bill, grouped monthly.

ALTER TABLE reservations
    ADD COLUMN IF NOT EXISTS bill_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS commission_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS bill_proof_url VARCHAR(255) NULL,
    ADD COLUMN IF NOT EXISTS commission_recorded_at DATETIME NULL,
    ADD COLUMN IF NOT EXISTS reservation_fee DECIMAL(10,2) NOT NULL DEFAULT 100.00;

CREATE TABLE IF NOT EXISTS commission_payments (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    restaurant_id INT NOT NULL,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    gross_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    commission_rate DECIMAL(5,4) NOT NULL DEFAULT 0.2000,
    commission_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    due_date DATE NOT NULL,
    status ENUM('due', 'paid', 'overdue') NOT NULL DEFAULT 'due',
    paid_at DATETIME NULL,
    notes VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_commission_period (restaurant_id, period_start),
    INDEX idx_commission_status_due (status, due_date),
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
);
