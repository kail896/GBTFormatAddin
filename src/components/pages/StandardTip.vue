<template>
  <div v-if="tip" class="std-tip">
    <span class="std-tip-label">GB/T 9704—2012</span>
    <span class="std-tip-clause">§{{ tip.clause }}</span>
    <span class="std-tip-text">{{ tip.text }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ field: string }>()

// 各填写项对应的 GB/T 9704—2012 要求，用通俗说法给出填写提示
const TIPS: Record<string, { clause: string; text: string }> = {
  issuingAuthority: {
    clause: '7.2.1',
    text: '用机关全称或规范化简称，通常加“文件”二字；居中排布、红色，推荐小标宋体。',
  },
  documentNumber: {
    clause: '7.2.5',
    text: '由机关代字、年份、顺序号组成，如“国发〔2026〕15号”。年份写全并用六角括号〔〕，序号不写“第”、不补 0，末尾加“号”。',
  },
  serialNumber: {
    clause: '7.2.2',
    text: '涉密公文才标注；用 6 位阿拉伯数字，顶格写在版心左上角第一行，如 000001。',
  },
  securityLevel: {
    clause: '7.2.3',
    text: '涉密公文按程度标“绝密／机密／秘密”和保密期限，3 号黑体顶格写，如“机密★1 年”。',
  },
  urgency: {
    clause: '7.2.4',
    text: '只写“特急”或“加急”，3 号黑体顶格。若同时有份号、密级，按份号→密级→紧急程度自上而下排列。',
  },
  signerName: {
    clause: '7.2.6',
    text: '只有上行文（报上级）才填；写成“签发人：姓名”，右空一字，“签发人”三字用仿宋、姓名用楷体。',
  },
  jointOrgs: {
    clause: '7.2.1',
    text: '联合行文时主办机关排列在前，各机关名称上下排布，“文件”二字置于右侧居中。',
  },
  title: {
    clause: '7.3.1',
    text: '一般由发文机关名称＋事由＋文种组成，如“关于开展安全生产检查的通知”。2 号小标宋，红色分隔线下空两行居中，回行排成梯形或菱形。',
  },
  mainRecipients: {
    clause: '7.3.2',
    text: '写主要受理机关的全称、规范化简称或统称；标题下空一行、顶格写，末尾用全角冒号。',
  },
  bodyText: {
    clause: '7.3.3',
    text: '首页必须显示正文；3 号仿宋，每段左空两字、回行顶格。层次依次用“一、”“（一）”“1.”“（1）”，第一层黑体、第二层楷体、三四层仿宋。',
  },
  attachmentDesc: {
    clause: '7.3.4',
    text: '正文下空一行、左空两字写“附件：”，多个附件用“1.”“2.”标注，名称后不加标点，回行与首字对齐。',
  },
  attachNames: {
    clause: '7.3.7',
    text: '附件另面编排，排在版记之前；“附件”二字及顺序号用 3 号黑体顶格，附件标题居中排在第三行。',
  },
  issuingOrg: {
    clause: '7.3.5',
    text: '署发文机关全称或规范化简称；盖章时写在成文日期上方、居中，印章下压署名和日期。',
  },
  date: {
    clause: '7.3.5',
    text: '用阿拉伯数字写全年月日，如“2026年12月16日”；年份写全，月、日不补 0。署会议通过或负责人签发的日期。',
  },
  seal: {
    clause: '7.3.5',
    text: '有发文机关署名一般应盖章，红色印章下压署名和成文日期；有特定发文机关标志的普发性公文、电报可不盖章。',
  },
  notes: {
    clause: '7.3.6',
    text: '如印发传达范围等需要说明的事项；成文日期下一行、左空两字，用圆括号括起。',
  },
  ccList: {
    clause: '7.4.2',
    text: '除主送机关外需知晓公文内容的机关；4 号仿宋，排在版记印发机关上一行，左右各空一字，末尾加句号。',
  },
  publishingOrg: {
    clause: '7.4.3',
    text: '一般为发文机关办公厅（室）；4 号仿宋，版记末条分隔线之上、左空一字。',
  },
  publishDate: {
    clause: '7.4.3',
    text: '用阿拉伯数字写全年月日，右空一字，后加“印发”二字，如“2026年12月16日印发”。',
  },
}

const tip = computed(() => TIPS[props.field])
</script>

<style scoped>
.std-tip {
  margin-top: 4px;
  padding: 6px 9px;
  border-left: 2px solid var(--primary);
  border-radius: 0 4px 4px 0;
  background: var(--bg);
  font-size: 11px;
  line-height: 1.6;
  color: var(--text-secondary);
}
.std-tip-label {
  margin-right: 5px;
  padding: 1px 5px;
  border-radius: 3px;
  background: var(--primary-light);
  color: var(--primary);
  font-weight: 600;
  font-size: 10px;
}
.std-tip-clause { color: var(--primary); font-weight: 600; margin-right: 4px; }
.std-tip-text { color: var(--text-secondary); }
</style>
