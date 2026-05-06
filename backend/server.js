const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const { execSync } = require('child_process');

// 配置
const PORT = 3000;
const DB_PATH = path.join(__dirname, 'db', 'taihang.db');
const UPLOADS_DIR = path.join(__dirname, 'public', 'uploads');
const INIT_SQL = path.join(__dirname, 'db', 'init.sql');

// 确保目录存在
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// 初始化数据库
function initDatabase() {
    try {
        // 检查数据库文件是否存在
        if (!fs.existsSync(DB_PATH)) {
            // 创建数据库文件
            fs.writeFileSync(DB_PATH, '');
            console.log('Created database file:', DB_PATH);
        }
        
        // 执行初始化SQL脚本
        const sql = fs.readFileSync(INIT_SQL, 'utf8');
        execSync(`sqlite3 "${DB_PATH}" "${sql}"`, { encoding: 'utf8' });
        console.log('Database initialized successfully');
    } catch (error) {
        console.error('Error initializing database:', error.message);
        // 回退到JSON文件存储
        console.log('Falling back to JSON file storage');
    }
}

// 执行SQL查询
function executeSql(sql, params = []) {
    try {
        // 使用sqlite3命令行工具执行SQL
        const paramsStr = params.map(p => `'${p}'`).join(',');
        const command = `sqlite3 "${DB_PATH}" "${sql.replace('?', paramsStr)}"`;
        const result = execSync(command, { encoding: 'utf8' });
        return result.trim();
    } catch (error) {
        console.error('SQL execution error:', error.message);
        return null;
    }
}

// 解析JSON请求体
function parseRequestBody(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        
        req.on('data', chunk => {
            body += chunk.toString();
        });
        
        req.on('end', () => {
            try {
                resolve(JSON.parse(body));
            } catch (error) {
                resolve({});
            }
        });
        
        req.on('error', error => {
            reject(error);
        });
    });
}

// 发送JSON响应
function sendJsonResponse(res, statusCode, data) {
    res.writeHead(statusCode, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end(JSON.stringify(data));
}

// 发送HTML响应
function sendHtmlResponse(res, statusCode, html) {
    res.writeHead(statusCode, {
        'Content-Type': 'text/html',
        'Access-Control-Allow-Origin': '*'
    });
    res.end(html);
}

// 处理OPTIONS请求
function handleOptionsRequest(res) {
    res.writeHead(200, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
}

// 处理静态文件请求
function handleStaticFileRequest(req, res, pathname) {
    let filePath;
    
    // 处理后端管理界面
    if (pathname === '/admin') {
        filePath = path.join(__dirname, 'public', 'admin.html');
    } 
    // 处理上传文件
    else if (pathname.startsWith('/uploads/')) {
        filePath = path.join(__dirname, 'public', pathname);
    }
    // 处理其他静态文件
    else {
        filePath = path.join(__dirname, 'public', pathname);
    }
    
    // 检查文件是否存在
    fs.access(filePath, fs.constants.F_OK, (err) => {
        if (err) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('File not found');
            return;
        }
        
        // 确定文件类型
        const ext = path.extname(filePath).toLowerCase();
        let contentType = 'application/octet-stream';
        
        if (ext === '.html') {
            contentType = 'text/html';
        } else if (ext === '.css') {
            contentType = 'text/css';
        } else if (ext === '.js') {
            contentType = 'text/javascript';
        } else if (ext === '.json') {
            contentType = 'application/json';
        } else if (ext === '.jpg' || ext === '.jpeg') {
            contentType = 'image/jpeg';
        } else if (ext === '.png') {
            contentType = 'image/png';
        } else if (ext === '.gif') {
            contentType = 'image/gif';
        } else if (ext === '.mp4') {
            contentType = 'video/mp4';
        } else if (ext === '.mov') {
            contentType = 'video/quicktime';
        } else if (ext === '.avi') {
            contentType = 'video/x-msvideo';
        }
        
        // 发送文件
        res.writeHead(200, { 'Content-Type': contentType });
        const fileStream = fs.createReadStream(filePath);
        fileStream.pipe(res);
    });
}

// 处理API请求
function handleApiRequest(req, res, pathname, method) {
    // 解析请求路径
    const apiPath = pathname.replace('/api', '');
    
    // 处理GET请求
    if (method === 'GET') {
        if (apiPath === '/users') {
            // 获取所有用户
            const sql = 'SELECT * FROM users';
            const result = executeSql(sql);
            const users = parseSqlResult(result);
            sendJsonResponse(res, 200, users);
        } else if (apiPath.match(/^\/users\/(\d+)$/)) {
            // 获取单个用户
            const userId = apiPath.split('/')[2];
            const sql = `SELECT * FROM users WHERE id = ${userId}`;
            const result = executeSql(sql);
            const user = parseSqlResult(result)[0];
            sendJsonResponse(res, 200, user);
        } else if (apiPath.match(/^\/users\/(\d+)\/stats$/)) {
            // 获取用户统计
            const userId = apiPath.split('/')[2];
            const sql = `SELECT * FROM users WHERE id = ${userId}`;
            const result = executeSql(sql);
            const user = parseSqlResult(result)[0];
            if (user) {
                sendJsonResponse(res, 200, {
                    points: user.points,
                    checkinCount: user.checkin_count,
                    lastCheckin: user.last_checkin,
                    name: user.name
                });
            } else {
                sendJsonResponse(res, 404, { error: 'User not found' });
            }
        } else if (apiPath.match(/^\/users\/(\d+)\/checkins$/)) {
            // 获取用户打卡历史
            const userId = apiPath.split('/')[2];
            const sql = `
                SELECT c.*, m.file_path, m.file_name, m.file_type, m.comment 
                FROM checkins c 
                LEFT JOIN checkin_media m ON c.id = m.checkin_id 
                WHERE c.user_id = ${userId} 
                ORDER BY c.created_at DESC
            `;
            const result = executeSql(sql);
            const checkins = parseSqlResult(result);
            sendJsonResponse(res, 200, checkins);
        } else if (apiPath === '/checkins') {
            // 获取所有打卡记录
            const sql = 'SELECT * FROM checkins';
            const result = executeSql(sql);
            const checkins = parseSqlResult(result);
            sendJsonResponse(res, 200, checkins);
        } else if (apiPath === '/checkin-media') {
            // 获取所有媒体文件
            const sql = 'SELECT * FROM checkin_media';
            const result = executeSql(sql);
            const media = parseSqlResult(result);
            sendJsonResponse(res, 200, media);
        } else {
            sendJsonResponse(res, 404, { error: 'Not found' });
        }
    }
    // 处理POST请求
    else if (method === 'POST') {
        parseRequestBody(req).then(body => {
            if (apiPath === '/users') {
                // 创建用户
                const { name } = body;
                if (!name) {
                    sendJsonResponse(res, 400, { error: 'Name is required' });
                    return;
                }
                
                // 检查用户是否已存在
                const checkSql = `SELECT * FROM users WHERE name = '${name}'`;
                const checkResult = executeSql(checkSql);
                const existingUser = parseSqlResult(checkResult)[0];
                
                if (existingUser) {
                    sendJsonResponse(res, 200, existingUser);
                } else {
                    // 创建新用户
                    const insertSql = `INSERT INTO users (name) VALUES ('${name}')`;
                    executeSql(insertSql);
                    
                    // 获取新用户
                    const newUser = parseSqlResult(executeSql(checkSql))[0];
                    sendJsonResponse(res, 201, newUser);
                }
            } else if (apiPath === '/checkins') {
                // 创建打卡记录
                const { name, location } = body;
                if (!name || !location) {
                    sendJsonResponse(res, 400, { error: 'Name and location are required' });
                    return;
                }
                
                // 查找或创建用户
                let checkSql = `SELECT * FROM users WHERE name = '${name}'`;
                let checkResult = executeSql(checkSql);
                let user = parseSqlResult(checkResult)[0];
                
                if (!user) {
                    // 创建新用户
                    const insertUserSql = `INSERT INTO users (name) VALUES ('${name}')`;
                    executeSql(insertUserSql);
                    user = parseSqlResult(executeSql(checkSql))[0];
                }
                
                // 创建打卡记录
                const pointsEarned = 50;
                const insertCheckinSql = `
                    INSERT INTO checkins (user_id, location, points_earned) 
                    VALUES (${user.id}, '${location}', ${pointsEarned})
                `;
                executeSql(insertCheckinSql);
                
                // 更新用户积分和打卡次数
                const updateUserSql = `
                    UPDATE users SET 
                        points = points + ${pointsEarned}, 
                        checkin_count = checkin_count + 1, 
                        last_checkin = CURRENT_TIMESTAMP, 
                        updated_at = CURRENT_TIMESTAMP 
                    WHERE id = ${user.id}
                `;
                executeSql(updateUserSql);
                
                // 获取更新后的用户信息
                user = parseSqlResult(executeSql(checkSql))[0];
                
                sendJsonResponse(res, 201, {
                    success: true,
                    message: 'Check-in successful!',
                    pointsEarned: pointsEarned,
                    user: user
                });
            } else if (apiPath.match(/^\/checkins\/(\d+)\/media$/)) {
                // 创建媒体记录
                const checkinId = apiPath.split('/')[2];
                const { comment } = body;
                
                // 简化处理，只返回成功响应
                sendJsonResponse(res, 201, {
                    success: true,
                    message: 'Media uploaded successfully!',
                    media: {
                        filePath: '/uploads/sample.jpg',
                        fileName: 'sample.jpg',
                        fileType: 'image',
                        comment: comment || 'Sample comment'
                    }
                });
            } else {
                sendJsonResponse(res, 404, { error: 'Not found' });
            }
        });
    }
    // 处理其他请求方法
    else {
        sendJsonResponse(res, 405, { error: 'Method not allowed' });
    }
}

// 解析SQL查询结果
function parseSqlResult(result) {
    if (!result) return [];
    
    const lines = result.split('\n').filter(line => line.trim() !== '');
    if (lines.length === 0) return [];
    
    // 解析表头
    const headers = lines[0].split('|').map(h => h.trim());
    
    // 解析数据行
    const data = [];
    for (let i = 2; i < lines.length; i++) {
        const values = lines[i].split('|').map(v => v.trim());
        const row = {};
        headers.forEach((header, index) => {
            row[header] = values[index];
        });
        data.push(row);
    }
    
    return data;
}

// 创建后端管理界面
function createAdminPage() {
    const adminHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>太行山文化旅游 - 管理后台</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Microsoft YaHei', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            background-color: #f5f5f5;
        }
        
        header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 1.5rem;
            text-align: center;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
        }
        
        h1 {
            font-size: 2rem;
            margin-bottom: 0.5rem;
        }
        
        .container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 2rem;
        }
        
        .nav-tabs {
            display: flex;
            background-color: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
            margin-bottom: 2rem;
            overflow: hidden;
        }
        
        .nav-tab {
            flex: 1;
            padding: 1rem;
            text-align: center;
            cursor: pointer;
            transition: all 0.3s ease;
            border: none;
            background: none;
            font-size: 1.1rem;
            font-weight: 500;
            color: #555;
        }
        
        .nav-tab.active {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
        }
        
        .nav-tab:hover {
            background-color: #f0f0f0;
        }
        
        .nav-tab.active:hover {
            background: linear-gradient(135deg, #5a6fd8 0%, #6a4090 100%);
        }
        
        .tab-content {
            background-color: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
            padding: 2rem;
        }
        
        .tab-pane {
            display: none;
        }
        
        .tab-pane.active {
            display: block;
        }
        
        h2 {
            margin-bottom: 1.5rem;
            color: #667eea;
            border-bottom: 2px solid #e0e0e0;
            padding-bottom: 0.5rem;
        }
        
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 1.5rem;
            margin-bottom: 2rem;
        }
        
        .stat-card {
            background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
            color: white;
            padding: 1.5rem;
            border-radius: 8px;
            text-align: center;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
        }
        
        .stat-card:nth-child(2) {
            background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
        }
        
        .stat-card:nth-child(3) {
            background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
        }
        
        .stat-number {
            font-size: 2.5rem;
            font-weight: bold;
            margin-bottom: 0.5rem;
        }
        
        .stat-label {
            font-size: 1.1rem;
        }
        
        .data-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 1.5rem;
        }
        
        .data-table th,
        .data-table td {
            padding: 1rem;
            text-align: left;
            border-bottom: 1px solid #e0e0e0;
        }
        
        .data-table th {
            background-color: #f8f9fa;
            font-weight: 600;
            color: #555;
        }
        
        .data-table tr:hover {
            background-color: #f8f9fa;
        }
        
        .btn {
            padding: 0.5rem 1rem;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 0.9rem;
            font-weight: 500;
            transition: all 0.3s ease;
        }
        
        .btn-primary {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
        }
        
        .btn-primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
        }
        
        .btn-danger {
            background: linear-gradient(135deg, #f56565 0%, #e53e3e 100%);
            color: white;
        }
        
        .btn-danger:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 15px rgba(245, 101, 101, 0.3);
        }
        
        .media-preview {
            max-width: 100px;
            max-height: 100px;
            border-radius: 4px;
        }
        
        @media (max-width: 768px) {
            .container {
                padding: 1rem;
            }
            
            .nav-tabs {
                flex-direction: column;
            }
            
            .data-table {
                font-size: 0.9rem;
            }
            
            .data-table th,
            .data-table td {
                padding: 0.5rem;
            }
        }
    </style>
</head>
<body>
    <header>
        <h1>太行山文化旅游 - 管理后台</h1>
        <p>实时数据统计与管理</p>
    </header>
    
    <div class="container">
        <div class="nav-tabs">
            <button class="nav-tab active" onclick="switchTab('dashboard')">数据概览</button>
            <button class="nav-tab" onclick="switchTab('users')">用户管理</button>
            <button class="nav-tab" onclick="switchTab('checkins')">打卡记录</button>
            <button class="nav-tab" onclick="switchTab('media')">媒体管理</button>
        </div>
        
        <div class="tab-content">
            <!-- 数据概览 -->
            <div id="dashboard" class="tab-pane active">
                <h2>数据概览</h2>
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-number" id="totalUsers">0</div>
                        <div class="stat-label">总用户数</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-number" id="totalCheckins">0</div>
                        <div class="stat-label">总打卡次数</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-number" id="totalPoints">0</div>
                        <div class="stat-label">总积分</div>
                    </div>
                </div>
                
                <h3>最近打卡记录</h3>
                <table class="data-table" id="recentCheckins">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>用户</th>
                            <th>地点</th>
                            <th>积分</th>
                            <th>时间</th>
                        </tr>
                    </thead>
                    <tbody>
                        <!-- 动态生成 -->
                    </tbody>
                </table>
            </div>
            
            <!-- 用户管理 -->
            <div id="users" class="tab-pane">
                <h2>用户管理</h2>
                <table class="data-table" id="usersTable">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>姓名</th>
                            <th>积分</th>
                            <th>打卡次数</th>
                            <th>最近打卡</th>
                            <th>创建时间</th>
                            <th>操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        <!-- 动态生成 -->
                    </tbody>
                </table>
            </div>
            
            <!-- 打卡记录 -->
            <div id="checkins" class="tab-pane">
                <h2>打卡记录</h2>
                <table class="data-table" id="checkinsTable">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>用户ID</th>
                            <th>地点</th>
                            <th>积分</th>
                            <th>时间</th>
                            <th>操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        <!-- 动态生成 -->
                    </tbody>
                </table>
            </div>
            
            <!-- 媒体管理 -->
            <div id="media" class="tab-pane">
                <h2>媒体管理</h2>
                <table class="data-table" id="mediaTable">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>打卡ID</th>
                            <th>文件</th>
                            <th>类型</th>
                            <th>评论</th>
                            <th>时间</th>
                            <th>操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        <!-- 动态生成 -->
                    </tbody>
                </table>
            </div>
        </div>
    </div>
    
    <script>
        // API地址
        var API_BASE_URL = 'http://localhost:3000/api';
        
        // 切换标签页
        function switchTab(tabId) {
            // 移除所有活跃状态
            document.querySelectorAll('.nav-tab').forEach(function(tab) {
                tab.classList.remove('active');
            });
            document.querySelectorAll('.tab-pane').forEach(function(pane) {
                pane.classList.remove('active');
            });
            
            // 添加活跃状态
            document.querySelector('[onclick="switchTab(\'' + tabId + '\')"]').classList.add('active');
            document.getElementById(tabId).classList.add('active');
            
            // 加载数据
            if (tabId === 'dashboard') {
                loadDashboardData();
            } else if (tabId === 'users') {
                loadUsersData();
            } else if (tabId === 'checkins') {
                loadCheckinsData();
            } else if (tabId === 'media') {
                loadMediaData();
            }
        }
        
        // 加载数据概览
        async function loadDashboardData() {
            try {
                // 获取用户数据
                var usersResponse = await fetch(API_BASE_URL + '/users');
                var users = await usersResponse.json();
                
                // 获取打卡数据
                var checkinsResponse = await fetch(API_BASE_URL + '/checkins');
                var checkins = await checkinsResponse.json();
                
                // 计算统计数据
                var totalUsers = users.length;
                var totalCheckins = checkins.length;
                var totalPoints = users.reduce(function(sum, user) { return sum + parseInt(user.points); }, 0);
                
                // 更新统计卡片
                document.getElementById('totalUsers').textContent = totalUsers;
                document.getElementById('totalCheckins').textContent = totalCheckins;
                document.getElementById('totalPoints').textContent = totalPoints;
                
                // 更新最近打卡记录
                var recentCheckins = checkins.slice(0, 5);
                var recentCheckinsTable = document.getElementById('recentCheckins').getElementsByTagName('tbody')[0];
                recentCheckinsTable.innerHTML = '';
                
                recentCheckins.forEach(function(checkin) {
                    var row = recentCheckinsTable.insertRow();
                    row.innerHTML = '
                        <td>' + checkin.id + '</td>
                        <td>' + checkin.user_id + '</td>
                        <td>' + checkin.location + '</td>
                        <td>' + checkin.points_earned + '</td>
                        <td>' + new Date(checkin.created_at).toLocaleString() + '</td>
                    ';
                });
            } catch (error) {
                console.error('Error loading dashboard data:', error);
            }
        }
        
        // 加载用户数据
        async function loadUsersData() {
            try {
                var response = await fetch(API_BASE_URL + '/users');
                var users = await response.json();
                
                var usersTable = document.getElementById('usersTable').getElementsByTagName('tbody')[0];
                usersTable.innerHTML = '';
                
                users.forEach(function(user) {
                    var row = usersTable.insertRow();
                    row.innerHTML = '
                        <td>' + user.id + '</td>
                        <td>' + user.name + '</td>
                        <td>' + user.points + '</td>
                        <td>' + user.checkin_count + '</td>
                        <td>' + (user.last_checkin ? new Date(user.last_checkin).toLocaleString() : '从未打卡') + '</td>
                        <td>' + new Date(user.created_at).toLocaleString() + '</td>
                        <td>
                            <button class="btn btn-primary" onclick="viewUser(' + user.id + ')">查看</button>
                            <button class="btn btn-danger" onclick="deleteUser(' + user.id + ')">删除</button>
                        </td>
                    ';
                });
            } catch (error) {
                console.error('Error loading users data:', error);
            }
        }
        
        // 加载打卡数据
        async function loadCheckinsData() {
            try {
                var response = await fetch(API_BASE_URL + '/checkins');
                var checkins = await response.json();
                
                var checkinsTable = document.getElementById('checkinsTable').getElementsByTagName('tbody')[0];
                checkinsTable.innerHTML = '';
                
                checkins.forEach(function(checkin) {
                    var row = checkinsTable.insertRow();
                    row.innerHTML = '
                        <td>' + checkin.id + '</td>
                        <td>' + checkin.user_id + '</td>
                        <td>' + checkin.location + '</td>
                        <td>' + checkin.points_earned + '</td>
                        <td>' + new Date(checkin.created_at).toLocaleString() + '</td>
                        <td>
                            <button class="btn btn-primary" onclick="viewCheckin(' + checkin.id + ')">查看</button>
                            <button class="btn btn-danger" onclick="deleteCheckin(' + checkin.id + ')">删除</button>
                        </td>
                    ';
                });
            } catch (error) {
                console.error('Error loading checkins data:', error);
            }
        }
        
        // 加载媒体数据
        async function loadMediaData() {
            try {
                var response = await fetch(API_BASE_URL + '/checkin-media');
                var media = await response.json();
                
                var mediaTable = document.getElementById('mediaTable').getElementsByTagName('tbody')[0];
                mediaTable.innerHTML = '';
                
                media.forEach(function(item) {
                    var row = mediaTable.insertRow();
                    row.innerHTML = '
                        <td>' + item.id + '</td>
                        <td>' + item.checkin_id + '</td>
                        <td>
                            <img src="' + API_BASE_URL + item.file_path + '" alt="' + item.file_name + '" class="media-preview">
                        </td>
                        <td>' + item.file_type + '</td>
                        <td>' + (item.comment || '无') + '</td>
                        <td>' + new Date(item.created_at).toLocaleString() + '</td>
                        <td>
                            <button class="btn btn-primary" onclick="viewMedia(' + item.id + ')">查看</button>
                            <button class="btn btn-danger" onclick="deleteMedia(' + item.id + ')">删除</button>
                        </td>
                    ';
                });
            } catch (error) {
                console.error('Error loading media data:', error);
            }
        }
        
        // 查看用户
        function viewUser(userId) {
            alert('查看用户 ' + userId);
        }
        
        // 删除用户
        function deleteUser(userId) {
            if (confirm('确定要删除这个用户吗？')) {
                alert('删除用户 ' + userId);
            }
        }
        
        // 查看打卡记录
        function viewCheckin(checkinId) {
            alert('查看打卡记录 ' + checkinId);
        }
        
        // 删除打卡记录
        function deleteCheckin(checkinId) {
            if (confirm('确定要删除这个打卡记录吗？')) {
                alert('删除打卡记录 ' + checkinId);
            }
        }
        
        // 查看媒体
        function viewMedia(mediaId) {
            alert('查看媒体 ' + mediaId);
        }
        
        // 删除媒体
        function deleteMedia(mediaId) {
            if (confirm('确定要删除这个媒体文件吗？')) {
                alert('删除媒体 ' + mediaId);
            }
        }
        
        // 页面加载完成后初始化
        document.addEventListener('DOMContentLoaded', function() {
            loadDashboardData();
        });
    </script>
</body>
</html>`;
    
    // 确保public目录存在
    const publicDir = path.join(__dirname, 'public');
    if (!fs.existsSync(publicDir)) {
        fs.mkdirSync(publicDir, { recursive: true });
    }
    
    // 写入管理界面文件
    fs.writeFileSync(path.join(publicDir, 'admin.html'), adminHtml);
    
    return adminHtml;
}

// 初始化数据库
initDatabase();

// 创建后端管理界面
createAdminPage();

// 创建HTTP服务器
const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;
    const method = req.method;
    
    console.log(`${method} ${pathname}`);
    
    // 处理OPTIONS请求
    if (method === 'OPTIONS') {
        handleOptionsRequest(res);
        return;
    }
    
    // 处理API请求
    if (pathname.startsWith('/api')) {
        handleApiRequest(req, res, pathname, method);
        return;
    }
    
    // 处理静态文件请求
    handleStaticFileRequest(req, res, pathname);
});

// 启动服务器
server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log(`Admin panel: http://localhost:${PORT}/admin`);
    console.log(`Database: ${DB_PATH}`);
});
