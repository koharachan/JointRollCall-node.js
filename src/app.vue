<template>
  <div class="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-6 max-w-md w-full text-center">
    <h1 class="text-2xl font-bold text-gray-800 mb-6">🎯 随机点名器</h1>

    <!-- 性别切换按钮（美观版） -->
    <div class="mb-6 flex justify-center gap-2">
      <button
        @click="genderFilter = 'all'"
        :class="[
          'h-10 px-4 rounded-lg font-bold transition-all duration-200',
          genderFilter === 'all'
            ? 'bg-indigo-600 text-white shadow-md'
            : 'bg-gray-100 text-gray-700 hover:bg-gray-200 active:scale-95'
        ]"
      >
        全部
      </button>
      <button
        @click="genderFilter = 'female'"
        :class="[
          'h-10 px-4 rounded-lg font-bold transition-all duration-200',
          genderFilter === 'female'
            ? 'bg-pink-500 text-white shadow-md'
            : 'bg-gray-100 text-gray-700 hover:bg-gray-200 active:scale-95'
        ]"
      >
        女生
      </button>
      <button
        @click="genderFilter = 'male'"
        :class="[
          'h-10 px-4 rounded-lg font-bold transition-all duration-200',
          genderFilter === 'male'
            ? 'bg-blue-500 text-white shadow-md'
            : 'bg-gray-100 text-gray-700 hover:bg-gray-200 active:scale-95'
        ]"
      >
        男生
      </button>
    </div>

    <div v-if="loading" class="py-4">
      <p class="text-gray-600">正在加载名单...</p>
    </div>

    <div v-else-if="error" class="py-4">
      <p class="text-red-500">{{ error }}</p>
    </div>

    <div v-else>
      <!-- 抽取结果显示区 -->
      <div v-if="selectedName" class="mb-8"> <!-- mb-6 → mb-8 -->
      <div class="text-5xl font-bold text-indigo-600 animate-pulse"> <!-- text-4xl → text-5xl -->
        {{ selectedName }}
      </div>
    </div>
    
    <!-- 操作按钮放大 -->
    <button
      @click="pickRandom"
      :disabled="isPicking || weightedList.length === 0"
      class="px-8 py-4 text-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-semibold rounded-full transition-all transform hover:scale-105 active:scale-95 duration-200 shadow-lg"
    > <!-- px-6 → px-8，py-3 → py-4，增加text-lg -->
      {{ isPicking ? '抽取中...' : '开始点名' }}
    </button>

      <!-- 提示信息 -->
      <p v-if="weightedList.length === 0" class="mt-4 text-sm text-red-500">
        ⚠️ 当前无可抽取人员！
      </p>
      <p v-else class="mt-4 text-sm text-gray-500">
        共 {{ weightedList.length }} 人可被抽取
      </p>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue';

export default {
  name: 'RandomNamePicker', // 更语义化的组件名
  setup() {
    // 状态管理
    const loading = ref(true);
    const error = ref('');
    const fullList = ref({});
    // 修正拼写错误：dowm → down
    const otherConfig = ref({ up: [], down: [], remove: [] });
    const selectedName = ref('');
    const isPicking = ref(false);
    const genderFilter = ref('all'); // 默认筛选全部性别

    // 配置项：固定抽取二班的人员
    const TARGET_CLASS = 'class2';

    // 计算属性：根据筛选条件和权重生成可抽取列表
    const weightedList = computed(() => {
      const classData = fullList.value[TARGET_CLASS] || {};
      let names = [];

      // 根据性别筛选
      if (genderFilter.value === 'all') {
        names = [...(classData.female || []), ...(classData.male || [])];
      } else if (genderFilter.value === 'female') {
        names = classData.female || [];
      } else if (genderFilter.value === 'male') {
        names = classData.male || [];
      }

      // 转换为Set提升查找效率
      const upSet = new Set(otherConfig.value.up || []);
      const downSet = new Set(otherConfig.value.down || []);
      const removeSet = new Set(otherConfig.value.remove || []);

      // 过滤已移除人员，并计算权重
      return names
        .filter(name => !removeSet.has(name))
        .map(name => {
          let weight = 1;
          if (upSet.has(name)) weight *= 2; // 权重提升
          if (downSet.has(name)) weight = Math.max(0.5, weight / 2); // 权重降低（最低0.5）
          return { name, weight };
        });
    });

    // 加权随机选择函数
    function weightedRandom(items) {
      if (items.length === 0) return '';
      const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
      let random = Math.random() * totalWeight;
      for (const item of items) {
        random -= item.weight;
        if (random <= 0) return item.name;
      }
      return items[0].name; // 兜底
    }

    // 加载配置数据
    async function loadConfig() {
      try {
        const res = await fetch('/api/config');
        if (!res.ok) throw new Error('网络响应失败');
        const data = await res.json();
        fullList.value = data.list || {};
        otherConfig.value = data.other || {};
        loading.value = false;
      } catch (err) {
        console.error('加载配置失败：', err);
        error.value = '❌ 无法加载名单，请检查网络或配置';
        loading.value = false;
      }
    }

    // 随机点名核心逻辑
    function pickRandom() {
      // 防重复点击和无数据时点击
      if (weightedList.value.length === 0 || isPicking.value) return;

      isPicking.value = true;
      selectedName.value = '';

      // 模拟滚动效果
      let count = 0;
      const interval = setInterval(() => {
        const randomIdx = Math.floor(Math.random() * weightedList.value.length);
        selectedName.value = weightedList.value[randomIdx]?.name || '';
        count++;
        // 滚动15次后停止，显示最终结果
        if (count > 15) {
          clearInterval(interval);
          selectedName.value = weightedRandom(weightedList.value);
          isPicking.value = false;
        }
      }, 100);
    }

    // 组件挂载时加载配置
    onMounted(() => {
      loadConfig();
    });

    // 暴露给模板的变量和方法
    return {
      loading,
      error,
      selectedName,
      isPicking,
      genderFilter,
      weightedList,
      pickRandom,
    };
  },
};
</script>