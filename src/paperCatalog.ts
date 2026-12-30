// Curated library of landmark AI systems, alignment, and agent papers shared by the page,
// the browser ToolSource, and the local Streamable HTTP MCP server.

export type PaperTopic = 'architecture' | 'adaptation' | 'reasoning' | 'retrieval-tools';

export type ReadingPriority = 'must-read' | 'skim' | 'reference';

export interface Paper {
  id: string;
  title: string;
  authors: string;
  year: number;
  venue: string;
  arxivId: string;
  url: string;
  topic: PaperTopic;
  method: string;
  summary: string;
  keyResult: string;
  computeProfile: string;
  limitations: string;
  tags: string[];
}

export interface ReadingNote {
  paperId: string;
  title: string;
  priority: ReadingPriority;
  note: string;
  savedAt: string;
}

export const TOPIC_LABELS: Record<PaperTopic, string> = {
  architecture: 'Architecture & Serving',
  adaptation: 'Adaptation & Alignment',
  reasoning: 'Reasoning & Decoding',
  'retrieval-tools': 'Retrieval & Tool Use',
};

export const PRIORITY_LABELS: Record<ReadingPriority, string> = {
  'must-read': 'Must read',
  skim: 'Skim',
  reference: 'Reference',
};

export const PRIORITIES: readonly ReadingPriority[] = ['must-read', 'skim', 'reference'];

export const PAPERS: readonly Paper[] = [
  {
    id: 'attention-2017',
    title: 'Attention Is All You Need',
    authors: 'Vaswani, Shazeer, Parmar, Uszkoreit, Jones, Gomez, Kaiser, Polosukhin',
    year: 2017,
    venue: 'NeurIPS 2017',
    arxivId: '1706.03762',
    url: 'https://arxiv.org/abs/1706.03762',
    topic: 'architecture',
    method: 'Multi-head scaled dot-product self-attention replacing recurrence and convolution.',
    summary: 'Introduces the Transformer encoder-decoder architecture with parallel token mixing and positional encodings.',
    keyResult: '28.4 BLEU on WMT 2014 English-to-German in 3.5 days on 8 P100 GPUs.',
    computeProfile: 'O(N^2) attention compute and memory in sequence length; highly parallel across tokens.',
    limitations: 'Quadratic attention cost in long contexts and fixed positional extrapolation in the original sinusoidal form.',
    tags: ['transformer', 'self-attention', 'sequence modeling', 'foundation'],
  },
  {
    id: 'rag-2020',
    title: 'Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks',
    authors: 'Lewis, Perez, Piktus, Petroni, Karpukhin, Goyal, Kuttler, Lewis, Yih, Rocktaschel, Riedel, Kiela',
    year: 2020,
    venue: 'NeurIPS 2020',
    arxivId: '2005.11401',
    url: 'https://arxiv.org/abs/2005.11401',
    topic: 'retrieval-tools',
    method: 'Combines a pre-trained seq2seq generator (BART) with a dense neural retriever (DPR) over Wikipedia.',
    summary: 'Grounds generation in a swappable non-parametric document index so factual knowledge updates without full retraining.',
    keyResult: 'State-of-the-art open-domain QA on Natural Questions, WebQuestions, and CuratedTrec with verifiable provenance.',
    computeProfile: 'Adds ANN vector retrieval and top-k passage encoding per query; avoids storing all facts in weights.',
    limitations: 'Answer quality degrades when top-k retrieval misses the relevant passage or retrieves conflicting snippets.',
    tags: ['rag', 'retrieval', 'grounding', 'open-domain qa', 'knowledge'],
  },
  {
    id: 'lora-2021',
    title: 'LoRA: Low-Rank Adaptation of Large Language Models',
    authors: 'Hu, Shen, Wallis, Allen-Zhu, Li, Wang, Wang, Chen',
    year: 2021,
    venue: 'ICLR 2022',
    arxivId: '2106.09685',
    url: 'https://arxiv.org/abs/2106.09685',
    topic: 'adaptation',
    method: 'Freezes pre-trained weights and trains low-rank decomposition matrices (A, B) injected into attention projections.',
    summary: 'Cuts trainable parameters and optimizer memory drastically while allowing zero-overhead weight merging at inference.',
    keyResult: 'Matches or exceeds full fine-tuning on GPT-3 175B with 10,000x fewer trainable parameters and 3x lower GPU memory.',
    computeProfile: 'Small adapter checkpoints (megabytes); merges cleanly into base linear layers with zero extra inference latency.',
    limitations: 'Batching requests across many distinct per-user adapters simultaneously adds serving complexity unless kept unmerged.',
    tags: ['fine-tuning', 'peft', 'adapters', 'low-rank', 'memory'],
  },
  {
    id: 'cot-2022',
    title: 'Chain-of-Thought Prompting Elicits Reasoning in Large Language Models',
    authors: 'Wei, Wang, Schuurmans, Bosma, Ichter, Xia, Chi, Le, Zhou',
    year: 2022,
    venue: 'NeurIPS 2022',
    arxivId: '2201.11903',
    url: 'https://arxiv.org/abs/2201.11903',
    topic: 'reasoning',
    method: 'Few-shot prompting with explicit intermediate natural-language reasoning steps before the final answer.',
    summary: 'Demonstrates that multi-step arithmetic, commonsense, and symbolic reasoning emerges in large models via scratchpad tokens.',
    keyResult: 'Lifts PaLM 540B GSM8K accuracy from 17.9% (standard prompting) to 58.1% with 8 exemplars.',
    computeProfile: 'No weight updates; increases inference latency and output token count proportionally to reasoning trace length.',
    limitations: 'Provides little or negative gain on small models (<10B at the time) and does not guarantee faithful intermediate steps.',
    tags: ['prompting', 'reasoning', 'gsm8k', 'emergent'],
  },
  {
    id: 'flashattention-2022',
    title: 'FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness',
    authors: 'Dao, Fu, Ermon, Rudra, Re',
    year: 2022,
    venue: 'NeurIPS 2022',
    arxivId: '2205.14135',
    url: 'https://arxiv.org/abs/2205.14135',
    topic: 'architecture',
    method: 'Tiles Q, K, V blocks into fast GPU SRAM and performs online softmax without materializing the N x N matrix in HBM.',
    summary: 'Computes exact attention with O(N) HBM memory and dramatically fewer HBM reads/writes via IO-aware kernel fusion.',
    keyResult: '15% faster end-to-end BERT-large training and 3x speedup on GPT-2 while enabling 4x-8x longer exact contexts.',
    computeProfile: 'O(N) memory instead of O(N^2); trades modest recomputation in the backward pass to eliminate HBM bottlenecks.',
    limitations: 'Requires hardware-specific fused CUDA/Triton kernels and careful tuning across GPU generations.',
    tags: ['attention', 'cuda', 'sram', 'gpu', 'long-context', 'memory'],
  },
  {
    id: 'react-2022',
    title: 'ReAct: Synergizing Reasoning and Acting in Language Models',
    authors: 'Yao, Zhao, Yu, Du, Shafran, Narasimhan, Cao',
    year: 2022,
    venue: 'ICLR 2023',
    arxivId: '2210.03629',
    url: 'https://arxiv.org/abs/2210.03629',
    topic: 'reasoning',
    method: 'Interleaves Thought, Action (tool call), and Observation turns in a closed loop with external environments.',
    summary: 'Reduces hallucination in chain-of-thought reasoning by grounding intermediate steps in live tool observations.',
    keyResult: 'Outperforms imitation and RL baselines on ALFWorld (+34%) and WebShop (+10%) while improving HotpotQA factuality.',
    computeProfile: 'Multi-step sequential LLM + tool round trips; context grows with each tool observation.',
    limitations: 'Sensitive to prompt format and noisy tool outputs; long trajectories can stall or loop without step limits.',
    tags: ['agents', 'tool-use', 'reasoning', 'planning', 'loop'],
  },
  {
    id: 'speculative-2022',
    title: 'Fast Inference from Transformers via Speculative Decoding',
    authors: 'Leviathan, Kalman, Matias',
    year: 2022,
    venue: 'ICML 2023',
    arxivId: '2211.17192',
    url: 'https://arxiv.org/abs/2211.17192',
    topic: 'reasoning',
    method: 'Uses a small draft model to propose k tokens and scores all k+1 positions in one parallel target-model forward pass.',
    summary: 'Accelerates autoregressive decoding with modified rejection sampling that preserves the exact output distribution of the target model.',
    keyResult: '2x-3x wall-clock speedup on T5-XXL without changing outputs or retraining the target model.',
    computeProfile: 'Converts memory-bandwidth-bound decoding into parallel verification; requires hosting both draft and target models.',
    limitations: 'Speedup drops when draft acceptance rate is low (high-temperature creative generation or domain mismatch).',
    tags: ['inference', 'latency', 'decoding', 'serving', 'acceleration'],
  },
  {
    id: 'constitutional-ai-2022',
    title: 'Constitutional AI: Harmlessness from AI Feedback',
    authors: 'Bai, Kadavath, Kundu, Askell, Kernion, Jones, Chen, Goldie, Mirhoseini, McKinnon, Chen, Olsson, et al.',
    year: 2022,
    venue: 'arXiv 2022',
    arxivId: '2212.08073',
    url: 'https://arxiv.org/abs/2212.08073',
    topic: 'adaptation',
    method: 'Two-stage self-critique/revision SFT followed by RL from AI Feedback (RLAIF) guided by an explicit written constitution.',
    summary: 'Replaces large-scale human harmlessness labeling with transparent natural-language principles evaluated by the model itself.',
    keyResult: 'Produces non-evasive, harmless assistants matching or exceeding RLHF harmlessness without human red-team preference labels.',
    computeProfile: 'Requires synthetic critique/revision generation plus RL training against an AI-trained preference model.',
    limitations: 'Inherits biases or blind spots of the written constitution and the evaluator model.',
    tags: ['alignment', 'rlaif', 'safety', 'post-training'],
  },
  {
    id: 'toolformer-2023',
    title: 'Toolformer: Language Models Can Teach Themselves to Use Tools',
    authors: 'Schick, Dwivedi-Yu, Dessi, Raileanu, Lomeli, Zettlemoyer, Cancedda, Scialom',
    year: 2023,
    venue: 'NeurIPS 2023',
    arxivId: '2302.04761',
    url: 'https://arxiv.org/abs/2302.04761',
    topic: 'retrieval-tools',
    method: 'Self-supervised filtering that keeps synthetic API calls only when their returned result lowers next-token perplexity.',
    summary: 'Trains a 6.7B model to decide when and how to invoke calculators, search, translation, and calendars without manual traces.',
    keyResult: '6.7B GPT-J Toolformer outperforms much larger GPT-3 175B on arithmetic, QA, and temporal benchmarks.',
    computeProfile: 'Offline dataset annotation via API execution followed by lightweight fine-tuning.',
    limitations: 'Handles single-step stateless tools rather than interactive multi-turn tool chains or stateful approvals.',
    tags: ['tool-use', 'api', 'self-supervised', 'agents'],
  },
  {
    id: 'qlora-2023',
    title: 'QLoRA: Efficient Finetuning of Quantized LLMs',
    authors: 'Dettmers, Pagnoni, Holtzman, Zettlemoyer',
    year: 2023,
    venue: 'NeurIPS 2023',
    arxivId: '2305.14314',
    url: 'https://arxiv.org/abs/2305.14314',
    topic: 'adaptation',
    method: 'Backpropagates gradients through a frozen 4-bit NormalFloat (NF4) base model into 16-bit LoRA adapters with double quantization and paged optimizers.',
    summary: 'Enables fine-tuning 65B-parameter models on a single 48 GB GPU with no degradation relative to 16-bit full fine-tuning.',
    keyResult: 'Guanaco 65B reaches 99.3% of ChatGPT performance on Vicuna benchmark after 24 hours on one 48 GB GPU.',
    computeProfile: 'Cuts training memory from >780 GB to <48 GB; adds ~30-40% dequantization compute overhead during training.',
    limitations: 'Slower training throughput than bf16 LoRA due to on-the-fly 4-bit dequantization; merging into quantized weights loses precision.',
    tags: ['quantization', 'nf4', 'lora', 'fine-tuning', 'memory'],
  },
  {
    id: 'dpo-2023',
    title: 'Direct Preference Optimization: Your Language Model is Secretly a Reward Model',
    authors: 'Rafailov, Sharma, Mitchell, Ermon, Manning, Finn',
    year: 2023,
    venue: 'NeurIPS 2023',
    arxivId: '2305.18290',
    url: 'https://arxiv.org/abs/2305.18290',
    topic: 'adaptation',
    method: 'Reparameterizes the KL-constrained RLHF reward in closed form so preference alignment reduces to a binary cross-entropy loss on chosen/rejected pairs.',
    summary: 'Eliminates fitting a separate reward model and unstable PPO sampling loops while solving the same KL-regularized objective.',
    keyResult: 'Matches or outperforms PPO-based RLHF on sentiment control, summarization, and dialogue with far simpler training.',
    computeProfile: 'Needs policy + frozen reference log-probs per preference pair; no online rollout generation or critic network.',
    limitations: 'Offline DPO can overfit when preference pairs are out-of-distribution relative to the evolving policy.',
    tags: ['alignment', 'preference', 'rlhf', 'post-training', 'dpo'],
  },
  {
    id: 'pagedattention-2023',
    title: 'Efficient Memory Management for Large Language Model Serving with PagedAttention',
    authors: 'Kwon, Li, Zhuang, Sheng, Zheng, Yu, Gonzalez, Zhang, Stoica',
    year: 2023,
    venue: 'SOSP 2023',
    arxivId: '2309.06180',
    url: 'https://arxiv.org/abs/2309.06180',
    topic: 'architecture',
    method: 'Partitions each request KV cache into non-contiguous fixed-size memory blocks managed via a logical-to-physical block table (vLLM).',
    summary: 'Eliminates KV-cache fragmentation and enables copy-on-write prefix sharing across parallel samples and beams.',
    keyResult: 'Cuts KV-cache memory waste from 60-80% down to under 4%, delivering 2x-4x higher serving throughput than FasterTransformer and Orca.',
    computeProfile: 'Near-zero memory fragmentation with negligible kernel indirection overhead; scales batch size dramatically.',
    limitations: 'Requires custom paged attention kernels and careful block-size tuning for varied prompt/output length distributions.',
    tags: ['serving', 'kv-cache', 'vllm', 'memory', 'throughput'],
  },
];

export interface SearchPapersInput {
  query?: string;
  topic?: PaperTopic;
  sinceYear?: number;
  limit?: number;
}

const TOKEN = /[\p{L}\p{N}]+/gu;

function tokenize(text: string): string[] {
  return (text.toLowerCase().match(TOKEN) ?? []).filter((word) => word.length > 1);
}

function paperSearchText(paper: Paper): string {
  return [
    paper.title,
    paper.authors,
    paper.venue,
    paper.arxivId,
    paper.topic,
    TOPIC_LABELS[paper.topic],
    paper.method,
    paper.summary,
    paper.keyResult,
    paper.computeProfile,
    paper.limitations,
    paper.tags.join(' '),
  ].join(' ').toLowerCase();
}

export function searchPapers({ query = '', topic, sinceYear, limit = 6 }: SearchPapersInput = {}): Paper[] {
  const cappedLimit = Math.max(1, Math.min(PAPERS.length, Math.trunc(limit)));
  const filtered = PAPERS.filter((paper) => {
    if (topic && paper.topic !== topic) {
      return false;
    }
    if (sinceYear !== undefined && paper.year < sinceYear) {
      return false;
    }
    return true;
  });

  const terms = tokenize(query);
  if (terms.length === 0) {
    return filtered.slice(0, cappedLimit);
  }

  return filtered
    .map((paper) => {
      const titleLower = paper.title.toLowerCase();
      const tagsLower = paper.tags.join(' ').toLowerCase();
      const full = paperSearchText(paper);
      let score = 0;
      for (const term of terms) {
        if (titleLower.includes(term)) {
          score += 5;
        }
        if (tagsLower.includes(term)) {
          score += 3;
        }
        if (full.includes(term)) {
          score += 1;
        }
      }
      return { paper, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.paper.year - a.paper.year)
    .slice(0, cappedLimit)
    .map(({ paper }) => paper);
}

export function getPaperById(id: string): Paper | undefined {
  const normalized = id.trim().toLowerCase();
  return PAPERS.find(
    (paper) => paper.id.toLowerCase() === normalized || paper.arxivId.toLowerCase() === normalized,
  );
}

export interface PaperComparison {
  papers: Array<{
    id: string;
    title: string;
    year: number;
    venue: string;
    url: string;
    method: string;
    computeProfile: string;
    keyResult: string;
    limitations: string;
  }>;
  missingIds: string[];
}

export function comparePapers(ids: string[]): PaperComparison | { error: string } {
  const uniqueIds = [...new Set(ids.map((item) => item.trim()).filter(Boolean))];
  if (uniqueIds.length < 2 || uniqueIds.length > 4) {
    return { error: 'Pass between 2 and 4 distinct paper IDs to compare.' };
  }
  const found: Paper[] = [];
  const missingIds: string[] = [];
  for (const id of uniqueIds) {
    const paper = getPaperById(id);
    if (paper) {
      found.push(paper);
    } else {
      missingIds.push(id);
    }
  }
  if (found.length < 2) {
    return { error: `Need at least 2 known papers to compare. Unknown IDs: ${missingIds.join(', ')}.` };
  }
  return {
    papers: found.map((paper) => ({
      id: paper.id,
      title: paper.title,
      year: paper.year,
      venue: paper.venue,
      url: paper.url,
      method: paper.method,
      computeProfile: paper.computeProfile,
      keyResult: paper.keyResult,
      limitations: paper.limitations,
    })),
    missingIds,
  };
}

export interface ReadingNoteInput {
  paperId: string;
  priority: ReadingPriority;
  note: string;
}

export function parseReadingNoteArgs(raw: Record<string, unknown>): ReadingNoteInput | { error: string } {
  const paperId = typeof raw.paperId === 'string' ? raw.paperId.trim() : '';
  const paper = paperId ? getPaperById(paperId) : undefined;
  if (!paper) {
    return { error: `Unknown paperId "${paperId}". Call search_papers first to get a valid paper id.` };
  }
  const priority = typeof raw.priority === 'string' ? raw.priority.trim() : '';
  if (!PRIORITIES.includes(priority as ReadingPriority)) {
    return { error: `priority must be one of: ${PRIORITIES.join(', ')}.` };
  }
  const note = typeof raw.note === 'string' ? raw.note.trim() : '';
  if (note.length < 4 || note.length > 280) {
    return { error: 'note must be between 4 and 280 characters.' };
  }
  return { paperId: paper.id, priority: priority as ReadingPriority, note };
}

export function formatBibtex(paper: Paper): string {
  const key = paper.id.replace(/[^a-z0-9]/gi, '');
  return [
    `@article{${key},`,
    `  title = {${paper.title}},`,
    `  author = {${paper.authors}},`,
    `  year = {${paper.year}},`,
    `  note = {${paper.venue}, arXiv:${paper.arxivId}},`,
    `  url = {${paper.url}}`,
    '}',
  ].join('\n');
}
