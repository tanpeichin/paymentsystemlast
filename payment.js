// ====== CONFIGURATION ======
const CONFIG = {
    SUCCESS_PAGE: 'https://your-wix-site.com/payment-success',
    FAIL_PAGE: 'https://your-wix-site.com/payment-fail',
    STORE_NAME: '404WEAR'
};

// ====== MAIN PAYMENT CLASS ======
class PaymentSystem {
    constructor() {
        this.orderData = null;
        this.initialize();
    }

    // 初始化支付系统
    initialize() {
        console.log('🟢 Payment System Initializing...');
        
        // 1. 从URL获取订单数据
        this.loadOrderFromURL();
        
        // 2. 设置事件监听器
        this.setupEventListeners();
        
        // 3. 初始化表单验证
        this.setupFormValidation();
        
        console.log('✅ Payment System Ready');
    }

    // 从URL参数加载订单数据
    loadOrderFromURL() {
        try {
            const urlParams = new URLSearchParams(window.location.search);
            const orderParam = urlParams.get('order');
            
            if (!orderParam) {
                throw new Error('No order data found in URL');
            }
            
            this.orderData = JSON.parse(decodeURIComponent(orderParam));
            console.log('📋 Order Data Loaded:', this.orderData);
            
            // 显示订单信息
            this.displayOrderSummary();
            
        } catch (error) {
            console.error('❌ Error loading order:', error);
            this.showError('无法加载订单信息，请返回购物车重试。');
            
            // 使用测试数据
            this.orderData = this.getTestData();
            this.displayOrderSummary();
        }
    }

    // 测试数据（备用）
    getTestData() {
        return {
            orderId: 'TEST-' + Date.now(),
            store: CONFIG.STORE_NAME,
            items: [
                { name: "Cross Me", quantity: 1, price: 54.00 }
            ],
            subtotal: 54.00,
            total: 54.00,
            currency: "MYR",
            date: new Date().toLocaleString()
        };
    }

    // 显示订单摘要
    displayOrderSummary() {
        if (!this.orderData) return;

        // 1. 显示商品
        const itemsContainer = document.getElementById('orderItems');
        itemsContainer.innerHTML = '';

        this.orderData.items.forEach((item, index) => {
            const itemTotal = (item.price * item.quantity).toFixed(2);
            const itemElement = document.createElement('div');
            itemElement.className = 'order-item';
            itemElement.innerHTML = `
                <div class="item-info">
                    <h4>${item.name}</h4>
                    <div class="item-meta">SKU: ${item.sku || 'N/A'}</div>
                </div>
                <div class="item-price">
                    <div class="price">MYR ${itemTotal}</div>
                    <div class="quantity">Qty: ${item.quantity}</div>
                </div>
            `;
            itemsContainer.appendChild(itemElement);
        });

        // 2. 显示金额
        document.getElementById('subtotal').textContent = 
            `MYR ${this.orderData.subtotal?.toFixed(2) || '0.00'}`;
        document.getElementById('shipping').textContent = 
            `MYR ${this.orderData.shipping?.toFixed(2) || '0.00'}`;
        document.getElementById('tax').textContent = 
            `MYR ${this.orderData.tax?.toFixed(2) || '0.00'}`;
        document.getElementById('grandTotal').textContent = 
            `MYR ${this.orderData.total?.toFixed(2) || '0.00'}`;

        // 3. 显示支付按钮金额
        document.getElementById('paymentAmount').textContent = 
            `MYR ${this.orderData.total?.toFixed(2) || '0.00'}`;

        // 4. 显示订单信息
        document.getElementById('storeName').textContent = 
            this.orderData.store || CONFIG.STORE_NAME;
        document.getElementById('orderId').textContent = 
            this.orderData.orderId || 'N/A';
        document.getElementById('orderDate').textContent = 
            this.orderData.date || new Date().toLocaleDateString();
    }

    // 设置事件监听器
    setupEventListeners() {
        // 支付表单提交
        document.getElementById('paymentForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.processPayment();
        });

        // 取消按钮
        document.getElementById('cancelBtn').addEventListener('click', () => {
            if (confirm('确定要取消支付吗？')) {
                window.location.href = CONFIG.FAIL_PAGE + '?reason=user_cancelled';
            }
        });

        // 信用卡号格式化
        document.getElementById('cardNumber').addEventListener('input', (e) => {
            e.target.value = this.formatCardNumber(e.target.value);
        });

        // 有效期格式化
        document.getElementById('expiryDate').addEventListener('input', (e) => {
            e.target.value = this.formatExpiryDate(e.target.value);
        });

        // CVV显示切换
        document.getElementById('cvv').addEventListener('focus', (e) => {
            e.target.type = 'text';
        });

        document.getElementById('cvv').addEventListener('blur', (e) => {
            e.target.type = 'password';
        });
    }

    // 表单验证设置
    setupFormValidation() {
        const form = document.getElementById('paymentForm');
        
        form.addEventListener('input', (e) => {
            this.validateField(e.target);
        });
    }

    // 验证单个字段
    validateField(field) {
        const errorElement = field.parentElement.querySelector('.error-message') || 
                           this.createErrorMessageElement(field);
        
        let isValid = true;
        let message = '';

        switch (field.id) {
            case 'email':
                isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value);
                message = isValid ? '' : '请输入有效的邮箱地址';
                break;
                
            case 'phone':
                isValid = /^[\d\s\-\+\(\)]{10,}$/.test(field.value);
                message = isValid ? '' : '请输入有效的电话号码';
                break;
                
            case 'cardNumber':
                const cardNumber = field.value.replace(/\s/g, '');
                isValid = /^\d{16}$/.test(cardNumber);
                message = isValid ? '' : '请输入16位信用卡号';
                break;
                
            case 'expiryDate':
                isValid = /^(0[1-9]|1[0-2])\/\d{2}$/.test(field.value);
                if (isValid) {
                    const [month, year] = field.value.split('/');
                    const expiry = new Date(2000 + parseInt(year), parseInt(month) - 1);
                    isValid = expiry > new Date();
                    message = isValid ? '' : '信用卡已过期';
                } else {
                    message = '格式：MM/YY';
                }
                break;
                
            case 'cvv':
                isValid = /^\d{3,4}$/.test(field.value);
                message = isValid ? '' : 'CVV应为3-4位数字';
                break;
        }

        if (!isValid) {
            field.style.borderColor = '#dc3545';
            errorElement.textContent = message;
        } else {
            field.style.borderColor = '#28a745';
            errorElement.textContent = '';
        }

        return isValid;
    }

    // 创建错误信息元素
    createErrorMessageElement(field) {
        const errorElement = document.createElement('div');
        errorElement.className = 'error-message';
        errorElement.style.color = '#dc3545';
        errorElement.style.fontSize = '13px';
        errorElement.style.marginTop = '5px';
        field.parentElement.appendChild(errorElement);
        return errorElement;
    }

    // 验证整个表单
    validateForm() {
        const fields = document.querySelectorAll('#paymentForm [required]');
        let isValid = true;

        fields.forEach(field => {
            if (!this.validateField(field)) {
                isValid = false;
            }
        });

        return isValid;
    }

    // 处理支付
    async processPayment() {
        console.log('💳 Processing payment...');
        
        // 1. 验证表单
        if (!this.validateForm()) {
            this.showError('请检查并填写所有必填字段');
            return;
        }

        // 2. 获取表单数据
        const formData = this.getFormData();
        console.log('Form Data:', formData);

        // 3. 显示处理中弹窗
        this.showProcessingModal();

        // 4. 模拟API调用（实际项目中替换为真实API）
        try {
            const paymentResult = await this.simulatePaymentAPI(formData);
            
            // 5. 处理结果
            if (paymentResult.success) {
                this.handlePaymentSuccess(paymentResult);
            } else {
                this.handlePaymentFailure(paymentResult);
            }
            
        } catch (error) {
            console.error('Payment error:', error);
            this.handlePaymentFailure({ message: '支付系统错误' });
        }
    }

    // 获取表单数据
    getFormData() {
        const form = document.getElementById('paymentForm');
        const formData = new FormData(form);
        const data = {};
        
        formData.forEach((value, key) => {
            data[key] = value;
        });
        
        return {
            ...data,
            orderId: this.orderData.orderId,
            amount: this.orderData.total,
            currency: this.orderData.currency || 'MYR'
        };
    }

    // 模拟支付API（实际项目中替换为真实API）
    simulatePaymentAPI(formData) {
        return new Promise((resolve) => {
            console.log('📡 Simulating API call...');
            
            setTimeout(() => {
                // 模拟90%成功率
                const isSuccess = Math.random() > 0.1;
                
                if (isSuccess) {
                    resolve({
                        success: true,
                        transactionId: 'TXN_' + Date.now(),
                        authorizationCode: 'AUTH_' + Math.random().toString(36).substr(2, 9).toUpperCase(),
                        timestamp: new Date().toISOString(),
                        message: 'Payment processed successfully'
                    });
                } else {
                    resolve({
                        success: false,
                        errorCode: 'PAYMENT_DECLINED',
                        message: 'Payment was declined by the bank'
                    });
                }
            }, 2000);
        });
    }

    // 处理支付成功
    handlePaymentSuccess(result) {
        console.log('✅ Payment successful:', result);
        
        // 隐藏处理弹窗
        this.hideProcessingModal();
        
        // 显示成功消息
        this.showSuccess('支付成功！正在跳转...');
        
        // 构建成功URL参数
        const successParams = new URLSearchParams({
            orderId: this.orderData.orderId,
            transactionId: result.transactionId,
            amount: this.orderData.total,
            currency: this.orderData.currency || 'MYR',
            timestamp: result.timestamp
        });
        
        // 延迟跳转
        setTimeout(() => {
            window.location.href = CONFIG.SUCCESS_PAGE + '?' + successParams.toString();
        }, 1500);
    }

    // 处理支付失败
    handlePaymentFailure(result) {
        console.error('❌ Payment failed:', result);
        
        // 隐藏处理弹窗
        this.hideProcessingModal();
        
        // 显示错误消息
        this.showError(`支付失败: ${result.message || 'Unknown error'}`);
        
        // 记录失败原因
        const failParams = new URLSearchParams({
            orderId: this.orderData.orderId,
            errorCode: result.errorCode || 'UNKNOWN',
            reason: result.message || 'Payment failed'
        });
        
        // 更新失败按钮
        document.getElementById('submitBtn').innerHTML = `
            <i class="fas fa-exclamation-triangle"></i>
            <span>支付失败 - 重试</span>
            <span>MYR ${this.orderData.total?.toFixed(2)}</span>
        `;
        
        // 3秒后允许重试
        setTimeout(() => {
            document.getElementById('submitBtn').innerHTML = `
                <i class="fas fa-lock"></i>
                <span>重新尝试支付</span>
                <span>MYR ${this.orderData.total?.toFixed(2)}</span>
            `;
        }, 3000);
    }

    // 显示处理中弹窗
    showProcessingModal() {
        document.getElementById('paymentProcessing').style.display = 'flex';
        document.getElementById('submitBtn').disabled = true;
    }

    // 隐藏处理中弹窗
    hideProcessingModal() {
        document.getElementById('paymentProcessing').style.display = 'none';
        document.getElementById('submitBtn').disabled = false;
    }

    // 显示成功消息
    showSuccess(message) {
        this.showMessage(message, 'success');
    }

    // 显示错误消息
    showError(message) {
        this.showMessage(message, 'error');
    }

    // 显示通用消息
    showMessage(message, type) {
        // 移除现有消息
        const existingMessage = document.querySelector('.message');
        if (existingMessage) {
            existingMessage.remove();
        }
        
        // 创建新消息
        const messageElement = document.createElement('div');
        messageElement.className = `message ${type}`;
        messageElement.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
            <span>${message}</span>
        `;
        
        // 添加到表单顶部
        const form = document.getElementById('paymentForm');
        form.parentElement.insertBefore(messageElement, form);
        
        // 自动消失
        if (type === 'success') {
            setTimeout(() => {
                messageElement.remove();
            }, 3000);
        }
    }

    // 格式化信用卡号
    formatCardNumber(value) {
        const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
        const matches = v.match(/\d{4,16}/g);
        const match = matches && matches[0] || '';
        const parts = [];
        
        for (let i = 0, len = match.length; i < len; i += 4) {
            parts.push(match.substring(i, i + 4));
        }
        
        if (parts.length) {
            return parts.join(' ');
        } else {
            return value;
        }
    }

    // 格式化有效期
    formatExpiryDate(value) {
        let v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
        
        if (v.length >= 2) {
            v = v.substring(0, 2) + '/' + v.substring(2, 4);
        }
        
        return v;
    }
}

// ====== UTILITY FUNCTIONS ======

// 显示/隐藏元素
function toggleElement(id, show) {
    const element = document.getElementById(id);
    if (element) {
        element.style.display = show ? 'block' : 'none';
    }
}

// 设置按钮状态
function setButtonState(buttonId, enabled, text) {
    const button = document.getElementById(buttonId);
    if (button) {
        button.disabled = !enabled;
        if (text) {
            button.innerHTML = text;
        }
    }
}

// ====== INITIALIZATION ======

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    // 创建支付系统实例
    window.paymentSystem = new PaymentSystem();
    
    // 添加CSS动画
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.5s ease';
    
    setTimeout(() => {
        document.body.style.opacity = '1';
    }, 100);
    
    console.log('🚀 Payment system fully loaded and ready');
});

// ====== WIX INTEGRATION HELPERS ======

// 模拟Wix数据（如果URL没有数据）
function simulateWixData() {
    return {
        orderId: 'WIX-ORD-' + Date.now(),
        store: CONFIG.STORE_NAME,
        items: [
            {
                name: "Cross Me - Black Edition",
                quantity: 1,
                price: 54.00,
                sku: "404-CROSS-BLK"
            }
        ],
        subtotal: 54.00,
        shipping: 0.00,
        tax: 0.00,
        total: 54.00,
        currency: "MYR",
        date: new Date().toLocaleString()
    };
}

// 测试链接生成器（用于Wix）
function generateWixTestLink() {
    const testData = simulateWixData();
    const encoded = encodeURIComponent(JSON.stringify(testData));
    return `https://your-payment-page.com/?order=${encoded}`;
}