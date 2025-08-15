// 高级动画效果库 - 模拟原项目中的复杂动效

// ===== 涟漪点击效果 =====
class RippleEffect {
    constructor() {
        this.init();
    }
    
    init() {
        // 给所有带有 ripple 类的元素添加涟漪效果
        document.addEventListener('click', (e) => {
            const element = e.target.closest('.ripple, .btn-primary, .btn-secondary, .btn-professional');
            if (element) {
                this.createRipple(element, e);
            }
        });
    }
    
    createRipple(element, event) {
        // 确保元素有相对定位
        if (getComputedStyle(element).position === 'static') {
            element.style.position = 'relative';
        }
        element.style.overflow = 'hidden';
        
        const rect = element.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = event.clientX - rect.left - size / 2;
        const y = event.clientY - rect.top - size / 2;
        
        const ripple = document.createElement('span');
        ripple.className = 'ripple-effect';
        ripple.style.cssText = `
            position: absolute;
            border-radius: 50%;
            background-color: currentColor;
            opacity: 0.2;
            pointer-events: none;
            width: ${size}px;
            height: ${size}px;
            left: ${x}px;
            top: ${y}px;
            transform: scale(0);
            animation: ripple-animation 600ms linear;
        `;
        
        element.appendChild(ripple);
        
        // 动画结束后移除元素
        ripple.addEventListener('animationend', () => {
            ripple.remove();
        });
    }
}

// ===== 元素进入视口动画 =====
class ScrollReveal {
    constructor() {
        this.observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };
        this.init();
    }
    
    init() {
        this.observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    this.animateElement(entry.target);
                    this.observer.unobserve(entry.target);
                }
            });
        }, this.observerOptions);
        
        // 观察所有带有动画类的元素
        this.observeElements();
    }
    
    observeElements() {
        const selectors = [
            '.animate-fade-in-up',
            '.animate-scale-in',
            '.scroll-reveal',
            '.card-hover',
            '[data-animate]'
        ];
        
        selectors.forEach(selector => {
            document.querySelectorAll(selector).forEach(el => {
                // 初始状态
                el.style.opacity = '0';
                el.style.transform = 'translateY(30px)';
                this.observer.observe(el);
            });
        });
    }
    
    animateElement(element) {
        const animationType = element.dataset.animate || 'fade-in-up';
        const delay = element.dataset.delay || 0;
        
        setTimeout(() => {
            element.style.transition = 'all 0.6s ease-out';
            element.style.opacity = '1';
            
            switch (animationType) {
                case 'fade-in-up':
                    element.style.transform = 'translateY(0)';
                    break;
                case 'scale-in':
                    element.style.transform = 'scale(1)';
                    break;
                case 'slide-in-left':
                    element.style.transform = 'translateX(0)';
                    break;
                case 'slide-in-right':
                    element.style.transform = 'translateX(0)';
                    break;
                default:
                    element.style.transform = 'translateY(0)';
            }
            
            element.classList.add('animated');
        }, delay);
    }
    
    // 手动添加元素观察
    observe(element) {
        this.observer.observe(element);
    }
}

// ===== 粒子背景效果 =====
class ParticleBackground {
    constructor(container, options = {}) {
        this.container = typeof container === 'string' ? document.querySelector(container) : container;
        this.options = {
            particleCount: 50,
            particleColor: 'rgba(99, 102, 241, 0.3)',
            particleSize: 2,
            speed: 0.5,
            ...options
        };
        this.particles = [];
        this.animationId = null;
        
        if (this.container) {
            this.init();
        }
    }
    
    init() {
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 1;
        `;
        
        this.container.style.position = 'relative';
        this.container.appendChild(this.canvas);
        
        this.resize();
        this.createParticles();
        this.animate();
        
        window.addEventListener('resize', () => this.resize());
    }
    
    resize() {
        const rect = this.container.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
    }
    
    createParticles() {
        for (let i = 0; i < this.options.particleCount; i++) {
            this.particles.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                vx: (Math.random() - 0.5) * this.options.speed,
                vy: (Math.random() - 0.5) * this.options.speed,
                size: Math.random() * this.options.particleSize + 1
            });
        }
    }
    
    animate() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.particles.forEach(particle => {
            // 更新位置
            particle.x += particle.vx;
            particle.y += particle.vy;
            
            // 边界检测
            if (particle.x < 0 || particle.x > this.canvas.width) particle.vx *= -1;
            if (particle.y < 0 || particle.y > this.canvas.height) particle.vy *= -1;
            
            // 绘制粒子
            this.ctx.fillStyle = this.options.particleColor;
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            this.ctx.fill();
        });
        
        this.animationId = requestAnimationFrame(() => this.animate());
    }
    
    destroy() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        if (this.canvas && this.canvas.parentNode) {
            this.canvas.parentNode.removeChild(this.canvas);
        }
    }
}

// ===== 数字滚动动画 =====
class CountUp {
    constructor(element, endValue, options = {}) {
        this.element = typeof element === 'string' ? document.querySelector(element) : element;
        this.endValue = endValue;
        this.options = {
            startValue: 0,
            duration: 2000,
            easing: 'easeOutQuart',
            separator: ',',
            decimal: '',
            ...options
        };
    }
    
    start() {
        const startTime = performance.now();
        const { startValue, endValue, duration, easing } = this.options;
        const range = endValue - startValue;
        
        const easingFunctions = {
            linear: t => t,
            easeInQuad: t => t * t,
            easeOutQuad: t => t * (2 - t),
            easeInOutQuad: t => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
            easeOutQuart: t => 1 - Math.pow(1 - t, 4)
        };
        
        const easingFunc = easingFunctions[easing] || easingFunctions.easeOutQuart;
        
        const updateCount = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easedProgress = easingFunc(progress);
            const currentValue = Math.floor(startValue + range * easedProgress);
            
            this.element.textContent = this.formatNumber(currentValue);
            
            if (progress < 1) {
                requestAnimationFrame(updateCount);
            } else {
                this.element.textContent = this.formatNumber(endValue);
                if (this.options.onComplete) {
                    this.options.onComplete();
                }
            }
        };
        
        requestAnimationFrame(updateCount);
    }
    
    formatNumber(num) {
        return num.toLocaleString('zh-CN');
    }
}

// ===== 打字机效果 =====
class Typewriter {
    constructor(element, options = {}) {
        this.element = typeof element === 'string' ? document.querySelector(element) : element;
        this.options = {
            speed: 50,
            deleteSpeed: 30,
            pauseDuration: 1000,
            loop: false,
            cursor: '|',
            ...options
        };
        this.textIndex = 0;
        this.charIndex = 0;
        this.isDeleting = false;
    }
    
    type(texts) {
        this.texts = Array.isArray(texts) ? texts : [texts];
        this.currentText = this.texts[this.textIndex];
        
        if (this.isDeleting) {
            this.currentText = this.currentText.substring(0, this.charIndex - 1);
            this.charIndex--;
        } else {
            this.currentText = this.texts[this.textIndex].substring(0, this.charIndex + 1);
            this.charIndex++;
        }
        
        this.element.innerHTML = this.currentText + (this.options.cursor ? `<span class="typewriter-cursor">${this.options.cursor}</span>` : '');
        
        let delta = this.isDeleting ? this.options.deleteSpeed : this.options.speed;
        
        if (!this.isDeleting && this.charIndex === this.texts[this.textIndex].length) {
            delta = this.options.pauseDuration;
            this.isDeleting = true;
        } else if (this.isDeleting && this.charIndex === 0) {
            this.isDeleting = false;
            this.textIndex = (this.textIndex + 1) % this.texts.length;
            
            if (!this.options.loop && this.textIndex === 0) {
                return;
            }
            
            delta = this.options.speed;
        }
        
        setTimeout(() => this.type(this.texts), delta);
    }
}

// ===== 视差滚动效果 =====
class ParallaxScroll {
    constructor() {
        this.elements = [];
        this.init();
    }
    
    init() {
        this.bindElements();
        this.bindEvents();
    }
    
    bindElements() {
        document.querySelectorAll('[data-parallax]').forEach(el => {
            const speed = parseFloat(el.dataset.parallax) || 0.5;
            this.elements.push({ element: el, speed });
        });
    }
    
    bindEvents() {
        const handleScroll = Utils.throttle(() => {
            this.updateElements();
        }, 16); // 约60fps
        
        window.addEventListener('scroll', handleScroll);
    }
    
    updateElements() {
        const scrollTop = window.pageYOffset;
        
        this.elements.forEach(({ element, speed }) => {
            const rect = element.getBoundingClientRect();
            const elementTop = rect.top + scrollTop;
            const elementHeight = rect.height;
            const windowHeight = window.innerHeight;
            
            // 检查元素是否在视口内
            if (elementTop < scrollTop + windowHeight && elementTop + elementHeight > scrollTop) {
                const yPos = -(scrollTop - elementTop) * speed;
                element.style.transform = `translateY(${yPos}px)`;
            }
        });
    }
}

// ===== 磁性鼠标效果 =====
class MagneticEffect {
    constructor(elements) {
        this.elements = typeof elements === 'string' ? document.querySelectorAll(elements) : elements;
        this.init();
    }
    
    init() {
        this.elements.forEach(element => {
            element.addEventListener('mousemove', (e) => this.handleMouseMove(e, element));
            element.addEventListener('mouseleave', () => this.handleMouseLeave(element));
        });
    }
    
    handleMouseMove(e, element) {
        const rect = element.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        
        const strength = 0.3;
        element.style.transform = `translate(${x * strength}px, ${y * strength}px)`;
    }
    
    handleMouseLeave(element) {
        element.style.transform = 'translate(0px, 0px)';
    }
}

// ===== 全局动画控制器 =====
class AnimationController {
    constructor() {
        this.effects = [];
        this.init();
    }
    
    init() {
        // 初始化基础动画效果
        this.rippleEffect = new RippleEffect();
        this.scrollReveal = new ScrollReveal();
        
        // 如果支持，添加视差滚动
        if (!Device.isMobile()) {
            this.parallaxScroll = new ParallaxScroll();
        }
        
        // 添加磁性效果到特定元素
        const magneticElements = document.querySelectorAll('.magnetic, .btn-primary');
        if (magneticElements.length > 0) {
            this.magneticEffect = new MagneticEffect(magneticElements);
        }
        
        this.addCSSAnimations();
    }
    
    addCSSAnimations() {
        // 添加动态CSS动画
        const style = document.createElement('style');
        style.textContent = `
            @keyframes ripple-animation {
                to {
                    transform: scale(4);
                    opacity: 0;
                }
            }
            
            .typewriter-cursor {
                animation: blink 1s infinite;
            }
            
            @keyframes blink {
                0%, 50% { opacity: 1; }
                51%, 100% { opacity: 0; }
            }
            
            .magnetic {
                transition: transform 0.2s ease-out;
            }
            
            .scroll-reveal {
                opacity: 0;
                transform: translateY(30px);
                transition: all 0.6s ease-out;
            }
            
            .scroll-reveal.animated {
                opacity: 1;
                transform: translateY(0);
            }
        `;
        document.head.appendChild(style);
    }
    
    // 创建数字滚动动画
    createCountUp(element, endValue, options = {}) {
        const countUp = new CountUp(element, endValue, options);
        countUp.start();
        return countUp;
    }
    
    // 创建打字机效果
    createTypewriter(element, texts, options = {}) {
        const typewriter = new Typewriter(element, options);
        typewriter.type(texts);
        return typewriter;
    }
    
    // 创建粒子背景
    createParticleBackground(container, options = {}) {
        return new ParticleBackground(container, options);
    }
    
    // 添加进入动画到新元素
    addScrollReveal(element) {
        this.scrollReveal.observe(element);
    }
}

// 导出到全局
if (typeof window !== 'undefined') {
    window.RippleEffect = RippleEffect;
    window.ScrollReveal = ScrollReveal;
    window.ParticleBackground = ParticleBackground;
    window.CountUp = CountUp;
    window.Typewriter = Typewriter;
    window.ParallaxScroll = ParallaxScroll;
    window.MagneticEffect = MagneticEffect;
    window.AnimationController = AnimationController;
}

// 自动初始化
document.addEventListener('DOMContentLoaded', () => {
    // 创建全局动画控制器
    window.animationController = new AnimationController();
    
    console.log('🎬 动画效果库已加载');
    
    // 自动启动数字滚动动画
    document.querySelectorAll('[data-countup]').forEach(el => {
        const endValue = parseInt(el.dataset.countup);
        const delay = parseInt(el.dataset.delay) || 0;
        
        setTimeout(() => {
            window.animationController.createCountUp(el, endValue);
        }, delay);
    });
    
    // 自动启动打字机效果
    document.querySelectorAll('[data-typewriter]').forEach(el => {
        const texts = el.dataset.typewriter.split('|');
        const speed = parseInt(el.dataset.speed) || 50;
        
        window.animationController.createTypewriter(el, texts, { speed });
    });
});

// ES6 模块导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        RippleEffect,
        ScrollReveal,
        ParticleBackground,
        CountUp,
        Typewriter,
        ParallaxScroll,
        MagneticEffect,
        AnimationController
    };
}