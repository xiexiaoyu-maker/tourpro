-- 创建用户表
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    points INTEGER DEFAULT 0,
    checkin_count INTEGER DEFAULT 0,
    last_checkin TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 创建打卡记录表
CREATE TABLE IF NOT EXISTS checkins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    location TEXT NOT NULL,
    points_earned INTEGER DEFAULT 50,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
);

-- 创建打卡媒体表
CREATE TABLE IF NOT EXISTS checkin_media (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    checkin_id INTEGER NOT NULL,
    file_path TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    comment TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (checkin_id) REFERENCES checkins (id)
);

-- 插入示例数据
INSERT OR IGNORE INTO users (name, points, checkin_count, last_checkin) VALUES 
('张三', 150, 3, '2025-11-30T10:30:00'),
('李四', 100, 2, '2025-11-29T14:45:00'),
('王五', 50, 1, '2025-11-28T09:15:00');

INSERT OR IGNORE INTO checkins (user_id, location, points_earned, created_at) VALUES 
(1, '太行山大峡谷', 50, '2025-11-30T10:30:00'),
(1, '红旗渠', 50, '2025-11-29T14:45:00'),
(1, '云台山', 50, '2025-11-28T09:15:00'),
(2, '太行山大峡谷', 50, '2025-11-29T14:45:00'),
(2, '红旗渠', 50, '2025-11-28T09:15:00'),
(3, '太行山大峡谷', 50, '2025-11-28T09:15:00');

INSERT OR IGNORE INTO checkin_media (checkin_id, file_path, file_name, file_type, comment) VALUES 
(1, '/uploads/sample1.jpg', 'sample1.jpg', 'image', '太行山大峡谷美景'),
(2, '/uploads/sample2.jpg', 'sample2.jpg', 'image', '红旗渠风光'),
(3, '/uploads/sample3.jpg', 'sample3.jpg', 'image', '云台山云海');
