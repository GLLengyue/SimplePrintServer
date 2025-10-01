# Web打印服务系统

一个轻量化的局域网PDF打印服务，支持扫码访问、在线预览和一键打印。

## 功能特性

- 📄 仅支持PDF文件上传
- 👀 在线PDF预览
- ⚙️ 简单打印设置（纸张、单双面、份数）
- 🖨️ 直接连接本地打印机
- 📱 移动端友好界面
- 🚫 无需用户认证

## 技术栈

- **后端**: Flask + PyCUPS
- **前端**: HTML + CSS + JavaScript
- **PDF预览**: PDF.js
- **打印服务**: Linux CUPS

## 快速开始

### 环境要求
- Python 3.8+
- Linux系统（支持CUPS）
- 已配置的本地打印机

### 安装步骤

1. 克隆项目
```bash
git clone <repository>
cd web-print-service
```

2. 创建虚拟环境
```bash
python3 -m venv venv
source venv/bin/activate
```

3. 安装依赖
```bash
pip install -r requirements.txt
```

4. 启动服务
```bash
python app.py
```

5. 访问服务
- 浏览器打开: `http://localhost:5000`
- 或扫描二维码访问

## 项目结构

```
web-print-service/
├── app.py              # Flask主应用
├── requirements.txt    # Python依赖
├── static/            # 静态文件
│   ├── css/
│   ├── js/
│   └── uploads/       # 上传文件临时存储
├── templates/         # HTML模板
└── utils/            # 工具函数
    └── printer.py    # 打印机操作
```

## 使用说明

1. 用手机扫描二维码或直接访问局域网地址
2. 拖拽或点击上传PDF文件
3. 预览文档内容
4. 设置打印参数（纸张、份数等）
5. 点击打印按钮
6. 等待打印完成

## 配置说明

- 默认端口: 5000
- 文件大小限制: 50MB
- 支持的纸张: A4, A3
- 最大份数: 5份