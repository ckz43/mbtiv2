// 工具函数库 - 模拟原项目中的VueUse和其他工具函数

// ===== 存储相关 =====
const Storage = {
    // 获取 localStorage 数据，支持 JSON 解析
    get(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (error) {
            console.warn(`读取存储失败: ${key}`, error);
            return defaultValue;
        }
    },
    
    // 设置 localStorage 数据，自动 JSON 序列化
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.warn(`存储失败: ${key}`, error);
            return false;
        }
    },
    
    // 删除存储项
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.warn(`删除存储失败: ${key}`, error);
            return false;
        }
    },
    
    // 清空所有存储
    clear() {
        try {
            localStorage.clear();
            return true;
        } catch (error) {
            console.warn('清空存储失败', error);
            return false;
        }
    }
};

// ===== 设备检测 =====
const Device = {
    // 检测设备类型
    getType() {
        const userAgent = navigator.userAgent;
        if (/tablet|ipad|playbook|silk/i.test(userAgent)) {
            return 'tablet';
        }
        if (/mobile|iphone|ipod|android|blackberry|opera|mini|windows\sce|palm|smartphone|iemobile/i.test(userAgent)) {
            return 'mobile';
        }
        return 'desktop';
    },
    
    // 检测是否为移动设备
    isMobile() {
        return this.getType() === 'mobile';
    },
    
    // 检测是否为平板
    isTablet() {
        return this.getType() === 'tablet';
    },
    
    // 检测是否为桌面设备
    isDesktop() {
        return this.getType() === 'desktop';
    },
    
    // 获取屏幕信息
    getScreenInfo() {
        return {
            width: window.innerWidth,
            height: window.innerHeight,
            devicePixelRatio: window.devicePixelRatio || 1,
            orientation: window.screen.orientation?.type || 'unknown'
        };
    },
    
    // 检测是否支持触摸
    isTouchDevice() {
        return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    }
};

// ===== 动画工具 =====
const Animation = {
    // 数字滚动动画（CountUp效果）
    countUp(element, endValue, duration = 2000, startValue = 0) {
        const start = performance.now();
        const range = endValue - startValue;
        
        function updateCount(currentTime) {
            const elapsed = currentTime - start;
            const progress = Math.min(elapsed / duration, 1);
            
            // 使用缓动函数
            const easeOutQuart = 1 - Math.pow(1 - progress, 4);
            const currentValue = Math.floor(startValue + range * easeOutQuart);
            
            element.textContent = currentValue.toLocaleString();
            
            if (progress < 1) {
                requestAnimationFrame(updateCount);
            } else {
                element.textContent = endValue.toLocaleString();
            }
        }
        
        requestAnimationFrame(updateCount);
    },
    
    // 渐入动画
    fadeIn(element, duration = 300) {
        element.style.opacity = '0';
        element.style.transition = `opacity ${duration}ms ease`;
        
        requestAnimationFrame(() => {
            element.style.opacity = '1';
        });
    },
    
    // 渐出动画
    fadeOut(element, duration = 300) {
        element.style.transition = `opacity ${duration}ms ease`;
        element.style.opacity = '0';
        
        setTimeout(() => {
            element.style.display = 'none';
        }, duration);
    },
    
    // 滑入动画
    slideIn(element, direction = 'up', duration = 300) {
        const transforms = {
            up: 'translateY(20px)',
            down: 'translateY(-20px)',
            left: 'translateX(20px)',
            right: 'translateX(-20px)'
        };
        
        element.style.transform = transforms[direction];
        element.style.opacity = '0';
        element.style.transition = `all ${duration}ms ease`;
        
        requestAnimationFrame(() => {
            element.style.transform = 'translate(0, 0)';
            element.style.opacity = '1';
        });
    },
    
    // 弹跳动画
    bounce(element, duration = 600) {
        element.style.animation = `bounce ${duration}ms ease`;
        
        setTimeout(() => {
            element.style.animation = '';
        }, duration);
    },
    
    // 脉冲动画
    pulse(element, duration = 1000) {
        element.style.animation = `pulse ${duration}ms ease infinite`;
    },
    
    // 停止脉冲动画
    stopPulse(element) {
        element.style.animation = '';
    }
};

// ===== 滚动工具 =====
const Scroll = {
    // 平滑滚动到指定元素
    to(elementOrSelector, offset = 0) {
        const element = typeof elementOrSelector === 'string' 
            ? document.querySelector(elementOrSelector)
            : elementOrSelector;
            
        if (element) {
            const top = element.offsetTop + offset;
            window.scrollTo({
                top: top,
                behavior: 'smooth'
            });
        }
    },
    
    // 滚动到顶部
    toTop() {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    },
    
    // 获取滚动位置
    getPosition() {
        return {
            x: window.pageXOffset || document.documentElement.scrollLeft,
            y: window.pageYOffset || document.documentElement.scrollTop
        };
    },
    
    // 监听滚动事件（节流）
    onScroll(callback, throttleMs = 100) {
        let ticking = false;
        
        function handleScroll() {
            if (!ticking) {
                requestAnimationFrame(() => {
                    callback(this.getPosition());
                    ticking = false;
                });
                ticking = true;
            }
        }
        
        window.addEventListener('scroll', handleScroll);
        
        // 返回取消监听函数
        return () => window.removeEventListener('scroll', handleScroll);
    }
};

// ===== 表单工具 =====
const Form = {
    // 序列化表单数据
    serialize(formElement) {
        const formData = new FormData(formElement);
        const data = {};
        
        for (let [key, value] of formData.entries()) {
            // 处理多选
            if (data[key]) {
                if (Array.isArray(data[key])) {
                    data[key].push(value);
                } else {
                    data[key] = [data[key], value];
                }
            } else {
                data[key] = value;
            }
        }
        
        return data;
    },
    
    // 验证邮箱
    validateEmail(email) {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regex.test(email);
    },
    
    // 验证手机号（中国）
    validatePhone(phone) {
        const regex = /^1[3-9]\d{9}$/;
        return regex.test(phone);
    },
    
    // 清空表单
    clear(formElement) {
        formElement.reset();
    }
};

// ===== DOM 工具 =====
const DOM = {
    // 添加类名
    addClass(element, className) {
        if (element && className) {
            element.classList.add(className);
        }
    },
    
    // 移除类名
    removeClass(element, className) {
        if (element && className) {
            element.classList.remove(className);
        }
    },
    
    // 切换类名
    toggleClass(element, className) {
        if (element && className) {
            element.classList.toggle(className);
        }
    },
    
    // 检查是否有类名
    hasClass(element, className) {
        return element && className && element.classList.contains(className);
    },
    
    // 等待元素出现
    waitForElement(selector, timeout = 5000) {
        return new Promise((resolve, reject) => {
            const element = document.querySelector(selector);
            if (element) {
                resolve(element);
                return;
            }
            
            const observer = new MutationObserver(() => {
                const element = document.querySelector(selector);
                if (element) {
                    observer.disconnect();
                    resolve(element);
                }
            });
            
            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
            
            setTimeout(() => {
                observer.disconnect();
                reject(new Error(`Element ${selector} not found within ${timeout}ms`));
            }, timeout);
        });
    },
    
    // 创建元素
    create(tag, attributes = {}, content = '') {
        const element = document.createElement(tag);
        
        Object.keys(attributes).forEach(key => {
            if (key === 'className') {
                element.className = attributes[key];
            } else if (key === 'innerHTML') {
                element.innerHTML = attributes[key];
            } else {
                element.setAttribute(key, attributes[key]);
            }
        });
        
        if (content) {
            element.textContent = content;
        }
        
        return element;
    }
};

// ===== 日期时间工具 =====
const DateTime = {
    // 格式化日期
    format(date, format = 'YYYY-MM-DD HH:mm:ss') {
        const d = new Date(date);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const hours = String(d.getHours()).padStart(2, '0');
        const minutes = String(d.getMinutes()).padStart(2, '0');
        const seconds = String(d.getSeconds()).padStart(2, '0');
        
        return format
            .replace('YYYY', year)
            .replace('MM', month)
            .replace('DD', day)
            .replace('HH', hours)
            .replace('mm', minutes)
            .replace('ss', seconds);
    },
    
    // 获取相对时间
    relative(date) {
        const now = new Date();
        const target = new Date(date);
        const diff = now - target;
        
        const minute = 60 * 1000;
        const hour = minute * 60;
        const day = hour * 24;
        
        if (diff < minute) {
            return '刚刚';
        } else if (diff < hour) {
            return Math.floor(diff / minute) + '分钟前';
        } else if (diff < day) {
            return Math.floor(diff / hour) + '小时前';
        } else {
            return Math.floor(diff / day) + '天前';
        }
    },
    
    // 倒计时
    countdown(targetDate, callback) {
        function update() {
            const now = new Date().getTime();
            const target = new Date(targetDate).getTime();
            const diff = target - now;
            
            if (diff <= 0) {
                callback({ days: 0, hours: 0, minutes: 0, seconds: 0, finished: true });
                return;
            }
            
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);
            
            callback({ days, hours, minutes, seconds, finished: false });
        }
        
        update();
        const interval = setInterval(update, 1000);
        
        return () => clearInterval(interval);
    }
};

// ===== 网络请求工具 =====
const Http = {
    // GET 请求
    async get(url, options = {}) {
        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                ...options
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('GET request failed:', error);
            throw error;
        }
    },
    
    // POST 请求
    async post(url, data = {}, options = {}) {
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                body: JSON.stringify(data),
                ...options
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('POST request failed:', error);
            throw error;
        }
    }
};

// ===== 通用工具 =====
const Utils = {
    // 防抖函数
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },
    
    // 节流函数
    throttle(func, limit) {
        let inThrottle;
        return function executedFunction(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    },
    
    // 深拷贝
    deepClone(obj) {
        if (obj === null || typeof obj !== 'object') {
            return obj;
        }
        
        if (obj instanceof Date) {
            return new Date(obj.getTime());
        }
        
        if (obj instanceof Array) {
            return obj.map(item => this.deepClone(item));
        }
        
        if (typeof obj === 'object') {
            const clonedObj = {};
            for (let key in obj) {
                if (obj.hasOwnProperty(key)) {
                    clonedObj[key] = this.deepClone(obj[key]);
                }
            }
            return clonedObj;
        }
    },
    
    // 生成随机ID
    generateId(length = 8) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    },
    
    // 格式化数字
    formatNumber(num) {
        return num.toLocaleString();
    },
    
    // 延迟函数
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    },
    
    // 重试函数
    async retry(func, maxRetries = 3, delay = 1000) {
        for (let i = 0; i < maxRetries; i++) {
            try {
                return await func();
            } catch (error) {
                if (i === maxRetries - 1) {
                    throw error;
                }
                await this.delay(delay);
            }
        }
    }
};

// ===== 微信相关工具 =====
const WeChat = {
    // 检测是否在微信环境
    isWeChat() {
        return /MicroMessenger/i.test(navigator.userAgent);
    },
    
    // 获取微信用户信息（从URL参数或存储中）
    getUserInfo() {
        return {
            openid: Storage.get('wechat_openid'),
            unionid: Storage.get('wechat_unionid')
        };
    },
    
    // 保存微信用户信息
    saveUserInfo(openid, unionid) {
        if (openid) Storage.set('wechat_openid', openid);
        if (unionid) Storage.set('wechat_unionid', unionid);
    },
    
    // 从URL参数捕获微信信息
    captureFromUrl() {
        const urlParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.replace('#', ''));
        
        const openid = urlParams.get('openid') || hashParams.get('openid');
        const unionid = urlParams.get('unionid') || hashParams.get('unionid');
        
        if (openid || unionid) {
            this.saveUserInfo(openid, unionid);
            
            // 清理URL参数
            const url = new URL(window.location.href);
            url.searchParams.delete('openid');
            url.searchParams.delete('unionid');
            window.history.replaceState({}, document.title, url.toString());
            
            return { openid, unionid };
        }
        
        return null;
    }
};

// 导出到全局
if (typeof window !== 'undefined') {
    window.Storage = Storage;
    window.Device = Device;
    window.Animation = Animation;
    window.Scroll = Scroll;
    window.Form = Form;
    window.DOM = DOM;
    window.DateTime = DateTime;
    window.Http = Http;
    window.Utils = Utils;
    window.WeChat = WeChat;
    
    // 别名
    window.$ = document.querySelector.bind(document);
    window.$$ = document.querySelectorAll.bind(document);
}

// ES6 模块导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        Storage,
        Device,
        Animation,
        Scroll,
        Form,
        DOM,
        DateTime,
        Http,
        Utils,
        WeChat
    };
}

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    // 自动捕获微信用户信息
    WeChat.captureFromUrl();
    
    // 添加设备类型到body类名
    document.body.classList.add(`device-${Device.getType()}`);
    
    console.log('🚀 工具库已加载');
});
