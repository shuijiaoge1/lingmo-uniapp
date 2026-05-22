<template>
  <Layout>
    <view class="page">
      <view class="page-header">
        <text class="page-title">🎭 创作人设</text>
        <text class="page-desc">设置人设后，AI 会按照你的人设风格生成内容</text>
      </view>

      <!-- Message -->
      <view v-if="msg" :class="['msg-banner', msgType === 'error' ? 'msg-error' : 'msg-success']">
        <text>{{ msg }}</text>
      </view>

      <!-- Persona creation form -->
      <view class="card">
        <text class="card-title">{{ editing ? '编辑人设' : '新建人设' }}</text>
        <view class="field">
          <text class="field-label">名称</text>
          <input v-model="form.name" class="input-field" placeholder="如：护肤博主小美" />
        </view>
        <view class="field">
          <text class="field-label">描述</text>
          <textarea v-model="form.description" class="input-field textarea" placeholder="描述你的账号定位、目标受众..." />
        </view>
        <view class="field">
          <text class="field-label">语气风格</text>
          <view class="chip-row">
            <text
              v-for="t in tones"
              :key="t"
              :class="['chip', form.tone === t ? 'chip-active' : '']"
              @tap="form.tone = t"
            >{{ t }}</text>
          </view>
        </view>
        <view class="field">
          <text class="field-label">关键词（逗号分隔）</text>
          <input v-model="form.keywords" class="input-field" placeholder="如：平价,学生党,真实测评" />
        </view>
        <view class="form-actions">
          <button v-if="editing" class="btn-cancel" @tap="cancelEdit">取消</button>
          <button class="btn-submit" @tap="handleSave">{{ editing ? '更新' : '创建' }}</button>
        </view>
      </view>

      <!-- Persona list -->
      <view v-if="personas.length" class="persona-list">
        <view
          v-for="p in personas"
          :key="p.id"
          :class="['persona-card', p.is_active ? 'persona-active' : '']"
        >
          <view class="persona-top">
            <view>
              <text class="persona-name">{{ p.name }}</text>
              <text v-if="p.is_active" class="active-badge">当前使用</text>
            </view>
            <view class="persona-actions">
              <text class="p-action" @tap="handleActivate(p.id)">启用</text>
              <text class="p-action" @tap="startLearn(p.id)">学风格</text>
              <text class="p-action" @tap="startEdit(p)">编辑</text>
              <text class="p-action p-delete" @tap="handleDelete(p.id)">删除</text>
            </view>
          </view>
          <text class="persona-desc">{{ p.description }}</text>
          <view class="persona-meta">
            <text class="meta-chip">{{ p.tone }}</text>
            <text v-if="p.keywords" class="meta-chip">{{ p.keywords }}</text>
          </view>
        </view>
      </view>
      <view v-else class="empty-state">
        <text class="empty-text">还没有创作人设，创建一个吧</text>
      </view>

      <!-- Style learning panel -->
      <view v-if="learnTarget" class="card">
        <text class="card-title">📖 学习写作风格</text>
        <text class="card-desc">粘贴 3-5 篇你的代表笔记，AI 提取你的写作风格特征</text>
        <view class="field">
          <textarea v-model="learnSamples" class="input-field textarea-lg" placeholder="每篇用 --- 分隔，粘贴 3-5 篇..." />
        </view>
        <button
          :class="['btn-submit', (learnLoading || !learnSamples.trim()) ? 'btn-disabled' : '']"
          :disabled="learnLoading || !learnSamples.trim()"
          @tap="handleLearn"
        >
          {{ learnLoading ? '分析中...' : '分析风格' }}
        </button>
        <view v-if="learnResult" class="learn-result">
          <text class="learn-text">{{ learnResult }}</text>
        </view>
      </view>
    </view>
  </Layout>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useAuthStore } from '../../stores/auth';
import { api } from '../../api/endpoints';
import Layout from '../../components/layout/Layout.vue';

const authStore = useAuthStore();

const personas = ref([]);
const editing = ref(null);
const form = ref({ name: '', description: '', tone: '亲切自然', keywords: '' });
const msg = ref('');
const msgType = ref('success');
const learnTarget = ref(null);
const learnSamples = ref('');
const learnLoading = ref(false);
const learnResult = ref('');

const tones = ['亲切自然', '专业权威', '幽默活泼', '温暖治愈', '干练简洁', '文艺清新'];

onMounted(async () => {
  try {
    const d = await api.getPersonas();
    personas.value = d.items || [];
  } catch (err) {
    showMsg(err.message, 'error');
  }
});

function showMsg(text, type = 'success') {
  msg.value = text;
  msgType.value = type;
  setTimeout(() => { msg.value = ''; }, 3000);
}

function resetForm() {
  form.value = { name: '', description: '', tone: '亲切自然', keywords: '' };
  editing.value = null;
}

function cancelEdit() { resetForm(); }

function startEdit(p) {
  editing.value = p.id;
  form.value = { name: p.name, description: p.description, tone: p.tone, keywords: p.keywords || '' };
}

async function handleSave() {
  if (!form.value.name.trim()) return showMsg('请输入人设名称', 'error');
  try {
    if (editing.value) {
      const d = await api.updatePersona(editing.value, form.value);
      const idx = personas.value.findIndex(p => p.id === editing.value);
      if (idx >= 0) personas.value[idx] = d.persona || d;
    } else {
      const d = await api.createPersona(form.value);
      const p = d.persona || d;
      personas.value.push(p);
    }
    showMsg(editing.value ? '已更新' : '已创建');
    resetForm();
  } catch (err) { showMsg(err.message, 'error'); }
}

async function handleActivate(id) {
  try {
    await api.activatePersona(id);
    personas.value.forEach(p => { p.is_active = p.id === id; });
    authStore.setUser({ ...authStore.user, personaName: personas.value.find(p => p.id === id)?.name });
    showMsg('已切换人设');
  } catch (err) { showMsg(err.message, 'error'); }
}

async function handleDelete(id) {
  try {
    await api.deletePersona(id);
    personas.value = personas.value.filter(p => p.id !== id);
    showMsg('已删除');
  } catch (err) { showMsg(err.message, 'error'); }
}

function startLearn(id) {
  learnTarget.value = id;
  learnSamples.value = '';
  learnResult.value = '';
}

async function handleLearn() {
  if (!learnSamples.value.trim()) return;
  learnLoading.value = true;
  try {
    const d = await api.learnStyle(learnTarget.value, { samples: learnSamples.value });
    learnResult.value = d.content || d.result || '';
  } catch (err) { showMsg(err.message, 'error'); }
  finally { learnLoading.value = false; }
}
</script>

<style scoped>
.page { padding: 24rpx 32rpx; }
.page-header { margin-bottom: 32rpx; }
.page-title { font-size: 36rpx; font-weight: 700; display: block; }
.page-desc { font-size: 24rpx; color: #6b7280; display: block; margin-top: 8rpx; }

.msg-banner { padding: 16rpx 24rpx; border-radius: 12rpx; font-size: 24rpx; margin-bottom: 24rpx; }
.msg-error { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
.msg-success { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }

.card { background: #fff; border-radius: 24rpx; padding: 32rpx; margin-bottom: 24rpx; border: 1px solid #f3f4f6; }
.card-title { font-size: 28rpx; font-weight: 600; display: block; margin-bottom: 4rpx; }
.card-desc { font-size: 22rpx; color: #9ca3af; display: block; margin-bottom: 24rpx; }

.field { margin-bottom: 20rpx; }
.field-label { font-size: 24rpx; color: #6b7280; display: block; margin-bottom: 8rpx; }
.input-field { width: 100%; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12rpx; padding: 20rpx 24rpx; font-size: 26rpx; box-sizing: border-box; }
.textarea { height: 160rpx; resize: none; }
.textarea-lg { height: 320rpx; resize: none; }

.chip-row { display: flex; flex-wrap: wrap; gap: 12rpx; }
.chip { font-size: 24rpx; padding: 12rpx 24rpx; border-radius: 9999rpx; background: #f3f4f6; color: #6b7280; }
.chip-active { background: #FF2442; color: #fff; }

.form-actions { display: flex; gap: 12rpx; margin-top: 24rpx; }
.btn-cancel { flex: 1; background: #f3f4f6; color: #6b7280; font-size: 26rpx; padding: 20rpx; border-radius: 16rpx; border: none; }
.btn-submit { flex: 1; background: #FF2442; color: #fff; font-size: 26rpx; padding: 20rpx; border-radius: 16rpx; border: none; }
.btn-disabled { opacity: 0.5; }

.persona-list { display: flex; flex-direction: column; gap: 16rpx; }
.persona-card { background: #fff; border: 1px solid #f3f4f6; border-radius: 24rpx; padding: 32rpx; }
.persona-active { border-color: #FF2442; border-width: 2rpx; }
.persona-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12rpx; }
.persona-name { font-size: 28rpx; font-weight: 600; }
.active-badge { font-size: 18rpx; background: #FF2442; color: #fff; padding: 4rpx 12rpx; border-radius: 8rpx; margin-left: 12rpx; }
.persona-actions { display: flex; gap: 16rpx; }
.p-action { font-size: 22rpx; color: #FF2442; }
.p-delete { color: #ef4444; }
.persona-desc { font-size: 24rpx; color: #6b7280; display: block; margin-bottom: 12rpx; }
.persona-meta { display: flex; flex-wrap: wrap; gap: 8rpx; }
.meta-chip { font-size: 20rpx; background: #f3f4f6; color: #6b7280; padding: 6rpx 16rpx; border-radius: 8rpx; }

.learn-result { margin-top: 24rpx; background: #f9fafb; border-radius: 12rpx; padding: 24rpx; }
.learn-text { font-size: 24rpx; color: #374151; white-space: pre-wrap; }

.empty-state { text-align: center; padding: 128rpx 0; }
.empty-text { font-size: 24rpx; color: #9ca3af; }
</style>
