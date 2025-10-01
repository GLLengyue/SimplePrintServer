#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import os
import uuid
import qrcode
import socket
from io import BytesIO
from flask import Flask, render_template, request, jsonify, send_file, url_for
from werkzeug.utils import secure_filename
import magic
from utils.printer import PrinterManager

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB限制
app.config['UPLOAD_FOLDER'] = 'static/uploads'

# 确保上传目录存在
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# 初始化打印机管理器
printer_manager = PrinterManager()

def allowed_file(filename):
    """检查文件是否为支持的格式"""
    if '.' not in filename:
        return False
    
    ext = filename.rsplit('.', 1)[1].lower()
    # CUPS原生支持的格式
    allowed_extensions = {
        # PDF格式
        'pdf',
        # 图片格式
        'jpg', 'jpeg', 'png', 'gif', 'tiff', 'tif', 'bmp',
        # 文本格式
        'txt', 'rtf',
        # PostScript格式
        'ps', 'eps'
    }
    return ext in allowed_extensions

def get_file_type_info(filename):
    """根据文件扩展名获取文件类型信息"""
    if '.' not in filename:
        return None
    
    ext = filename.rsplit('.', 1)[1].lower()
    
    file_types = {
        # PDF
        'pdf': {'category': 'document', 'mime': 'application/pdf', 'name': 'PDF文档'},
        # 图片
        'jpg': {'category': 'image', 'mime': 'image/jpeg', 'name': 'JPEG图片'},
        'jpeg': {'category': 'image', 'mime': 'image/jpeg', 'name': 'JPEG图片'},
        'png': {'category': 'image', 'mime': 'image/png', 'name': 'PNG图片'},
        'gif': {'category': 'image', 'mime': 'image/gif', 'name': 'GIF图片'},
        'tiff': {'category': 'image', 'mime': 'image/tiff', 'name': 'TIFF图片'},
        'tif': {'category': 'image', 'mime': 'image/tiff', 'name': 'TIFF图片'},
        'bmp': {'category': 'image', 'mime': 'image/bmp', 'name': 'BMP图片'},
        # 文本
        'txt': {'category': 'text', 'mime': 'text/plain', 'name': '文本文档'},
        'rtf': {'category': 'text', 'mime': 'application/rtf', 'name': 'RTF文档'},
        # PostScript
        'ps': {'category': 'postscript', 'mime': 'application/postscript', 'name': 'PostScript文档'},
        'eps': {'category': 'postscript', 'mime': 'application/postscript', 'name': 'EPS文档'}
    }
    
    return file_types.get(ext)

def get_local_ip():
    """获取本机局域网IP地址"""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except:
        return "127.0.0.1"

@app.route('/')
def index():
    """主页面"""
    return render_template('index.html')

@app.route('/qr')
def generate_qr():
    """生成访问二维码"""
    local_ip = get_local_ip()
    url = f"http://{local_ip}:5000"
    
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(url)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    img_io = BytesIO()
    img.save(img_io, 'PNG')
    img_io.seek(0)
    
    return send_file(img_io, mimetype='image/png')

@app.route('/api/upload', methods=['POST'])
def upload_file():
    """文件上传接口"""
    if 'file' not in request.files:
        return jsonify({'error': '没有选择文件'}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': '没有选择文件'}), 400
    
    if not allowed_file(file.filename):
        return jsonify({'error': '不支持的文件格式，请上传PDF、图片、文本或PostScript文件'}), 400
    
    # 获取文件类型信息
    file_type_info = get_file_type_info(file.filename)
    if not file_type_info:
        return jsonify({'error': '无法识别文件类型'}), 400
    
    # 生成唯一文件名，保持原始扩展名
    file_id = str(uuid.uuid4())
    original_filename = file.filename
    
    # 从原始文件名中安全地获取扩展名（避免secure_filename移除中文字符的问题）
    if '.' in original_filename:
        original_ext = original_filename.rsplit('.', 1)[1].lower()
        # 验证扩展名是否安全（只包含字母数字）
        if not original_ext.replace('_', '').replace('-', '').isalnum():
            return jsonify({'error': '不安全的文件扩展名'}), 400
    else:
        return jsonify({'error': '文件名必须包含扩展名'}), 400
    
    file_path = os.path.join(app.config['UPLOAD_FOLDER'], f"{file_id}.{original_ext}")
    
    try:
        file.save(file_path)
        
        # 验证文件MIME类型
        detected_mime = magic.from_file(file_path, mime=True)
        expected_mime = file_type_info['mime']
        
        # 对于某些格式，MIME类型可能有变化，进行兼容性检查
        mime_compatible = (
            detected_mime == expected_mime or
            (file_type_info['category'] == 'image' and detected_mime.startswith('image/')) or
            (file_type_info['category'] == 'text' and detected_mime.startswith('text/')) or
            (original_ext == 'rtf' and detected_mime in ['application/rtf', 'text/rtf']) or
            (original_ext in ['ps', 'eps'] and detected_mime == 'application/postscript')
        )
        
        if not mime_compatible:
            os.remove(file_path)
            return jsonify({'error': f'文件格式不正确，期望{file_type_info["name"]}格式'}), 400
        
        # 获取文件信息
        file_size = os.path.getsize(file_path)
        
        return jsonify({
            'success': True,
            'file_id': file_id,
            'filename': original_filename,
            'size': file_size,
            'file_type': file_type_info,
            'preview_url': url_for('preview_file', file_id=file_id)
        })
    
    except Exception as e:
        return jsonify({'error': f'文件上传失败: {str(e)}'}), 500

@app.route('/api/preview/<file_id>')
def preview_file(file_id):
    """文件预览接口"""
    # 查找文件（支持多种扩展名）
    upload_folder = app.config['UPLOAD_FOLDER']
    file_path = None
    file_ext = None
    
    # 支持的扩展名列表
    extensions = ['pdf', 'jpg', 'jpeg', 'png', 'gif', 'tiff', 'tif', 'bmp', 'txt', 'rtf', 'ps', 'eps']
    
    for ext in extensions:
        potential_path = os.path.join(upload_folder, f"{file_id}.{ext}")
        if os.path.exists(potential_path):
            file_path = potential_path
            file_ext = ext
            break
    
    if not file_path:
        return jsonify({'error': '文件不存在'}), 404
    
    # 根据文件类型返回适当的MIME类型
    file_type_info = get_file_type_info(f"dummy.{file_ext}")
    if not file_type_info:
        return jsonify({'error': '不支持的文件类型'}), 400
    
    return send_file(file_path, mimetype=file_type_info['mime'])

@app.route('/api/printers')
def get_printers():
    """获取可用打印机列表"""
    try:
        printers = printer_manager.get_printers()
        return jsonify({'success': True, 'printers': printers})
    except Exception as e:
        return jsonify({'success': False, 'error': f'获取打印机失败: {str(e)}'}), 500

@app.route('/api/print', methods=['POST'])
def print_file():
    """打印文件接口"""
    data = request.get_json()
    
    if not data or 'file_id' not in data:
        return jsonify({'error': '缺少文件ID'}), 400
    
    file_id = data['file_id']
    
    # 查找文件（支持多种扩展名）
    upload_folder = app.config['UPLOAD_FOLDER']
    file_path = None
    file_ext = None
    
    # 支持的扩展名列表
    extensions = ['pdf', 'jpg', 'jpeg', 'png', 'gif', 'tiff', 'tif', 'bmp', 'txt', 'rtf', 'ps', 'eps']
    
    for ext in extensions:
        potential_path = os.path.join(upload_folder, f"{file_id}.{ext}")
        if os.path.exists(potential_path):
            file_path = potential_path
            file_ext = ext
            break
    
    if not file_path:
        return jsonify({'error': '文件不存在'}), 404
    
    # 打印设置
    print_settings = {
        'copies': data.get('copies', 1),
        'duplex': data.get('duplex', False),
        'paper_size': data.get('paper_size', 'A4'),
        'printer': data.get('printer', None)
    }
    
    # 添加页面范围设置（如果提供）
    if 'page_ranges' in data:
        print_settings['page_ranges'] = data['page_ranges']
    
    try:
        job_id = printer_manager.print_file(file_path, print_settings)
        return jsonify({
            'success': True,
            'job_id': job_id,
            'message': '打印任务已提交'
        })
    except Exception as e:
        return jsonify({'error': f'打印失败: {str(e)}'}), 500

@app.route('/api/status/<int:job_id>')
def get_print_status(job_id):
    """获取打印任务状态"""
    try:
        status = printer_manager.get_job_status(job_id)
        return jsonify({'status': status})
    except Exception as e:
        return jsonify({'error': f'获取状态失败: {str(e)}'}), 500

@app.route('/api/cleanup', methods=['POST'])
def cleanup_files():
    """清理临时文件"""
    try:
        upload_dir = app.config['UPLOAD_FOLDER']
        for filename in os.listdir(upload_dir):
            file_path = os.path.join(upload_dir, filename)
            if os.path.isfile(file_path):
                os.remove(file_path)
        return jsonify({'success': True, 'message': '文件清理完成'})
    except Exception as e:
        return jsonify({'error': f'清理失败: {str(e)}'}), 500

if __name__ == '__main__':
    print(f"服务启动中...")
    print(f"本地访问: http://127.0.0.1:5000")
    print(f"局域网访问: http://{get_local_ip()}:5000")
    print(f"二维码: http://{get_local_ip()}:5000/qr")
    
    app.run(host='0.0.0.0', port=5000, debug=True)