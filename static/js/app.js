// Web打印服务前端应用
class PrintApp {
    constructor() {
        this.currentFileId = null;
        this.currentJobId = null;
        this.statusCheckInterval = null;
        this.currentStep = 1;
        
        this.initializeElements();
        this.bindEvents();
        this.loadPrinters();
        this.updateNavigation();
    }
    
    initializeElements() {
        // 导航元素
        this.navItems = document.querySelectorAll('.nav-item');
        this.stepContents = document.querySelectorAll('.step-content');
        
        // 上传相关元素
        this.uploadZone = document.getElementById('uploadArea');
        this.fileInput = document.getElementById('fileInput');
        this.uploadProgress = document.querySelector('.upload-progress');
        this.progressFill = document.querySelector('.progress-fill');
        this.progressText = document.querySelector('.progress-text');
        this.progressPercent = document.querySelector('.progress-percent');
        
        // 文件信息元素
        this.fileInfoCard = document.getElementById('fileInfoCard');
        this.fileName = document.getElementById('fileName');
        this.fileSize = document.getElementById('fileSize');
        this.fileIcon = document.querySelector('.file-icon');
        this.fileTags = document.querySelector('.file-tags');
        
        // 预览元素
        this.previewContainer = document.getElementById('previewContainer');
        
        // 设置元素
        this.printerSelect = document.getElementById('printerSelect');
        this.paperSize = document.getElementById('paperSize');
        this.copiesInput = document.getElementById('copies');
        this.copiesPlus = document.getElementById('copiesIncrease');
        this.copiesMinus = document.getElementById('copiesDecrease');
        this.duplexToggle = document.getElementById('duplexPrint');
        
        // 页面范围设置
        this.pageRangeOptions = document.getElementById('pageRangeGroup');
        this.pageRangeRadios = document.querySelectorAll('input[name="pageRange"]');
        this.pageRangeInputs = document.getElementById('pageRangeInputs');
        this.pageStart = document.getElementById('pageStart');
        this.pageEnd = document.getElementById('pageEnd');
        
        // 按钮元素
        this.helpBtn = document.getElementById('helpBtn');
        this.reuploadBtn = document.getElementById('reuploadBtn');
        this.continueBtn = document.getElementById('continueToSettings');
        this.backBtn = document.getElementById('backToPreview');
        this.printBtn = document.getElementById('startPrint');
        this.newFileBtn = document.getElementById('printAnother');
        
        // 状态元素
        this.statusContainer = document.getElementById('statusContent');
        this.statusIcon = document.querySelector('.status-icon');
        this.statusTitle = document.querySelector('.status-title');
        this.statusMessage = document.querySelector('.status-message');
        
        // 模态框元素
        this.errorModal = document.getElementById('errorModal');
        this.errorMessage = document.getElementById('errorMessage');
        this.modalClose = document.getElementById('closeErrorModal');
        this.confirmError = document.getElementById('confirmError');
        
        // 清理功能元素
        this.cleanupBtn = document.getElementById('cleanupBtn');
        this.cleanupModal = document.getElementById('cleanupModal');
        this.closeCleanupModal = document.getElementById('closeCleanupModal');
        this.cancelCleanup = document.getElementById('cancelCleanup');
        this.confirmCleanup = document.getElementById('confirmCleanup');
    }
    
    bindEvents() {
        // 导航事件
        this.navItems.forEach((item, index) => {
            item.addEventListener('click', () => {
                if (index + 1 <= this.currentStep) {
                    this.goToStep(index + 1);
                }
            });
        });
        
        // 上传区域事件
        if (this.uploadZone) {
            this.uploadZone.addEventListener('click', () => this.fileInput.click());
            this.uploadZone.addEventListener('dragover', this.handleDragOver.bind(this));
            this.uploadZone.addEventListener('dragleave', this.handleDragLeave.bind(this));
            this.uploadZone.addEventListener('drop', this.handleDrop.bind(this));
        }
        
        if (this.fileInput) {
            this.fileInput.addEventListener('change', this.handleFileSelect.bind(this));
        }
        
        // 按钮事件
        if (this.helpBtn) {
            this.helpBtn.addEventListener('click', () => {
                alert('这是一个智能打印服务系统。您可以上传文档、预览内容、设置打印参数并开始打印。');
            });
        }
        
        if (this.reuploadBtn) {
            this.reuploadBtn.addEventListener('click', () => {
                this.resetToUpload();
            });
        }
        
        if (this.continueBtn) {
            this.continueBtn.addEventListener('click', () => {
                this.nextStep();
            });
        }
        
        if (this.backBtn) {
            this.backBtn.addEventListener('click', () => {
                this.prevStep();
            });
        }
        
        // 数字输入控制
        if (this.copiesPlus) {
            this.copiesPlus.addEventListener('click', this.increaseCopies.bind(this));
        }
        if (this.copiesMinus) {
            this.copiesMinus.addEventListener('click', this.decreaseCopies.bind(this));
        }
        
        // 页面范围选择
        this.pageRangeRadios.forEach(radio => {
            radio.addEventListener('change', this.handlePageRangeTypeChange.bind(this));
        });
        
        // 打印按钮
        if (this.printBtn) {
            this.printBtn.addEventListener('click', this.startPrint.bind(this));
        }
        
        // 新文件按钮
        if (this.newFileBtn) {
            this.newFileBtn.addEventListener('click', this.resetToUpload.bind(this));
        }
        
        // 模态框关闭
        if (this.modalClose) {
            this.modalClose.addEventListener('click', this.hideError.bind(this));
        }
        
        if (this.confirmError) {
            this.confirmError.addEventListener('click', this.hideError.bind(this));
        }
        
        // 模态框背景点击关闭
        if (this.errorModal) {
            this.errorModal.addEventListener('click', (e) => {
                if (e.target === this.errorModal) {
                    this.hideError();
                }
            });
        }
        
        // 清理功能事件
        if (this.cleanupBtn) {
            this.cleanupBtn.addEventListener('click', this.showCleanupModal.bind(this));
        }
        
        if (this.closeCleanupModal) {
            this.closeCleanupModal.addEventListener('click', this.hideCleanupModal.bind(this));
        }
        
        if (this.cancelCleanup) {
            this.cancelCleanup.addEventListener('click', this.hideCleanupModal.bind(this));
        }
        
        if (this.confirmCleanup) {
            this.confirmCleanup.addEventListener('click', this.performCleanup.bind(this));
        }
        
        // 清理模态框背景点击关闭
        if (this.cleanupModal) {
            this.cleanupModal.addEventListener('click', (e) => {
                if (e.target === this.cleanupModal) {
                    this.hideCleanupModal();
                }
            });
        }
    }
    
    // 导航管理
    updateNavigation() {
        this.navItems.forEach((item, index) => {
            const stepNum = index + 1;
            const indicator = item.querySelector('.step-indicator');
            
            item.classList.remove('active');
            
            if (stepNum < this.currentStep) {
                // 已完成的步骤
                item.classList.add('completed');
                if (indicator) indicator.textContent = '✓';
            } else if (stepNum === this.currentStep) {
                // 当前步骤
                item.classList.add('active');
                if (indicator) indicator.textContent = stepNum;
            } else {
                // 未来的步骤
                item.classList.remove('completed');
                if (indicator) indicator.textContent = stepNum;
            }
        });
        
        // 显示对应的内容
        this.stepContents.forEach((content, index) => {
            content.classList.remove('active');
            if (index + 1 === this.currentStep) {
                content.classList.add('active');
            }
        });
    }
    
    goToStep(step) {
        if (step >= 1 && step <= 4) {
            this.currentStep = step;
            this.updateNavigation();
        }
    }
    
    nextStep() {
        if (this.currentStep < 4) {
            this.currentStep++;
            this.updateNavigation();
        }
    }
    
    prevStep() {
        if (this.currentStep > 1) {
            this.currentStep--;
            this.updateNavigation();
        }
    }
    
    // 文件处理
    handleDragOver(e) {
        e.preventDefault();
        this.uploadZone.classList.add('dragover');
    }
    
    handleDragLeave(e) {
        e.preventDefault();
        this.uploadZone.classList.remove('dragover');
    }
    
    handleDrop(e) {
        e.preventDefault();
        this.uploadZone.classList.remove('dragover');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.handleFile(files[0]);
        }
    }
    
    handleFileSelect(e) {
        const files = e.target.files;
        if (files.length > 0) {
            this.handleFile(files[0]);
        }
    }
    
    handleFile(file) {
        // 验证文件类型
        const allowedTypes = [
            'application/pdf',
            'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/bmp',
            'text/plain', 'text/html', 'text/css', 'text/javascript',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ];
        
        if (!allowedTypes.includes(file.type)) {
            this.showError('不支持的文件类型。请选择PDF、图片、文本或Word文档。');
            return;
        }
        
        // 验证文件大小 (50MB)
        const maxSize = 50 * 1024 * 1024;
        if (file.size > maxSize) {
            this.showError('文件大小不能超过50MB。');
            return;
        }
        
        this.uploadFile(file);
    }
    
    async uploadFile(file) {
        this.showUploadProgress();
        
        const formData = new FormData();
        formData.append('file', file);
        
        try {
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                throw new Error(`上传失败: ${response.status}`);
            }
            
            const result = await response.json();
            
            if (result.success) {
                this.currentFileId = result.file_id;
                this.hideUploadProgress();
                this.showFileInfo(result);
                this.showPreview(result);
                this.nextStep(); // 自动进入预览步骤
            } else {
                throw new Error(result.error || '上传失败');
            }
        } catch (error) {
            this.hideUploadProgress();
            this.showError(error.message);
        }
    }
    
    showUploadProgress() {
        if (this.uploadProgress) {
            this.uploadProgress.classList.remove('hidden');
        }
        
        // 模拟进度
        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.random() * 15;
            if (progress > 90) progress = 90;
            
            if (this.progressFill) {
                this.progressFill.style.width = progress + '%';
            }
            if (this.progressPercent) {
                this.progressPercent.textContent = Math.round(progress) + '%';
            }
            
            if (progress >= 90) {
                clearInterval(interval);
            }
        }, 200);
    }
    
    hideUploadProgress() {
        if (this.uploadProgress) {
            this.uploadProgress.classList.add('hidden');
        }
        if (this.progressFill) {
            this.progressFill.style.width = '100%';
        }
        if (this.progressPercent) {
            this.progressPercent.textContent = '100%';
        }
    }
    
    showFileInfo(fileInfo) {
        if (this.fileName) {
            this.fileName.textContent = fileInfo.filename;
        }
        if (this.fileSize) {
            this.fileSize.textContent = this.formatFileSize(fileInfo.size);
        }
        
        // 获取文件类型信息，支持两种数据结构
        const category = fileInfo.file_type?.category || fileInfo.category;
        
        // 更新文件图标
        if (category) {
            this.updateFileIcon(category);
        }
        
        // 更新文件标签
        this.updateFileTags(fileInfo);
        
        // 显示文件信息卡片
        if (this.fileInfoCard) {
            this.fileInfoCard.classList.remove('hidden');
        }
    }
    
    updateFileIcon(category) {
        if (!this.fileIcon) return;
        
        let iconClass = 'fas fa-file';
        switch (category) {
            case 'pdf':
                iconClass = 'fas fa-file-pdf';
                break;
            case 'image':
                iconClass = 'fas fa-file-image';
                break;
            case 'text':
                iconClass = 'fas fa-file-alt';
                break;
            case 'document':
                iconClass = 'fas fa-file-word';
                break;
        }
        
        this.fileIcon.className = iconClass;
    }
    
    updateFileTags(fileInfo) {
        if (!this.fileTags) return;
        
        this.fileTags.innerHTML = '';
        
        // 获取文件类型信息，支持两种数据结构
        const category = fileInfo.file_type?.category || fileInfo.category;
        
        if (!category) {
            console.warn('文件类型信息缺失:', fileInfo);
            return;
        }
        
        // 文件类型标签
        const typeTag = document.createElement('span');
        typeTag.className = `tag tag-${category}`;
        typeTag.textContent = category.toUpperCase();
        this.fileTags.appendChild(typeTag);
        
        // 页数标签（仅PDF）
        const pages = fileInfo.pages || fileInfo.file_type?.pages;
        if (category === 'document' && pages) {
            const pagesTag = document.createElement('span');
            pagesTag.className = 'tag tag-pages';
            pagesTag.textContent = `${pages} 页`;
            this.fileTags.appendChild(pagesTag);
        }
    }
    
    showPreview(fileInfo) {
        if (!this.previewContainer) return;
        
        // 清空预览容器
        this.previewContainer.innerHTML = '';
        
        // 获取文件类型信息，支持两种数据结构
        const category = fileInfo.file_type?.category || fileInfo.category;
        
        if (!category) {
            console.warn('文件类型信息缺失，无法显示预览:', fileInfo);
            return;
        }
        
        if (category === 'document') {
            // PDF预览
            const iframe = document.createElement('iframe');
            iframe.src = `/api/preview/${fileInfo.file_id}`;
            iframe.style.width = '100%';
            iframe.style.height = '500px';
            iframe.style.border = 'none';
            this.previewContainer.appendChild(iframe);
            
            // 显示页面范围选项
            if (this.pageRangeOptions) {
                this.pageRangeOptions.classList.remove('hidden');
            }
        } else if (category === 'image') {
            // 图片预览
            const img = document.createElement('img');
            img.src = `/api/preview/${fileInfo.file_id}`;
            img.alt = fileInfo.filename;
            this.previewContainer.appendChild(img);
            
            // 隐藏页面范围选项
            if (this.pageRangeOptions) {
                this.pageRangeOptions.classList.add('hidden');
            }
        } else {
            // 其他文件类型显示占位符
            const placeholder = document.createElement('div');
            placeholder.className = 'preview-placeholder';
            placeholder.innerHTML = `
                <i class="fas fa-eye-slash"></i>
                <p>此文件类型不支持预览</p>
            `;
            this.previewContainer.appendChild(placeholder);
            
            // 隐藏页面范围选项
            if (this.pageRangeOptions) {
                this.pageRangeOptions.classList.add('hidden');
            }
        }
    }
    
    // 打印机管理
    async loadPrinters() {
        try {
            const response = await fetch('/api/printers');
            const data = await response.json();
            
            if (data.success && this.printerSelect) {
                this.printerSelect.innerHTML = '';
                
                if (!data.printers || data.printers.length === 0) {
                    const option = document.createElement('option');
                    option.value = '';
                    option.textContent = '未找到可用打印机';
                    this.printerSelect.appendChild(option);
                } else {
                    data.printers.forEach(printer => {
                        const option = document.createElement('option');
                        option.value = printer.name;
                        option.textContent = printer.name;
                        if (printer.is_default) {
                            option.selected = true;
                        }
                        this.printerSelect.appendChild(option);
                    });
                }
            } else {
                // 处理错误情况
                if (this.printerSelect) {
                    this.printerSelect.innerHTML = '';
                    const option = document.createElement('option');
                    option.value = '';
                    option.textContent = data.error || '加载打印机失败';
                    this.printerSelect.appendChild(option);
                }
            }
        } catch (error) {
            console.error('加载打印机失败:', error);
            if (this.printerSelect) {
                this.printerSelect.innerHTML = '';
                const option = document.createElement('option');
                option.value = '';
                option.textContent = '网络错误，无法加载打印机';
                this.printerSelect.appendChild(option);
            }
        }
    }
    
    // 打印设置
    increaseCopies() {
        if (this.copiesInput) {
            const current = parseInt(this.copiesInput.value) || 1;
            if (current < 99) {
                this.copiesInput.value = current + 1;
            }
        }
    }
    
    decreaseCopies() {
        if (this.copiesInput) {
            const current = parseInt(this.copiesInput.value) || 1;
            if (current > 1) {
                this.copiesInput.value = current - 1;
            }
        }
    }
    
    handlePageRangeTypeChange() {
        const selectedType = document.querySelector('input[name="pageRange"]:checked')?.value;
        
        if (this.pageRangeInputs) {
            if (selectedType === 'range') {
                this.pageRangeInputs.classList.remove('hidden');
            } else {
                this.pageRangeInputs.classList.add('hidden');
            }
        }
    }
    
    // 打印功能
    async startPrint() {
        if (!this.currentFileId) {
            this.showError('请先上传文件');
            return;
        }
        
        // 收集打印设置
        const printSettings = {
            file_id: this.currentFileId,
            printer: this.printerSelect?.value || '',
            paper_size: this.paperSize?.value || 'A4',
            copies: parseInt(this.copiesInput?.value) || 1,
            duplex: this.duplexToggle?.checked || false
        };
        
        // 处理页面范围设置
        const selectedRangeType = document.querySelector('input[name="pageRange"]:checked')?.value;
        if (selectedRangeType === 'range') {
            const startPage = parseInt(this.pageStart?.value);
            const endPage = parseInt(this.pageEnd?.value);
            
            if (!startPage || !endPage || startPage < 1 || endPage < startPage) {
                this.showError('请输入有效的页面范围');
                return;
            }
            
            printSettings.page_ranges = `${startPage}-${endPage}`;
        }
        
        // 验证打印机
        if (!printSettings.printer) {
            this.showError('请选择打印机');
            return;
        }
        
        try {
            // 禁用打印按钮
            if (this.printBtn) {
                this.printBtn.disabled = true;
                this.printBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 正在打印...';
            }
            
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
                this.nextStep(); // 进入状态步骤
                this.startStatusCheck();
            } else {
                throw new Error(result.error || '打印失败');
            }
        } catch (error) {
            this.showError(error.message);
        } finally {
            // 恢复打印按钮
            if (this.printBtn) {
                this.printBtn.disabled = false;
                this.printBtn.innerHTML = '<i class="fas fa-print"></i> 开始打印';
            }
        }
    }
    
    // 状态检查
    async startStatusCheck() {
        if (!this.currentJobId) {
            console.error('currentJobId 为空，无法开始状态检查');
            return;
        }
        
        // 显示处理中状态
        this.updatePrintStatus({
            status: { state: 'processing', message: '正在处理打印任务...' }
        });
        
        this.statusCheckInterval = setInterval(async () => {
            try {
                const response = await fetch(`/api/status/${this.currentJobId}`);
                const result = await response.json();
                
                // 处理实际的 API 响应格式
                if (result.status) {
                    this.updatePrintStatus(result);
                    
                    // 检查状态是否完成或失败
                    const state = result.status.state;
                    if (state === 'completed' || state === 'failed' || state === 'error') {
                        clearInterval(this.statusCheckInterval);
                        this.statusCheckInterval = null;
                    }
                } else {
                }
            } catch (error) {
                // 出错时停止轮询
                clearInterval(this.statusCheckInterval);
                this.statusCheckInterval = null;
            }
        }, 2000);
    }
    
    updatePrintStatus(statusData) {
        if (!this.statusContainer) return;
        
        // 处理实际的 API 响应格式: { status: { state: "completed", message: "..." } }
        const status = statusData.status || statusData;
        const state = status.state || status.status;
        const message = status.message || '';
        
        // 创建状态显示内容
        let statusHTML = '';
        
        switch (state) {
            case 'processing':
            case 'pending':
                statusHTML = `
                    <div class="status-display">
                        <div class="status-icon processing">
                            <i class="fas fa-spinner fa-spin"></i>
                        </div>
                        <div class="status-info">
                            <h3 class="status-title">正在打印</h3>
                            <p class="status-message">${message || '正在处理您的打印任务...'}</p>
                        </div>
                    </div>
                `;
                break;
                
            case 'completed':
                statusHTML = `
                    <div class="status-display">
                        <div class="status-icon success">
                            <i class="fas fa-check-circle"></i>
                        </div>
                        <div class="status-info">
                            <h3 class="status-title">打印完成</h3>
                            <p class="status-message">${message || '您的文档已成功发送到打印机'}</p>
                            <div class="status-details">
                                <div class="detail-item">
                                    <span class="label">完成时间:</span>
                                    <span class="value">${new Date().toLocaleString()}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
                // 显示"打印其他文件"按钮
                if (this.newFileBtn) {
                    this.newFileBtn.style.display = 'inline-flex';
                }
                break;
                
            case 'failed':
            case 'error':
                statusHTML = `
                    <div class="status-display">
                        <div class="status-icon error">
                            <i class="fas fa-exclamation-circle"></i>
                        </div>
                        <div class="status-info">
                            <h3 class="status-title">打印失败</h3>
                            <p class="status-message">${message || '打印过程中出现错误'}</p>
                            <div class="status-actions">
                                <button class="btn btn-primary" onclick="app.goToStep(3)">
                                    <i class="fas fa-redo"></i>
                                    重新打印
                                </button>
                            </div>
                        </div>
                    </div>
                `;
                break;
                
            default:
                statusHTML = `
                    <div class="status-display">
                        <div class="status-icon processing">
                            <i class="fas fa-clock"></i>
                        </div>
                        <div class="status-info">
                            <h3 class="status-title">状态未知</h3>
                            <p class="status-message">${message || '正在获取打印状态...'}</p>
                        </div>
                    </div>
                `;
                break;
        }
        
        this.statusContainer.innerHTML = statusHTML;
    }
    
    // 重置功能
    resetToUpload() {
        // 重置状态
        this.currentFileId = null;
        this.currentJobId = null;
        this.currentStep = 1;
        
        // 清除状态检查
        if (this.statusCheckInterval) {
            clearInterval(this.statusCheckInterval);
            this.statusCheckInterval = null;
        }
        
        // 重置文件输入
        if (this.fileInput) {
            this.fileInput.value = '';
        }
        
        // 隐藏文件信息
        if (this.fileInfoCard) {
            this.fileInfoCard.classList.add('hidden');
        }
        
        // 清空预览
        if (this.previewContainer) {
            this.previewContainer.innerHTML = '';
        }
        
        // 隐藏页面范围选项
        if (this.pageRangeOptions) {
            this.pageRangeOptions.classList.add('hidden');
        }
        
        // 重置打印设置
        if (this.copiesInput) {
            this.copiesInput.value = '1';
        }
        if (this.duplexToggle) {
            this.duplexToggle.checked = false;
        }
        
        // 重置页面范围
        const allPagesRadio = document.querySelector('input[name="pageRange"][value="all"]');
        if (allPagesRadio) {
            allPagesRadio.checked = true;
        }
        if (this.pageRangeInputs) {
            this.pageRangeInputs.classList.add('hidden');
        }
        if (this.pageStart) {
            this.pageStart.value = '';
        }
        if (this.pageEnd) {
            this.pageEnd.value = '';
        }
        
        // 更新导航
        this.updateNavigation();
    }
    
    // 错误处理
    showError(message) {
        if (this.errorMessage) {
            this.errorMessage.textContent = message;
        }
        if (this.errorModal) {
            this.errorModal.classList.remove('hidden');
        }
    }
    
    hideError() {
        if (this.errorModal) {
            this.errorModal.classList.add('hidden');
        }
    }
    
    // 清理功能
    showCleanupModal() {
        if (this.cleanupModal) {
            this.cleanupModal.classList.remove('hidden');
        }
    }
    
    hideCleanupModal() {
        if (this.cleanupModal) {
            this.cleanupModal.classList.add('hidden');
        }
    }
    
    async performCleanup() {
        try {
            // 禁用确认按钮，防止重复点击
            if (this.confirmCleanup) {
                this.confirmCleanup.disabled = true;
                this.confirmCleanup.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 清理中...';
            }
            
            const response = await fetch('/api/cleanup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });
            
            const result = await response.json();
            
            if (response.ok && result.success) {
                // 清理成功
                this.hideCleanupModal();
                
                // 显示成功消息
                this.showSuccessMessage('文件清理完成！所有上传的文件已被删除。');
                
                // 如果当前不在第一步，重置到上传步骤
                if (this.currentStep > 1) {
                    this.resetToUpload();
                }
            } else {
                throw new Error(result.message || '清理失败');
            }
        } catch (error) {
            console.error('清理文件时出错:', error);
            this.showError('清理文件失败: ' + error.message);
        } finally {
            // 恢复按钮状态
            if (this.confirmCleanup) {
                this.confirmCleanup.disabled = false;
                this.confirmCleanup.innerHTML = '<i class="fas fa-trash-alt"></i> 确认清理';
            }
            this.hideCleanupModal();
        }
    }
    
    showSuccessMessage(message) {
        // 创建成功提示元素
        const successDiv = document.createElement('div');
        successDiv.className = 'success-toast';
        successDiv.innerHTML = `
            <div class="success-content">
                <i class="fas fa-check-circle"></i>
                <span>${message}</span>
            </div>
        `;
        
        // 添加到页面
        document.body.appendChild(successDiv);
        
        // 显示动画
        setTimeout(() => {
            successDiv.classList.add('show');
        }, 100);
        
        // 3秒后自动移除
        setTimeout(() => {
            successDiv.classList.remove('show');
            setTimeout(() => {
                if (successDiv.parentNode) {
                    successDiv.parentNode.removeChild(successDiv);
                }
            }, 300);
        }, 3000);
    }
    
    // 工具函数
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}

// 全局函数（用于HTML onclick事件）
function nextStep() {
    if (window.app) {
        window.app.nextStep();
    }
}

function prevStep() {
    if (window.app) {
        window.app.prevStep();
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    window.app = new PrintApp();
});