// 中英关键词对照词典 + 热门搜索词
// 用于：输入中文时提示对应英文检索词（OpenAlex/arXiv 等以英文为主）

export const TRANSLATIONS = [
  { zh: '图神经网络', en: 'graph neural network' },
  { zh: '机器学习', en: 'machine learning' },
  { zh: '深度学习', en: 'deep learning' },
  { zh: '大语言模型', en: 'large language model' },
  { zh: '强化学习', en: 'reinforcement learning' },
  { zh: '自然语言处理', en: 'natural language processing' },
  { zh: '计算机视觉', en: 'computer vision' },
  { zh: '推荐系统', en: 'recommender system' },
  { zh: '数据挖掘', en: 'data mining' },
  { zh: '注意力机制', en: 'attention mechanism' },
  { zh: '扩散模型', en: 'diffusion model' },
  { zh: '联邦学习', en: 'federated learning' },
  { zh: '迁移学习', en: 'transfer learning' },
  { zh: '边缘计算', en: 'edge computing' },
  { zh: '量子计算', en: 'quantum computing' },
  { zh: '知识图谱', en: 'knowledge graph' },
  { zh: '目标检测', en: 'object detection' },
  { zh: '图像分割', en: 'image segmentation' },
  { zh: '医学图像', en: 'medical image' },
  { zh: '生物信息学', en: 'bioinformatics' },
  { zh: '基因编辑', en: 'gene editing' },
  { zh: '蛋白质结构', en: 'protein structure' },
  { zh: '药物发现', en: 'drug discovery' },
  { zh: '临床试验', en: 'clinical trial' },
  { zh: '电池', en: 'lithium battery' },
  { zh: '光伏', en: 'photovoltaic' },
  { zh: '催化剂', en: 'catalyst' },
  { zh: '材料科学', en: 'materials science' },
  { zh: '压缩感知', en: 'compressed sensing' },
  { zh: '自动驾驶', en: 'autonomous driving' },
  { zh: '机器人', en: 'robotics' },
  { zh: '语音识别', en: 'speech recognition' },
  { zh: '情感分析', en: 'sentiment analysis' },
  { zh: '文本生成', en: 'text generation' },
  { zh: '少样本学习', en: 'few-shot learning' },
  { zh: '对抗样本', en: 'adversarial examples' },
  { zh: '隐私保护', en: 'privacy protection' },
  { zh: '分布式系统', en: 'distributed system' },
  { zh: '操作系统', en: 'operating system' },
  { zh: '编译器', en: 'compiler' },
  { zh: '密码学', en: 'cryptography' },
  { zh: '区块链', en: 'blockchain' },
  { zh: '微积分', en: 'calculus' },
  { zh: '拓扑学', en: 'topology' },
  { zh: '偏微分方程', en: 'partial differential equation' },
];

/** 中文包含命中：输入含词典里的中文词时，返回对应英文建议列表 */
export function suggestEnglish(query) {
  const q = (query || '').trim();
  if (!/[\u4e00-\u9fa5]/.test(q)) return [];
  return TRANSLATIONS.filter((t) => q.includes(t.zh)).map((t) => t.en);
}

/** 热门搜索词（空状态展示） */
export const HOT_KEYWORDS = [
  'large language model',
  'graph neural network',
  'diffusion model',
  'quantum computing',
  'CRISPR',
  'reinforcement learning',
  'federated learning',
  'knowledge graph',
];
