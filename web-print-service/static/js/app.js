// Web打印服务前端应用
class PrintApp {
    constructor() {
        this.currentFileId = null;
        this.currentJobId = null;
        this.statusCheckInterval = null;
        
        this.initializeElements();
        this.bindEvents();
        this.loadPrinters();
    }
    
    initializeElements() {
        // 获取DOM元素
        this.uploadArea = document.getElementById('upload-area');
        this.fileInput = document.getElementById('file-input');
        this.uploadProgress = document.getElementById('upload-progress');
        this.progressFill = document.getElementById('progress-fill');
        this.progressText = document.getElementById('progress-text');
        
        this.previewSection = document.getElementById('preview-section');
        this.fileName = document.getElementById('file-name');
        this.fileSize = document.getElementById('file-size');
        this.fileType = document.getElementById('file-type');
        this.fileIcon = document.getElementById('file-icon');
        
        // 预览元素
        this.pdfViewer = document.getElementById('pdf-viewer');
        this.imagePreview = document.getElementById('image-preview');
        this.imageViewer = document.getElementById('image-viewer');
        this.textPreview = document.getElementById('text-preview');
        this.textViewer = document.getElementById('text-viewer');
        this.noPreview = document.getElementById('no-preview');
        
        this.changeFileBtn = document.getElementById('change-file-btn');
        
        this.printSettings = document.getElementById('print-settings');
        this.printerSelect = document.getElementById('printer-select');
        this.paperSize = document.getElementById('paper-size');
        this.copies = document.getElementById('copies');
        this.copiesPlus = document.getElementById('copies-plus');
        this.copiesMinus = document.getElementById('copies-minus');
        this.duplex = document.getElementById('duplex');
        this.printBtn = document.getElementById('print-btn');
        
        this.printStatus = document.getElementById('print-status');
        this.statusIcon = document.getElementById('status-icon');
        this.statusTitle = document.getElementById('status-title');
        this.statusMessage = document.getElementById('status-message');
        this.newPrintBtn = document.getElementById('new-print-btn');
        
        this.errorModal = document.getElementById('error-modal');
        this.errorMessage = document.getElementById('error-message');
        this.modalClose = document.getElementById('modal-close');
        this.errorOkBtn = document.getElementById('error-ok-btn');
        
        // 步骤元素
        this.steps = {
            1: document.getElementById('step-1'),
            2: document.getElementById('step-2'),
            3: document.getElementById('step-3'),
            4: document.getElementById('step-4')
        };
    }
    
    bindEvents() {
        // 文件上传事件
        this.uploadArea.addEventListener('click', () => this.fileInput.click());
        this.uploadArea.addEventListener('dragover', this.handleDragOver.bind(this));
        this.uploadArea.addEventListener('dragleave', this.handleDragLeave.bind(this));
        this.uploadArea.addEventListener('drop', this.handleDrop.bind(this));
        this.fileInput.addEventListener('change', this.handleFileSelect.bind(this));
        
        // 更换文件
        this.changeFileBtn.addEventListener('click', this.resetToUpload.bind(this));
        
        // 打印设置
        this.copiesPlus.addEventListener('click', this.increaseCopies.bind(this));
        this.copiesMinus.addEventListener('click', this.decreaseCopies.bind(this));
        this.printBtn.addEventListener('click', this.startPrint.bind(this));
        
        // 新打印任务
        this.newPrintBtn.addEventListener('click', this.resetToUpload.bind(this));
        
        // 模态框
        this.modalClose.addEventListener('click', this.hideError.bind(this));
        this.errorOkBtn.addEventListener('click', this.hideError.bind(this));
        this.errorModal.addEventListener('click', (e) => {
            if (e.target === this.errorModal) this.hideError();
        });
    }
    
    // 拖拽处理
    handleDragOver(e) {
        e.preventDefault();
        this.uploadArea.classList.add('dragover');
    }
    
    handleDragLeave(e) {
        e.preventDefault();
        this.uploadArea.classList.remove('dragover');
    }
    
    handleDrop(e) {
        e.preventDefault();
        this.uploadArea.classList.remove('dragover');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.handleFile(files[0]);
        }
    }
    
    handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) {
            this.handleFile(file);
        }
    }
    
    handleFile(file) {
        // 支持的文件类型
        const supportedTypes = [
            'application/pdf',
            'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/tiff', 'image/bmp',
            'text/plain', 'application/rtf',
            'application/postscript'
        ];
        
        // 检查文件类型
        if (!supportedTypes.includes(file.type)) {
            // 如果MIME类型检查失败，尝试通过文件扩展名检查
            const fileName = file.name.toLowerCase();
            const supportedExtensions = ['.pdf', '.jpg', '.jpeg', '.png', '.gif', '.tiff', '.tif', '.bmp', '.txt', '.rtf', '.ps', '.eps'];
            const hasValidExtension = supportedExtensions.some(ext => fileName.endsWith(ext));
            
            if (!hasValidExtension) {
                this.showError('不支持的文件格式，请上传PDF、图片、文本或PostScript文件');
                return;
            }
        }
        
        // 检查文件大小 (50MB)
        if (file.size > 50 * 1024 * 1024) {
            this.showError('文件大小不能超过50MB');
            return;
        }
        
        this.uploadFile(file);
    }
    
    async uploadFile(file) {
        const formData = new FormData();
        formData.append('file', file);
        
        // 显示上传进度
        this.showUploadProgress();
        
        try {
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.currentFileId = result.file_id;
                this.showPreview(result);
                this.updateStep(2);
            } else {
                this.showError(result.error || '上传失败');
                this.hideUploadProgress();
            }
        } catch (error) {
            this.showError('网络错误，请重试');
            this.hideUploadProgress();
        }
    }
    
    showUploadProgress() {
        this.uploadProgress.style.display = 'block';
        this.progressFill.style.width = '0%';
        this.progressText.textContent = '上传中...';
        
        // 模拟进度
        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.random() * 30;
            if (progress > 90) progress = 90;
            this.progressFill.style.width = progress + '%';
            
            if (progress >= 90) {
                clearInterval(interval);
                this.progressText.textContent = '处理中...';
            }
        }, 200);
    }
    
    hideUploadProgress() {
        this.uploadProgress.style.display = 'none';
    }
    
    showPreview(fileInfo) {
        this.hideUploadProgress();
        
        // 显示文件信息
        this.fileName.textContent = fileInfo.filename;
        this.fileSize.textContent = this.formatFileSize(fileInfo.size);
        
        // 显示文件类型信息
        if (fileInfo.file_type) {
            this.fileType.textContent = fileInfo.file_type.name;
            this.updateFileIcon(fileInfo.file_type.category);
        }
        
        // 根据文件类型显示相应的预览
        this.showFilePreview(fileInfo);
        
        // 显示预览区域
        this.previewSection.style.display = 'block';
        this.previewSection.classList.add('fade-in');
        
        // 显示打印设置
        setTimeout(() => {
            this.printSettings.style.display = 'block';
            this.printSettings.classList.add('fade-in');
            this.updateStep(3);
        }, 500);
    }
    
    updateFileIcon(category) {
        // 重置图标类
        this.fileIcon.className = 'fas';
        
        // 根据文件类型设置图标
        switch (category) {
            case 'document':
                this.fileIcon.classList.add('fa-file-pdf');
                break;
            case 'image':
                this.fileIcon.classList.add('fa-file-image');
                break;
            case 'text':
                this.fileIcon.classList.add('fa-file-alt');
                break;
            case 'postscript':
                this.fileIcon.classList.add('fa-file-code');
                break;
            default:
                this.fileIcon.classList.add('fa-file');
        }
    }
    
    showFilePreview(fileInfo) {
        // 隐藏所有预览元素
        this.pdfViewer.style.display = 'none';
        this.imagePreview.style.display = 'none';
        this.textPreview.style.display = 'none';
        this.noPreview.style.display = 'none';
        
        if (!fileInfo.file_type) {
            this.noPreview.style.display = 'block';
            return;
        }
        
        const category = fileInfo.file_type.category;
        const previewUrl = fileInfo.preview_url;
        
        switch (category) {
            case 'document': // PDF
                this.pdfViewer.src = previewUrl;
                this.pdfViewer.style.display = 'block';
                break;
                
            case 'image':
                this.imageViewer.src = previewUrl;
                this.imagePreview.style.display = 'block';
                break;
                
            case 'text':
                // 对于文本文件，需要获取内容
                this.loadTextPreview(previewUrl);
                break;
                
            default:
                this.noPreview.style.display = 'block';
        }
    }
    
    async loadTextPreview(url) {
        try {
            const response = await fetch(url);
            const text = await response.text();
            this.textViewer.textContent = text;
            this.textPreview.style.display = 'block';
        } catch (error) {
            console.error('加载文本预览失败:', error);
            this.noPreview.style.display = 'block';
        }
    }
    
    async loadPrinters() {
        try {
            const response = await fetch('/api/printers');
            const result = await response.json();
            
            this.printerSelect.innerHTML = '';
            
            if (result.printers && result.printers.length > 0) {
                result.printers.forEach(printer => {
                    const option = document.createElement('option');
                    option.value = printer.name;
                    option.textContent = printer.description || printer.name || printer.state;
                    this.printerSelect.appendChild(option);
                });
            } else {
                const option = document.createElement('option');
                option.textContent = '没有可用的打印机';
                option.disabled = true;
                this.printerSelect.appendChild(option);
            }
        } catch (error) {
            console.error('加载打印机失败:', error);
            this.printerSelect.innerHTML = '<option disabled>加载失败</option>';
        }
    }
    
    increaseCopies() {
        const current = parseInt(this.copies.value);
        if (current < 5) {
            this.copies.value = current + 1;
        }
    }
    
    decreaseCopies() {
        const current = parseInt(this.copies.value);
        if (current > 1) {
            this.copies.value = current - 1;
        }
    }
    
    async startPrint() {
        if (!this.currentFileId) {
            this.showError('请先上传文件');
            return;
        }
        
        const printSettings = {
            file_id: this.currentFileId,
            printer: this.printerSelect.value,
            paper_size: this.paperSize.value,
            copies: parseInt(this.copies.value),
            duplex: this.duplex.checked
        };
        
        this.printBtn.disabled = true;
        this.printBtn.innerHTML = '<i class=\"fas fa-spinner fa-spin\"></i> 提交中...';
        
        try {
            const response = await fetch('/api/print', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(printSettings)
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.currentJobId = result.job_id;
                this.showPrintStatus();
                this.updateStep(4);
                this.startStatusCheck();
            } else {
                this.showError(result.error || '打印失败');
                this.resetPrintButton();
            }
        } catch (error) {
            this.showError('网络错误，请重试');
            this.resetPrintButton();
        }
    }
    
    resetPrintButton() {
        this.printBtn.disabled = false;
        this.printBtn.innerHTML = '<i class=\"fas fa-print\"></i> 开始打印';
    }
    
    showPrintStatus() {
        this.printSettings.style.display = 'none';
        this.printStatus.style.display = 'block';
        this.printStatus.classList.add('fade-in');
        
        this.statusIcon.className = 'status-icon processing';
        this.statusIcon.innerHTML = '<i class=\"fas fa-spinner fa-spin\"></i>';
        this.statusTitle.textContent = '正在打印...';
        this.statusMessage.textContent = '请稍候，文档正在处理中';
    }
    
    async startStatusCheck() {
        if (!this.currentJobId) return;
        
        this.statusCheckInterval = setInterval(async () => {
            try {
                const response = await fetch(`/api/status/${this.currentJobId}`);
                const result = await response.json();
                
                this.updatePrintStatus(result.status);
                
                // 如果任务完成或失败，停止检查
                if (['completed', 'canceled', 'aborted', 'error'].includes(result.status.state)) {
                    clearInterval(this.statusCheckInterval);
                }
            } catch (error) {
                console.error('状态检查失败:', error);
            }
        }, 2000);
    }
    
    updatePrintStatus(status) {
        switch (status.state) {
            case 'pending':
                this.statusIcon.className = 'status-icon processing';
                this.statusIcon.innerHTML = '<i class=\"fas fa-clock\"></i>';
                this.statusTitle.textContent = '排队中...';
                this.statusMessage.textContent = '等待打印机空闲';
                break;
                
            case 'processing':
                this.statusIcon.className = 'status-icon processing';
                this.statusIcon.innerHTML = '<i class=\"fas fa-spinner fa-spin\"></i>';
                this.statusTitle.textContent = '正在打印...';
                this.statusMessage.textContent = `已打印 ${status.pages || 0} 页`;
                break;
                
            case 'completed':
                this.statusIcon.className = 'status-icon success';
                this.statusIcon.innerHTML = '<i class=\"fas fa-check-circle\"></i>';
                this.statusTitle.textContent = '打印完成！';
                this.statusMessage.textContent = '您的文档已成功打印';
                this.newPrintBtn.style.display = 'inline-flex';
                break;
                
            case 'canceled':
            case 'aborted':
                this.statusIcon.className = 'status-icon error';
                this.statusIcon.innerHTML = '<i class=\"fas fa-times-circle\"></i>';
                this.statusTitle.textContent = '打印已取消';
                this.statusMessage.textContent = status.message || '打印任务被取消';
                this.newPrintBtn.style.display = 'inline-flex';
                break;
                
            case 'error':
                this.statusIcon.className = 'status-icon error';
                this.statusIcon.innerHTML = '<i class=\"fas fa-exclamation-circle\"></i>';
                this.statusTitle.textContent = '打印失败';
                this.statusMessage.textContent = status.message || '打印过程中出现错误';
                this.newPrintBtn.style.display = 'inline-flex';
                break;
        }
    }
    
    resetToUpload() {
        // 清理状态
        this.currentFileId = null;
        this.currentJobId = null;
        if (this.statusCheckInterval) {
            clearInterval(this.statusCheckInterval);
        }
        
        // 重置界面
        this.previewSection.style.display = 'none';
        this.printSettings.style.display = 'none';
        this.printStatus.style.display = 'none';
        this.newPrintBtn.style.display = 'none';
        
        // 重置表单
        this.fileInput.value = '';
        this.copies.value = '1';
        this.duplex.checked = false;
        this.paperSize.value = 'A4';
        this.resetPrintButton();
        
        // 重置步骤
        this.updateStep(1);
    }
    
    updateStep(activeStep) {
        Object.keys(this.steps).forEach(step => {
            const stepElement = this.steps[step];
            const stepNumber = parseInt(step);
            
            if (stepNumber < activeStep) {
                stepElement.classList.add('completed');
                stepElement.classList.remove('active');
            } else if (stepNumber === activeStep) {
                stepElement.classList.add('active');
                stepElement.classList.remove('completed');
            } else {
                stepElement.classList.remove('active', 'completed');
            }
        });
    }
    
    showError(message) {
        this.errorMessage.textContent = message;
        this.errorModal.style.display = 'flex';
    }
    
    hideError() {
        this.errorModal.style.display = 'none';
    }
    
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new PrintApp();
});