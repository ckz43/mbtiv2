import { createRouter, createWebHistory } from 'vue-router'
import { useAssessmentStore } from '@/stores/assessment'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'Home',
      component: () => import('../views/Home.vue'),
      meta: {
        title: 'MBTI专业性格测试 - 发现真正的自己'
      }
    },
    {
      path: '/test',
      name: 'Test',
      component: () => import('../views/Test.vue'),
      meta: {
        title: '开始测试 - MBTI性格测评'
      }
    },
    {
      path: '/generating',
      name: 'Generating',
      component: () => import('../views/Generating.vue'),
      meta: {
        title: '生成报告中 - MBTI性格分析'
      }
    },
    {
      path: '/result',
      name: 'Result',
      component: () => import('../views/Result.vue'),
      meta: {
        title: '测试结果 - MBTI性格分析'
      }
    },
    {
      path: '/report',
      name: 'Report',
      component: () => import('../views/Report.vue'),
      meta: {
        title: '详细报告 - MBTI深度解析'
      }
    }
  ],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    } else {
      return { top: 0 }
    }
  }
})

// 路由守卫 - 访问控制与标题
router.beforeEach((to, _from, next) => {
  if (to.meta?.title) {
    document.title = to.meta.title as string
  }
  
  // 这里暂时注释掉访问控制，因为其他页面还没有创建
  // const store = useAssessmentStore()
  // const protectedRoutes = ['Generating', 'Result', 'Report'] as const
  // if (protectedRoutes.includes(to.name as any)) {
  //   if (!store.finished) {
  //     return next({ name: 'Home' })
  //   }
  // }
  // if (to.name === 'Report') {
  //   if (!store.paid) {
  //     return next({ name: 'Home' })
  //   }
  // }
  
  next()
})

export default router